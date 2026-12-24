import React, { useCallback, useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Empty, InlineAlert, STATUS_INFO, TopoTela } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { PulseDot, Reveal, Skeleton, Tap } from '@/components/ui/Motion';
import { Tile } from '@/components/brand/Tile';
import { MiniMap } from '@/components/mapa/MiniMap';
import { confirmar } from '@/components/ui/Dialogo';
import { CancelSheet, cancelamentoEncerraTudo } from './CancelSheet';
import { ContestarSheet } from './ContestarSheet';
import { ReportSheet } from '@/components/seguranca/ReportSheet';
import { TreinoStepper, etapaDoTreino, textoDaEtapa, tomDoStatus } from './TreinoStepper';
import { AusenciaPersonal, CodigoAluno, CodigoPersonal, ConfirmarTreino, PainelGrupo, ParqTurma, ProtecaoPagamento, Reembolsos, RepassePersonal } from './Paineis';
import { accents, alpha, colors, fonts, glass, kicker, radius, selecao, tipo, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
import { api } from '@/lib/api';
import { hasBackend } from '@/lib/backend';
import { brl, dataHora, diaRelativo, hhmm, LOCAL_TIPO, restante } from '@/lib/format';
import { useCountdown } from '@/hooks/useCountdown';
import type { Agendamento, AgendamentoStatus, DetalheAgendamento, Finalidade } from '@/types';

/** Status em que o chat fica aberto (o mesmo filtro do banco). */
const CHAT: AgendamentoStatus[] = ['aguardando_grupo', 'confirmado', 'em_andamento', 'concluido', 'nao_compareceu'];
const CANCELAVEL: AgendamentoStatus[] = ['pendente_pagamento', 'aguardando_grupo', 'confirmado'];
const ENCERRADO: AgendamentoStatus[] = ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado'];

type Aviso = { k: 'error' | 'success' | 'warning' | 'info'; t: string } | null;

export function AgendamentoDetalhe({ id }: { id: string }) {
  const [a, setA] = useState<Agendamento | null>(null);
  const [d, setD] = useState<DetalheAgendamento | null>(null);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<'cancelar' | 'contestar' | 'denunciar' | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [finalizando, setFinalizando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const ag = await api.getAgendamento(id);
      setA(ag);
      if (ag) setD(await api.detalhe(id));
    } catch (e: any) {
      setAviso({ k: 'error', t: e.message });
    } finally { setLoading(false); }
  }, [id]);

  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => api.subscribeAgendamento(id, () => { carregar(); }), [id, carregar]);
  // Pagamentos da turma, devoluções e liberação mudam fora da linha do treino: confere de tempos em tempos.
  const status = a?.status;
  useEffect(() => {
    if (!status || status === 'em_andamento') return;
    const t = setInterval(carregar, hasBackend ? 15000 : 4000);
    return () => clearInterval(t);
  }, [status, carregar]);

  if (loading) return <Screen><Voltar /><DetalheCarregando /></Screen>;
  if (!a || !d) {
    return (
      <Screen>
        <Voltar />
        <Empty objeto="lupa" title="Treino não encontrado" text="Ele pode ter sido removido, ou você não participa dele." />
      </Screen>
    );
  }

  const souPersonal = a.papel === 'personal';
  const outroNome = souPersonal ? (a.participantes > 1 && a.nomes.length > 1 ? a.nomes.join(', ') : a.aluno_nome) : a.personal_nome;
  const chatLiberado = CHAT.includes(a.status);
  const pagou = (a.minha_parte === 'paga' || a.meu_valor > 0) && a.status !== 'pendente_pagamento';
  const pagarCota = a.papel === 'convidado' && a.status === 'aguardando_grupo' && a.minha_parte === 'reservada';
  const creditoUsado = d.meus_pagamentos.filter((p) => p.status === 'pago').reduce((s, p) => s + p.valor_credito, 0);

  const pagar = (f?: Finalidade) => router.push(f ? `/(aluno)/pagamento/${a.id}?finalidade=${f}` : `/(aluno)/pagamento/${a.id}`);

  const finalizar = async () => {
    const ok = await confirmar({ titulo: 'Finalizar o treino?', texto: 'Finalize só quando a sessão terminar. O aluno recebe o pedido para confirmar.', icone: 'flag', confirmar: 'Finalizar', cancelar: 'Ainda não' });
    if (!ok) return;
    setFinalizando(true); setAviso(null);
    try {
      const r = await api.finalizar(a);
      await carregar();
      setAviso({ k: 'success', t: r.liberar_em ? `Treino finalizado. Você recebe ${brl(a.repasse)} até ${dataHora(r.liberar_em)}, ou antes, se o aluno confirmar.` : 'Treino finalizado.' });
    } catch (e: any) { setAviso({ k: 'error', t: e.message }); } finally { setFinalizando(false); }
  };

  const compartilhar = async () => {
    try {
      const { url, expiraEm } = await api.criarCompartilhamento(a);
      await Share.share({ message: `Vou treinar com ${a.personal_nome} pelo Personal Prime. Acompanhe a sessão ao vivo até ${hhmm(expiraEm)}: ${url}` });
    } catch (e: any) { if (e?.message) setAviso({ k: 'error', t: e.message }); }
  };

  const footer = rodape();
  function rodape() {
    if (a!.papel === 'organizador' && a!.status === 'pendente_pagamento') return <RodapePagar a={a!} onPress={() => pagar()} />;
    if (pagarCota) return <RodapePagar a={a!} titulo="Pagar minha parte" onPress={() => pagar('minha_cota')} />;
    if (souPersonal && a!.status === 'em_andamento') return <View style={styles.rodape}><Button title="Finalizar treino" icon="flag" loading={finalizando} onPress={finalizar} /></View>;
    if (!souPersonal && a!.status === 'em_andamento') return <View style={styles.rodape}><Button title="Central de segurança" icon="shield" onPress={() => router.push(`/treino/${a!.id}`)} /></View>;
    return undefined;
  }

  const acoes: { icon: IconName; titulo: string; sub?: string; onPress: () => void; perigo?: boolean; off?: boolean }[] = [];
  acoes.push(chatLiberado
    ? { icon: 'message-circle', titulo: souPersonal && a.participantes > 1 ? 'Conversar com a turma' : `Conversar com ${(souPersonal ? a.aluno_nome : a.personal_nome).split(' ')[0]}`, sub: 'Chat protegido: nada de contatos ou pagamentos por fora', onPress: () => router.push(`/chat/${a.id}`) }
    : { icon: 'lock', titulo: 'Chat', sub: ENCERRADO.includes(a.status) ? 'Fechado para este treino' : 'Abre depois do pagamento', onPress: () => undefined, off: true });
  if (!souPersonal) acoes.push({ icon: 'user', titulo: 'Ver perfil do personal', onPress: () => router.push(`/(aluno)/personal/${a.personal_id}`) });
  if (!souPersonal && (a.status === 'confirmado' || a.status === 'em_andamento')) acoes.push({ icon: 'share-2', titulo: 'Compartilhar acompanhamento', sub: 'Alguém de confiança vê o treino ao vivo por 4 h', onPress: compartilhar });
  if (a.status === 'em_andamento' && souPersonal) acoes.push({ icon: 'shield', titulo: 'Central de segurança', onPress: () => router.push(`/treino/${a.id}`) });
  if (CANCELAVEL.includes(a.status) && !(a.status === 'confirmado' && new Date(a.inicio).getTime() < Date.now() - 15 * 60_000)) {
    const tudo = cancelamentoEncerraTudo(a);
    acoes.push({ icon: 'x-circle', titulo: tudo ? 'Cancelar treino' : 'Sair do treino', sub: souPersonal ? 'Quem pagou recebe tudo de volta' : a.status !== 'confirmado' ? 'Sem custo antes da confirmação' : d.pct_cancelamento === 0 ? 'Agora não tem mais reembolso' : `Agora você recebe ${Math.round((d.pct_cancelamento ?? 1) * 100)}% de volta`, onPress: () => setSheet('cancelar'), perigo: true });
  }
  acoes.push({ icon: 'flag', titulo: souPersonal ? 'Denunciar ou bloquear aluno' : 'Denunciar ou bloquear', onPress: () => setSheet('denunciar'), perigo: true });

  return (
    <Screen footer={footer}>
      <Voltar />

      <Reveal i={0}><Hero a={a} /></Reveal>
      {aviso && <InlineAlert kind={aviso.k}>{aviso.t}</InlineAlert>}

      {/* o que fazer agora */}
      {a.status === 'aguardando_grupo' && <Reveal i={1}><PainelGrupo a={a} d={d} onPagar={pagar} onAtualizar={carregar} /></Reveal>}
      {a.status === 'confirmado' && !souPersonal && pagou && <Reveal i={1}><AusenciaPersonal a={a} onAtualizar={carregar} /><CodigoAluno a={a} onAtualizar={carregar} /></Reveal>}
      {a.status === 'confirmado' && souPersonal && <Reveal i={1}><CodigoPersonal a={a} d={d} onAtualizar={carregar} /></Reveal>}
      {(a.status === 'concluido' || a.status === 'nao_compareceu') && !souPersonal && <Reveal i={1}><ConfirmarTreino a={a} d={d} onContestar={() => setSheet('contestar')} onAtualizar={carregar} /></Reveal>}
      {(a.status === 'concluido' || a.status === 'nao_compareceu') && souPersonal && <Reveal i={1}><RepassePersonal a={a} d={d} /></Reveal>}
      {!souPersonal && (d.meus_reembolsos.length > 0 || (ENCERRADO.includes(a.status) && d.credito > 0)) && <Reveal i={1}><Reembolsos d={d} /></Reveal>}
      {souPersonal && <ParqTurma d={d} />}

      {/* quem, onde, quanto */}
      <Reveal i={2}>
        <View style={styles.card}>
          <Sheen radius={radius.lg - 1} />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={souPersonal ? undefined : a.personal_avatar} nome={souPersonal ? a.aluno_nome : a.personal_nome} size={52} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.rot}>{souPersonal ? (a.participantes > 1 ? 'Turma' : 'Aluno') : 'Personal'}</Text>
              <Text style={styles.nome} numberOfLines={2}>{outroNome}</Text>
            </View>
            {chatLiberado && (
              <Tap onPress={() => router.push(`/chat/${a.id}`)} style={styles.redondo} accessibilityRole="button" accessibilityLabel="Abrir chat">
                <Icon name="message-circle" size={20} color={colors.textPrimary} />
              </Tap>
            )}
          </View>
          <View style={styles.div} />
          <Linha icon="calendar" rot="Quando" valor={`${diaRelativo(a.inicio)} · ${hhmm(a.inicio)} – ${hhmm(a.fim)}`} />
          <Linha icon={a.local_tipo === 'domicilio' ? 'home' : 'map-pin'} rot={LOCAL_TIPO[a.local_tipo]} valor={a.local_nome}
            sub={a.local_tipo === 'domicilio' && !a.endereco_liberado ? 'O endereço completo aparece depois do pagamento.' : undefined} />
          <Linha icon="users" rot="Participantes" valor={a.participantes === 1 ? 'Individual' : `${a.participantes} pessoas`}
            sub={a.participantes > 1 ? (a.modo_pagamento === 'individual' ? `Cada um paga a sua parte · ${brl(a.valor_por_pessoa)}` : 'Quem organizou paga o treino todo') : undefined} />
          {souPersonal ? (
            <>
              <Linha icon="dollar-sign" rot="Valor do treino" valor={brl(a.valor)} />
              <Linha icon="wallet" rot="Você recebe (85%)" valor={brl(a.repasse || Math.round(a.valor * 85) / 100)} destaque positivo />
            </>
          ) : (
            <Linha icon="credit-card" rot={pagou ? 'Você pagou' : 'Seu valor'} valor={brl(a.meu_valor || a.valor_por_pessoa)} destaque
              sub={creditoUsado > 0 ? `${brl(creditoUsado)} com crédito` : undefined} />
          )}
        </View>
      </Reveal>

      {(['aguardando_grupo', 'confirmado', 'em_andamento'] as AgendamentoStatus[]).includes(a.status) && <Reveal i={3}><ProtecaoPagamento a={a} /></Reveal>}

      <Reveal i={3}>
        <View style={{ marginBottom: 14 }}>
          <MiniMap latitude={a.ponto_latitude} longitude={a.ponto_longitude} height={140} />
          <Text style={styles.mapaT}>{a.local_tipo === 'domicilio' && !a.endereco_liberado ? 'Região aproximada' : 'Ponto combinado'} · {a.local_nome}</Text>
        </View>
      </Reveal>

      {ENCERRADO.includes(a.status) && !souPersonal && (
        <Button title="Agendar de novo" icon="calendar" variant="secondary" onPress={() => router.push(`/(aluno)/agendar/${a.personal_id}`)} style={{ marginBottom: 14 }} />
      )}

      <Reveal i={4}>
        <View style={styles.lista}>
          <Sheen radius={radius.lg - 1} />
          {acoes.map((x, i) => (
            <Tap key={x.titulo} onPress={x.onPress} disabled={x.off} scaleTo={0.99} style={[styles.acao, i > 0 && styles.acaoBorda]} accessibilityRole="button" accessibilityLabel={x.titulo}>
              <View style={[styles.acaoIc, x.perigo && { backgroundColor: alpha(accents.perigo, 0.08), borderColor: alpha(accents.perigo, 0.24), borderTopColor: alpha(accents.perigo, 0.4) }]}>
                <Icon name={x.icon} size={17} color={x.off ? colors.textMuted : x.perigo ? colors.error : colors.textPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.acaoT, x.off && { color: colors.textMuted }, x.perigo && { color: '#FF8A8E' }]}>{x.titulo}</Text>
                {!!x.sub && <Text style={styles.acaoS}>{x.sub}</Text>}
              </View>
              {!x.off && <Icon name="chevron-right" size={18} color={colors.textMuted} />}
            </Tap>
          ))}
        </View>
      </Reveal>

      <CancelSheet visible={sheet === 'cancelar'} onClose={() => setSheet(null)} a={a} creditoUsado={creditoUsado} onConfirm={async (motivo) => {
        try {
          const r = await api.cancelar(a, motivo);
          setSheet(null);
          await carregar();
          setAviso({ k: 'success', t: r.reembolso > 0 ? `Pronto. ${brl(r.reembolso)} voltam para o mesmo Pix em instantes.` : souPersonal ? 'Treino cancelado. Avisamos quem ia treinar.' : 'Pronto, cancelado. Nada foi cobrado.' });
        } catch (e: any) { setSheet(null); setAviso({ k: 'error', t: e.message }); }
      }} />
      <ContestarSheet visible={sheet === 'contestar'} onClose={() => setSheet(null)} semNaoAconteceu={d.minha_contestacao?.status === 'rejeitada_auto' && d.minha_contestacao.motivo === 'nao_aconteceu'}
        onEnviar={async (motivo, desc) => {
          const r = await api.contestar(a, motivo, desc);
          setSheet(null);
          await carregar();
          setAviso(r.status === 'rejeitada_auto'
            ? { k: 'warning', t: r.mensagem ?? 'Não foi possível abrir a contestação com este motivo.' }
            : { k: 'success', t: r.congela ? 'Recebemos. O pagamento fica guardado até a nossa equipe analisar.' : 'Recebemos. Nossa equipe vai analisar.' });
        }} />
      <ReportSheet visible={sheet === 'denunciar'} onClose={() => setSheet(null)} nome={souPersonal ? a.aluno_nome : a.personal_nome}
        onSubmit={async (motivo, descricao, bloquear) => {
          await api.denunciar({ agendamentoId: a.id, motivo, descricao, bloquear });
          setSheet(null);
          setAviso({ k: 'success', t: bloquear ? 'Denúncia enviada e bloqueio feito. Obrigado por avisar.' : 'Denúncia enviada. Nossa equipe vai analisar.' });
        }} />
    </Screen>
  );
}

function Voltar() {
  return <TopoTela titulo="Treino" />;
}

/** Esqueleto do detalhe: o cartão do status e o cartão de quem, onde e quanto. */
function DetalheCarregando() {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Carregando o treino">
      <View style={[styles.card, { padding: 18 }]}>
        <Skeleton height={11} width="32%" radiusPx={5} />
        <Skeleton height={30} width="64%" radiusPx={8} style={{ marginTop: 14 }} />
        <Skeleton height={13} width="48%" radiusPx={6} style={{ marginTop: 10 }} />
        <Skeleton height={28} radiusPx={14} style={{ marginTop: 22 }} />
      </View>
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Skeleton height={52} width={52} radiusPx={26} />
          <View style={{ flex: 1, gap: 8 }}><Skeleton height={11} width="30%" radiusPx={5} /><Skeleton height={16} width="62%" radiusPx={6} /></View>
        </View>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
            <Skeleton height={32} width={32} radiusPx={10} />
            <View style={{ flex: 1, gap: 6 }}><Skeleton height={10} width="28%" radiusPx={5} /><Skeleton height={13} width="56%" radiusPx={6} /></View>
          </View>
        ))}
      </View>
    </View>
  );
}

function Hero({ a }: { a: Agendamento }) {
  const tom = tomDoStatus(a.status);
  const cor = tom === 'verde' ? colors.mint : accents[tom];
  const etapa = etapaDoTreino(a);
  const vivo = a.status === 'em_andamento' || a.status === 'aguardando_grupo';
  return (
    <Tile cor={tom} style={{ marginBottom: 14, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {vivo ? <PulseDot size={7} color={cor} /> : <View style={[styles.bola, { backgroundColor: cor }]} />}
        <Text style={[styles.over, { color: cor }]}>{STATUS_INFO[a.status].label.toUpperCase()}</Text>
      </View>
      <Text style={styles.heroT}>{diaRelativo(a.inicio)}, {hhmm(a.inicio)}</Text>
      <Text style={styles.heroS} numberOfLines={2}>{a.papel === 'personal' ? (a.participantes > 1 ? `Turma de ${a.participantes}` : a.aluno_nome) : a.personal_nome} · {a.local_nome}</Text>
      {etapa >= 0 && <View style={{ marginTop: 18 }}><TreinoStepper a={a} /></View>}
      <View style={styles.heroDiv} />
      <Text style={styles.heroTxt}>{textoDaEtapa(a)}</Text>
    </Tile>
  );
}

function RodapePagar({ a, titulo = 'Pagar com Pix', onPress }: { a: Agendamento; titulo?: string; onPress: () => void }) {
  const seg = useCountdown(a.expira_em);
  return (
    <View style={[styles.rodape, { flexDirection: 'row', alignItems: 'center', gap: 14 }]}>
      <View>
        <Text style={styles.rodapeR}>{a.expira_em && seg > 0 ? `expira em ${restante(seg)}` : 'a pagar'}</Text>
        <Text style={styles.rodapeV}>{brl(a.meu_valor || a.valor_por_pessoa || a.valor)}</Text>
      </View>
      <Button title={titulo} icon="qr" onPress={onPress} style={{ flex: 1 }} />
    </View>
  );
}

function Linha({ icon, rot, valor, sub, destaque, positivo }: { icon: IconName; rot: string; valor: string; sub?: string; destaque?: boolean; positivo?: boolean }) {
  return (
    <View style={styles.linha}>
      <View style={[styles.linhaIc, destaque && styles.linhaIcOn]}><Icon name={icon} size={15} color={destaque ? selecao.texto : colors.textSecondary} /></View>
      <View style={{ flex: 1 }}>
        <Text style={styles.linhaR}>{rot}</Text>
        <Text style={[styles.linhaV, destaque && styles.linhaVOn, positivo && { color: colors.mint }]}>{valor}</Text>
        {!!sub && <Text style={styles.linhaS}>{sub}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  redondo: { width: 42, height: 42, borderRadius: 21, ...vidro, alignItems: 'center', justifyContent: 'center' },
  bola: { width: 7, height: 7, borderRadius: 4 },
  over: { ...kicker },
  heroT: { color: colors.textPrimary, ...tipo.numero, fontSize: 32, lineHeight: 38, letterSpacing: -1.1, marginTop: 10 },
  heroS: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, marginTop: 4 },
  heroDiv: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 14 },
  heroTxt: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 21 },
  card: { ...vidro, borderRadius: radius.lg, padding: 16, marginBottom: 14 },
  rot: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, marginTop: 1, letterSpacing: -0.3 },
  div: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  linha: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 7 },
  linhaIc: { width: 32, height: 32, borderRadius: radius.xs + 2, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  linhaIcOn: { backgroundColor: selecao.fundo, borderColor: 'rgba(61,214,140,0.3)', borderTopColor: selecao.borda },
  linhaR: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  linhaV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginTop: 1 },
  linhaVOn: { fontVariant: ['tabular-nums'], fontSize: 15 },
  linhaS: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  mapaT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 8 },
  lista: { ...vidro, borderRadius: radius.lg, overflow: 'hidden' },
  acao: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  acaoBorda: { borderTopWidth: 1, borderTopColor: colors.border },
  acaoIc: { width: 34, height: 34, borderRadius: radius.xs + 2, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center' },
  acaoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  acaoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  rodape: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12 },
  rodapeR: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, fontVariant: ['tabular-nums'] },
  rodapeV: { color: colors.textPrimary, ...tipo.numero, fontSize: 20, marginTop: 1, letterSpacing: -0.6 },
});

