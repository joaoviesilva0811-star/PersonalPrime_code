import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Avatar, InlineAlert } from '@/components/ui/Common';
import { useAuth } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { CountUp, Pop, PulseDot, Tap } from '@/components/ui/Motion';
import { semContorno } from '@/components/ui/Input';
import { Tile } from '@/components/brand/Tile';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { confirmar } from '@/components/ui/Dialogo';
import { LinearGradient } from 'expo-linear-gradient';
import { Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, gradients, kicker, poco, radius, selecao, tipo, vidro, type Accent } from '@/theme/colors';
import { api, codigoLegivel, linkConvite } from '@/lib/api';
import { hasBackend } from '@/lib/backend';
import { brl, diaRelativo, hhmm, quando, restante } from '@/lib/format';
import { janelaAusencia, janelaCodigo, personalAusente, CODIGO_TENTATIVAS, LIBERACAO_H, LIBERACAO_NOVATO_H } from '@/lib/rules';
import { useCountdown } from '@/hooks/useCountdown';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { useDemoStore } from '@/store/demoStore';
import { MOTIVOS_CONTESTACAO } from './ContestarSheet';
import type { Agendamento, DetalheAgendamento, Finalidade, LatLng } from '@/types';

// ───────────────────────── peças comuns ─────────────────────────

/** Relógio que avança sozinho, para janelas de horário (código, ausência). */
function useAgora(passo = 15000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), passo); return () => clearInterval(i); }, [passo]);
  return new Date(t);
}

/** Topo dos painéis: o objeto 3D do assunto, o título e, à direita, um selo ou relógio. */
function Cabeca({ objeto, titulo, sub, direita }: { objeto: Objeto; titulo: string; sub?: React.ReactNode; direita?: React.ReactNode }) {
  return (
    <View style={s.cab}>
      <Objeto3D nome={objeto} size={62} style={{ margin: -8, marginLeft: -10, marginRight: 0 }} />
      <View style={{ flex: 1 }}>
        <Text style={s.cabT}>{titulo}</Text>
        {!!sub && <Text style={s.cabS}>{sub}</Text>}
      </View>
      {direita}
    </View>
  );
}

/** Selo de status positivo: esmeralda tingido com texto menta. */
function SeloOk({ icon, texto }: { icon: IconName; texto: string }) {
  return (
    <View style={[s.selo, s.seloOk]}><Icon name={icon} size={11} color={selecao.texto} strokeWidth={icon === 'check' ? 3 : 2} /><Text style={[s.seloT, { color: selecao.texto }]}>{texto}</Text></View>
  );
}

/** Contagem no subtítulo de um painel: diz o que acontece e em quanto tempo. */
function Falta({ antes, seg }: { antes: string; seg: number }) {
  // espaços que não quebram: "19 h 14 min" muda de linha inteiro
  return <>{antes} <Text style={s.falta}>{restante(seg).replace(/ /g, '\u00A0')}</Text></>;
}

/** Posição para ações no local: GPS de verdade ou, na prévia, o ponto combinado. */
function pontoDe(a: Agendamento): LatLng {
  return { latitude: a.ponto_latitude, longitude: a.ponto_longitude };
}

// ───────────────────────── grupo ─────────────────────────

export function PainelGrupo({ a, d, onPagar, onAtualizar }: { a: Agendamento; d: DetalheAgendamento; onPagar: (f: Finalidade) => void; onAtualizar: () => void }) {
  const seg = useCountdown(a.grupo_ate);
  const org = a.papel === 'organizador';
  const meuNome = useAuth((st) => st.user?.nome ?? '');
  const [copiado, setCopiado] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const [aviso, setAviso] = useState<{ k: 'success' | 'error'; t: string } | null>(null);
  const codigo = a.convite_token ?? null;
  const abertas = d.vagas.filter((v) => v.status === 'aberta').length;

  const compartilhar = async () => {
    if (!codigo) return;
    try {
      await Share.share({ message: `Bora treinar junto? Treino com ${a.personal_nome} ${diaRelativo(a.inicio).toLowerCase()} às ${hhmm(a.inicio)}, em ${a.local_nome}. A sua parte é ${brl(a.valor_por_pessoa)}. No app Personal Prime, use o código ${codigoLegivel(codigo)} ou abra: ${linkConvite(codigo)}` });
    } catch { /* fechou o compartilhamento */ }
  };
  const copiar = async () => {
    if (!codigo) return;
    await Clipboard.setStringAsync(codigoLegivel(codigo));
    Haptics.selectionAsync().catch(() => {});
    setCopiado(true); setTimeout(() => setCopiado(false), 2200);
  };
  const simular = async () => {
    setSimulando(true); setAviso(null);
    try { const nome = await api.simularConvidado(a.id); if (nome) setAviso({ k: 'success', t: `${nome} entrou pelo convite e pagou a parte.` }); onAtualizar(); }
    catch (e: any) { setAviso({ k: 'error', t: e.message }); } finally { setSimulando(false); }
  };

  return (
    <Tile cor="branco" style={{ marginBottom: 14 }}>
      <Cabeca objeto="turma" titulo={`${a.vagas_pagas} de ${a.participantes} pagos`} sub={a.grupo_ate && seg > 0 ? <Falta antes="A turma fecha em" seg={seg} /> : 'Sua turma'} />

      <View style={s.barra}>
        {Array.from({ length: a.participantes }, (_, i) => <View key={i} style={[s.barraP, i < a.vagas_pagas && s.barraOk]} />)}
      </View>

      <View style={{ gap: 8, marginTop: 14 }}>
        {d.vagas.map((v) => {
          const paga = v.status === 'paga';
          const nome = v.sou_eu ? 'Você' : v.nome ?? 'Vaga aberta';
          return (
            <View key={v.numero} style={s.vaga}>
              {v.nome || v.sou_eu ? <Avatar nome={v.sou_eu ? (meuNome || 'Você') : v.nome ?? '?'} size={34} /> : (
                <View style={s.vagaVazia}><Icon name="plus" size={16} color={colors.textMuted} /></View>
              )}
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[s.vagaN, !v.nome && !v.sou_eu && { color: colors.textSecondary }]}>{nome}{v.organizador ? ' · organiza' : ''}</Text>
                <Text style={s.vagaS}>{brl(v.valor)}</Text>
              </View>
              {paga ? (
                <SeloOk icon="check" texto="Pago" />
              ) : v.status === 'reservada' ? (
                <View style={[s.selo, { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: colors.border }]}><PulseDot size={6} color={accents.branco} /><Text style={[s.seloT, { color: colors.textPrimary }]}>Pagando</Text></View>
              ) : (
                <View style={[s.selo, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border }]}><Text style={[s.seloT, { color: colors.textSecondary }]}>Aberta</Text></View>
              )}
            </View>
          );
        })}
      </View>

      {org && codigo ? (
        <View style={s.convite}>
          <View style={{ flex: 1 }}>
            <Text style={s.conviteR}>CÓDIGO DO CONVITE</Text>
            <Text style={s.conviteC} selectable>{codigoLegivel(codigo)}</Text>
          </View>
          <Tap onPress={copiar} style={s.icBtn} accessibilityRole="button" accessibilityLabel="Copiar código do convite">
            <Icon name={copiado ? 'check' : 'copy'} size={18} color={copiado ? selecao.texto : colors.textPrimary} />
          </Tap>
          <Tap onPress={compartilhar} style={[s.icBtn, s.icBtnCheio]} accessibilityRole="button" accessibilityLabel="Enviar convite">
            <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.preenche}>
              <Icon name="share-2" size={18} color={colors.onPrimary} />
            </LinearGradient>
          </Tap>
        </View>
      ) : a.papel === 'personal' ? (
        <Text style={s.nota}>O treino é confirmado quando a turma fechar. Se não fechar até {a.grupo_ate ? hhmm(a.grupo_ate) : 'o prazo'}, o horário volta para a sua agenda.</Text>
      ) : !org ? (
        <Text style={s.nota}>Quem organizou tem o código do convite. Quanto antes a turma pagar, melhor: o grupo fecha {a.grupo_ate ? `às ${hhmm(a.grupo_ate)}` : 'antes do treino'}.</Text>
      ) : null}

      {aviso && <View style={{ marginTop: 12 }}><InlineAlert kind={aviso.k}>{aviso.t}</InlineAlert></View>}

      {org && (d.valor_cobrir != null || d.valor_reduzir != null) && (
        <View style={{ marginTop: 16 }}>
          <Text style={s.over}>SE A TURMA NÃO FECHAR</Text>
          <View style={{ gap: 8, marginTop: 10 }}>
            {d.valor_cobrir != null && abertas > 0 && (
              <Button small variant="secondary" color={accents.branco} icon="plus-circle" title={`Pagar ${abertas === 1 ? 'a vaga aberta' : `as ${abertas} vagas abertas`} · ${brl(d.valor_cobrir)}`} onPress={() => onPagar('cobrir')} />
            )}
            {d.valor_reduzir != null && a.vagas_pagas >= 1 && a.vagas_pagas < a.participantes && (
              <Button small variant="secondary" color={accents.branco} icon="minus" title={`${a.vagas_pagas === 1 ? 'Treinar sozinho' : `Treinar em ${a.vagas_pagas}`}${d.valor_reduzir > 0 ? ` · +${brl(d.valor_reduzir)}` : ' sem custo extra'}`} onPress={() => onPagar('reduzir')} />
            )}
          </View>
          <Text style={s.nota}>Se nada disso acontecer até {a.grupo_ate ? hhmm(a.grupo_ate) : 'o prazo'}, o treino é cancelado e todo mundo recebe o dinheiro de volta.</Text>
        </View>
      )}

      {!hasBackend && org && abertas > 0 && (
        <Button small variant="ghost" icon="zap" title="Prévia: simular um convidado pagando" loading={simulando} onPress={simular} style={{ marginTop: 6 }} />
      )}
    </Tile>
  );
}

// ───────────────────────── código de início ─────────────────────────

/** Aluno que pagou: mostra o código, no local, a partir de 30 min antes. */
export function CodigoAluno({ a, onAtualizar }: { a: Agendamento; onAtualizar: () => void }) {
  const agora = useAgora();
  const { atualizar } = useLocalizacao(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const janela = janelaCodigo(new Date(a.inicio), new Date(a.fim), agora);
  const abre = new Date(new Date(a.inicio).getTime() - 30 * 60_000);

  const mostrar = async (simulado = false) => {
    setErro(''); setBusy(true);
    try {
      const pos = simulado ? pontoDe(a) : await atualizar();
      if (!pos) throw new Error('Ative a localização: o código só aparece no local do treino.');
      const c = await api.meuCodigo(a, pos);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setCodigo(c);
      onAtualizar();
    } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <Tile cor="verde" style={{ marginBottom: 14 }}>
      <Cabeca objeto="cadeado" titulo="Código de início" />
      <View style={s.digitos} accessibilityLabel={codigo ? `Código ${codigo.split('').join(' ')}` : 'Código oculto'}>
        {(codigo ?? '••••').split('').map((c, i) => (
          <Pop key={`${i}${c}`} delay={codigo ? i * 70 : 0}>
            <View style={[s.digito, codigo ? s.digitoOn : null]}>
              {codigo ? <Text style={s.digitoT}>{c}</Text> : <View style={s.digitoOculto} />}
            </View>
          </Pop>
        ))}
      </View>
      {codigo ? (
        <>
          <Text style={s.corpo}>Mostre este código para {a.personal_nome.split(' ')[0]}, que digita no app e começa o treino.</Text>
          <View style={[s.linhaInfo, { marginTop: 14, alignItems: 'center', paddingLeft: 3 }]}><PulseDot size={7} /><Text style={s.linhaInfoT}>Esperando o personal digitar…</Text></View>
        </>
      ) : janela === 'cedo' ? (
        <Text style={s.corpo}>O código aparece aqui a partir das {hhmm(abre)}, quando você estiver no local. Não precisa anotar nada antes.</Text>
      ) : janela === 'encerrada' ? (
        <Text style={s.corpo}>O horário deste treino terminou sem que ele fosse iniciado.</Text>
      ) : (
        <Text style={s.corpo}>Chegou? Toque abaixo: conferimos que você está no local e mostramos o código.</Text>
      )}
      {!!erro && <View style={{ marginTop: 12 }}><InlineAlert>{erro}</InlineAlert></View>}
      {!codigo && janela === 'aberta' && (
        <>
          <Button title="Estou no local · ver código" icon="navigation" loading={busy} onPress={() => mostrar(false)} style={{ marginTop: 14 }} />
          {!hasBackend && <Button small variant="ghost" icon="zap" title="Prévia: simular que estou no local" onPress={() => mostrar(true)} style={{ marginTop: 4 }} />}
        </>
      )}
      <View style={[s.linhaInfo, { marginTop: 14 }]}>
        <Icon name="shield" size={13} color={colors.textSecondary} />
        <Text style={s.linhaInfoT}>Nunca mande o código por mensagem. Sem ele, o treino não começa e o pagamento não é liberado.</Text>
      </View>
    </Tile>
  );
}

/** Personal: chega ao local e digita o código que o aluno mostra. */
export function CodigoPersonal({ a, d, onAtualizar }: { a: Agendamento; d: DetalheAgendamento; onAtualizar: () => void }) {
  const agora = useAgora();
  const { atualizar } = useLocalizacao(false);
  const [codigo, setCodigo] = useState('');
  const [busy, setBusy] = useState<'cheguei' | 'iniciar' | 'falta' | null>(null);
  const [erro, setErro] = useState('');
  const [restantes, setRestantes] = useState(d.codigo?.restantes ?? CODIGO_TENTATIVAS);
  const [bloqueio, setBloqueio] = useState<string | null>(d.codigo?.bloqueado_ate ?? null);
  const segBloqueio = useCountdown(bloqueio);
  const janela = janelaCodigo(new Date(a.inicio), new Date(a.fim), agora);
  const ausencia = janelaAusencia(new Date(a.inicio), new Date(a.fim), agora);
  const abre = new Date(new Date(a.inicio).getTime() - 30 * 60_000);
  const bloqueado = !!bloqueio && segBloqueio > 0;
  const codigoPrevia = !hasBackend ? useDemoStore.getState().db.ags.find((x) => x.id === a.id)?.codigo : undefined;

  const posicao = async (simulado: boolean) => {
    const pos = simulado ? pontoDe(a) : await atualizar();
    if (!pos) throw new Error('Ative a localização: estas ações só valem no local do treino.');
    return pos;
  };
  const cheguei = async (simulado = false) => {
    setErro(''); setBusy('cheguei');
    try { await api.checkin(a, await posicao(simulado)); onAtualizar(); } catch (e: any) { setErro(e.message); } finally { setBusy(null); }
  };
  const iniciar = async (simulado = false) => {
    if (codigo.length !== 4) return setErro('Digite os 4 números que aparecem no app do aluno.');
    setErro(''); setBusy('iniciar');
    try {
      const r = await api.iniciarTreino(a, codigo, await posicao(simulado));
      if (r.ok) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); onAtualizar(); return; }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setCodigo('');
      if (r.bloqueado_ate) { setBloqueio(r.bloqueado_ate); setRestantes(CODIGO_TENTATIVAS); setErro('Muitas tentativas erradas. Aguarde para tentar de novo.'); }
      else { setRestantes(r.restantes ?? 0); setErro(`Código incorreto. ${r.restantes === 1 ? 'Resta 1 tentativa' : `Restam ${r.restantes} tentativas`}.`); }
    } catch (e: any) { setErro(e.message); } finally { setBusy(null); }
  };
  const falta = async (simulado = false) => {
    const ok = await confirmar({ titulo: 'O aluno não apareceu?', texto: 'Registre só se você está no local e o aluno não chegou. O valor é liberado para você no prazo normal e o aluno pode contestar.', icone: 'user-x', confirmar: 'Registrar falta', cancelar: 'Voltar', perigo: true });
    if (!ok) return;
    setErro(''); setBusy('falta');
    try { await api.registrarAusencia(a, await posicao(simulado)); onAtualizar(); } catch (e: any) { setErro(e.message); } finally { setBusy(null); }
  };

  return (
    <Tile cor="verde" style={{ marginBottom: 14 }}>
      <Cabeca objeto="cadeado" titulo="Iniciar treino" direita={a.checkin_personal_em ? <SeloOk icon="map-pin" texto={`No local ${hhmm(a.checkin_personal_em)}`} /> : null} />
      {janela === 'cedo' ? (
        <Text style={s.corpo}>A partir das {hhmm(abre)}, no local, você marca a chegada e digita o código que o aluno mostra no app dele.</Text>
      ) : janela === 'encerrada' ? (
        <Text style={s.corpo}>O horário terminou sem início. Se o treino aconteceu, fale com o suporte.</Text>
      ) : (
        <>
          <Text style={s.corpo}>Peça ao aluno o código de 4 números que aparece no app dele e digite aqui.</Text>
          <View style={[s.entrada, codigo.length === 4 && !bloqueado && s.entradaOk]}>
            <TextInput
              value={codigo}
              onChangeText={(t) => { setCodigo(t.replace(/\D/g, '').slice(0, 4)); setErro(''); }}
              keyboardType="number-pad" maxLength={4} editable={!bloqueado}
              placeholder="0000" placeholderTextColor={colors.textMuted}
              style={[s.entradaT, semContorno]} accessibilityLabel="Código de início"
            />
          </View>
          {bloqueado ? (
            <View style={[s.linhaInfo, { marginTop: 10 }]}><Icon name="lock" size={13} color={colors.error} /><Text style={[s.linhaInfoT, { color: '#FFB3B5' }]}>Bloqueado por {restante(segBloqueio)} depois de {CODIGO_TENTATIVAS} tentativas erradas.</Text></View>
          ) : restantes < CODIGO_TENTATIVAS ? (
            <View style={[s.linhaInfo, { marginTop: 10 }]}><Icon name="alert-circle" size={13} color={colors.textSecondary} /><Text style={s.linhaInfoT}>{restantes === 1 ? 'Resta 1 tentativa' : `Restam ${restantes} tentativas`} antes de um bloqueio de 10 min.</Text></View>
          ) : null}
          {!!erro && <View style={{ marginTop: 12 }}><InlineAlert>{erro}</InlineAlert></View>}
          <Button title="Iniciar treino" icon="flame" loading={busy === 'iniciar'} disabled={bloqueado || codigo.length !== 4} onPress={() => iniciar(false)} style={{ marginTop: 14 }} />
          {!a.checkin_personal_em && <Button small variant="secondary" icon="map-pin" title="Cheguei ao local" loading={busy === 'cheguei'} onPress={() => cheguei(false)} style={{ marginTop: 8 }} />}
          {!hasBackend && (
            <View style={s.previa}>
              <Text style={s.previaT}>Prévia{codigoPrevia ? `: o código deste aluno é ${codigoPrevia}` : ''}. O GPS é simulado no ponto combinado.</Text>
              <Button small variant="ghost" icon="zap" title="Iniciar como se estivesse no local" disabled={bloqueado || codigo.length !== 4} onPress={() => iniciar(true)} />
            </View>
          )}
          {ausencia === 'aberta' && !a.checkin_aluno_em && (
            <Button small variant="danger" icon="user-x" title="O aluno não apareceu" loading={busy === 'falta'} onPress={() => falta(!hasBackend)} style={{ marginTop: 10 }} />
          )}
        </>
      )}
    </Tile>
  );
}

/** Aluno: o personal passou da tolerância sem chegar. */
export function AusenciaPersonal({ a, onAtualizar }: { a: Agendamento; onAtualizar: () => void }) {
  const agora = useAgora();
  const { atualizar } = useLocalizacao(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const atrasado = personalAusente(new Date(a.inicio), a.checkin_personal_em ? new Date(a.checkin_personal_em) : null, agora);
  if (!atrasado || janelaAusencia(new Date(a.inicio), new Date(a.fim), agora) !== 'aberta') return null;
  const registrar = async () => {
    const ok = await confirmar({ titulo: 'O personal não apareceu?', texto: 'Você recebe tudo de volta no mesmo Pix, mais R$ 10 de crédito. Registre só se você está no local.', icone: 'user-x', confirmar: 'Registrar ausência', cancelar: 'Voltar', perigo: true });
    if (!ok) return;
    setErro(''); setBusy(true);
    try {
      const pos = hasBackend ? await atualizar() : pontoDe(a);
      if (!pos) throw new Error('Ative a localização: a ausência é registrada no local do treino.');
      await api.registrarAusencia(a, pos); onAtualizar();
    } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <View style={{ marginBottom: 14 }}>
      <InlineAlert kind="warning">{a.personal_nome.split(' ')[0]} passou dos 15 minutos de tolerância sem marcar a chegada.</InlineAlert>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Button title="Registrar ausência do personal" variant="danger" icon="user-x" loading={busy} onPress={registrar} />
    </View>
  );
}

// ───────────────────────── depois do treino ─────────────────────────

/** Aluno que pagou: confirmar (libera na hora) ou contestar (segura o pagamento). */
export function ConfirmarTreino({ a, d, onContestar, onAtualizar }: { a: Agendamento; d: DetalheAgendamento; onContestar: () => void; onAtualizar: () => void }) {
  const alvo = d.liberacao?.liberar_em ?? a.liberar_em ?? null;
  const seg = useCountdown(alvo);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const c = d.minha_contestacao;
  const pendente = !a.liberado && !a.confirmado && !(d.liberacao?.congelado) && a.meu_valor > 0;
  const nomeP = a.personal_nome.split(' ')[0];

  const soConfirmar = async () => {
    setErro(''); setBusy(true);
    try { await api.confirmarTreino(a); onAtualizar(); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      {c && <CartaoContestacao c={c} onOutroMotivo={c.status === 'rejeitada_auto' && pendente ? onContestar : undefined} />}
      {pendente && (
        <Tile cor="verde" style={{ marginBottom: 14 }}>
          <Cabeca objeto="trofeu" titulo="Deu tudo certo?" sub={alvo && seg > 0 ? <Falta antes="Liberação automática em" seg={seg} /> : undefined} />
          <Text style={s.corpo}>
            Ao confirmar o treino, {nomeP} recebe na hora. Se você não fizer nada, liberamos {alvo ? quando(alvo) : 'no prazo'}, a menos que você conte que algo deu errado.
          </Text>
          {!!erro && <View style={{ marginTop: 12 }}><InlineAlert>{erro}</InlineAlert></View>}
          <Button title={a.avaliado ? 'Confirmar treino' : 'Confirmar e avaliar'} icon="check" loading={busy} onPress={a.avaliado ? soConfirmar : () => router.push(`/(aluno)/avaliar/${a.id}?confirmar=1`)} style={{ marginTop: 14 }} />
          {!c && <Button small variant="ghost" icon="flag" title="Tive um problema" onPress={onContestar} style={{ marginTop: 4 }} />}
        </Tile>
      )}
      {!pendente && a.status === 'concluido' && !a.avaliado && !c && (
        <Tile cor="branco" style={{ marginBottom: 14 }} onPress={() => router.push(`/(aluno)/avaliar/${a.id}`)} accessibilityLabel="Avaliar treino">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Objeto3D nome="estrela" size={60} style={{ margin: -8 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.vagaN}>Como foi com {nomeP}?</Text>
              <Text style={s.vagaS}>Sua nota ajuda outros alunos a escolher.</Text>
            </View>
            <Icon name="chevron-right" size={20} color={colors.textSecondary} />
          </View>
        </Tile>
      )}
    </>
  );
}

const STATUS_CONTEST: Record<string, { t: string; cor: Accent }> = {
  aberta: { t: 'Em análise', cor: 'branco' },
  procedente: { t: 'Aceita', cor: 'verde' },
  improcedente: { t: 'Não aceita', cor: 'prata' },
  rejeitada_auto: { t: 'Recusada automaticamente', cor: 'prata' },
};

function CartaoContestacao({ c, onOutroMotivo }: { c: NonNullable<DetalheAgendamento['minha_contestacao']>; onOutroMotivo?: () => void }) {
  const st = STATUS_CONTEST[c.status] ?? STATUS_CONTEST.aberta;
  const motivo = MOTIVOS_CONTESTACAO.find((m) => m.id === c.motivo)?.titulo ?? 'Contestação';
  return (
    <View style={[s.cartao, { borderColor: alpha(accents[st.cor], 0.24), borderTopColor: alpha(accents[st.cor], 0.4) }]}>
      <Sheen radius={radius.lg - 1} tint={accents[st.cor]} />
      <Cabeca objeto="lupa" titulo="Contestação" sub={st.t} />
      <Text style={s.vagaN}>{motivo}</Text>
      <Text style={[s.corpo, { marginTop: 6 }]}>
        {c.resposta ?? (c.congela ? 'O pagamento fica guardado até a nossa equipe concluir a análise. Você recebe a resposta aqui e por e-mail.' : 'Nossa equipe vai analisar. Como houve contestações recentes sem fundamento, o pagamento segue o prazo normal.')}
      </Text>
      {onOutroMotivo && <Button small variant="secondary" icon="flag" title="Contar outro problema" onPress={onOutroMotivo} style={{ marginTop: 12 }} />}
    </View>
  );
}

/** Personal: quanto recebe e quando. */
export function RepassePersonal({ a, d }: { a: Agendamento; d: DetalheAgendamento }) {
  const lib = d.liberacao;
  const seg = useCountdown(lib?.liberar_em ?? null);
  const bruto = lib?.valor ?? 0;
  const liquido = a.repasse;
  const status = lib?.liberado ? { t: 'Liberado na sua carteira', cor: colors.mint, icon: 'check-circle' as IconName }
    : lib?.congelado || d.contestacoes_abertas > 0 ? { t: 'Em análise: o aluno contou um problema', cor: accents.branco, icon: 'clock' as IconName }
    : { t: lib?.liberar_em ? `Liberação ${quando(lib.liberar_em)}, ou antes se o aluno confirmar` : 'Liberado quando o aluno confirmar', cor: colors.textSecondary, icon: 'clock' as IconName };
  return (
    <Tile cor="verde" style={{ marginBottom: 14 }}>
      <Cabeca objeto="moedas" titulo="Seu repasse" sub={!lib?.liberado && lib?.liberar_em && seg > 0 && !lib.congelado ? <Falta antes="Cai na carteira em" seg={seg} /> : undefined} />
      <CountUp value={liquido} format={(n) => brl(n)} style={s.grande} />
      {bruto > 0 && <Text style={s.vagaS}>85% de {brl(bruto)} · taxa da plataforma de {brl(Math.round((bruto - liquido) * 100) / 100)}</Text>}
      <View style={[s.linhaInfo, { marginTop: 12 }]}>
        <Icon name={status.icon} size={14} color={status.cor} />
        <Text style={[s.linhaInfoT, { color: status.cor }]}>{status.t}</Text>
      </View>
      <Button small variant="secondary" icon="wallet" title="Abrir carteira" onPress={() => router.push('/(personal)/(tabs)/carteira')} style={{ marginTop: 14 }} />
    </Tile>
  );
}

// ───────────────────────── reembolso ─────────────────────────

const ETAPAS_REEMBOLSO = ['Solicitado', 'Processando', 'No seu banco'];

export function Reembolsos({ d }: { d: DetalheAgendamento }) {
  if (!d.meus_reembolsos.length && d.credito <= 0) return null;
  return (
    <View style={{ marginBottom: 14, gap: 10 }}>
      {d.meus_reembolsos.map((r) => {
        const passo = r.status === 'concluido' ? 3 : r.status === 'processando' ? 2 : r.status === 'falhou' ? -1 : 1;
        const pix = Math.round((r.valor - r.valor_credito) * 100) / 100;
        return (
          <View key={r.id} style={s.cartao}>
            <Sheen radius={radius.lg - 1} />
            <Cabeca objeto="moedas" titulo="Devolução" direita={passo === 3 ? <SeloOk icon="check" texto="Concluída" /> : null} />
            <Text style={s.grande}>{brl(r.valor)}</Text>
            <Text style={s.vagaS}>{pix > 0 ? `${brl(pix)} no mesmo Pix do pagamento` : ''}{pix > 0 && r.valor_credito > 0 ? ' · ' : ''}{r.valor_credito > 0 ? `${brl(r.valor_credito)} em crédito` : ''}</Text>
            {passo === -1 ? (
              <View style={{ marginTop: 12 }}><InlineAlert>Não conseguimos devolver automaticamente. Nossa equipe já foi avisada e conclui a devolução manualmente.</InlineAlert></View>
            ) : (
              <View style={s.trilha}>
                {ETAPAS_REEMBOLSO.map((e, i) => {
                  const feito = i < passo;
                  return (
                    <React.Fragment key={e}>
                      {i > 0 && <View style={[s.trilhaL, feito && s.trilhaLOk]} />}
                      <View style={{ alignItems: 'center', width: 84 }}>
                        <View style={[s.trilhaN, feito && s.trilhaNOk, i === passo && s.trilhaNAgora]}>
                          {feito ? <Icon name="check" size={11} color={selecao.texto} strokeWidth={3} /> : i === passo ? <PulseDot size={6} color={accents.branco} /> : null}
                        </View>
                        <Text style={[s.trilhaT, feito && { color: colors.textPrimary }]} numberOfLines={1}>{e}</Text>
                      </View>
                    </React.Fragment>
                  );
                })}
              </View>
            )}
            {r.concluido_em && <Text style={[s.vagaS, { marginTop: 10 }]}>Concluída {quando(r.concluido_em)}.</Text>}
          </View>
        );
      })}
      {d.credito > 0 && (
        <View style={[s.cartao, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
          <Sheen radius={radius.lg - 1} />
          <Objeto3D nome="moedas" size={56} style={{ margin: -6 }} />
          <View style={{ flex: 1 }}>
            <Text style={s.vagaN}>{brl(d.credito)} de crédito</Text>
            <Text style={s.vagaS}>Usado automaticamente no seu próximo Pix.</Text>
          </View>
        </View>
      )}
    </View>
  );
}

// ───────────────────────── confiança ─────────────────────────

export function ProtecaoPagamento({ a }: { a: Agendamento }) {
  const souPersonal = a.papel === 'personal';
  return (
    <View style={[s.cartao, { flexDirection: 'row', gap: 12, marginBottom: 14 }]}>
      <Sheen radius={radius.lg - 1} />
      <Objeto3D nome="escudo" size={62} style={{ margin: -6, marginRight: -2 }} />
      <View style={{ flex: 1 }}>
        <Text style={s.cabT}>Pagamento protegido</Text>
        <Text style={[s.corpo, { marginTop: 4 }]}>
          {souPersonal
            ? `O Pix do aluno fica guardado pelo Personal Prime e cai na sua carteira depois do treino: na hora em que o aluno confirma, ou ${LIBERACAO_H} h depois (${LIBERACAO_NOVATO_H} h nos seus 5 primeiros treinos).`
            : `O seu Pix fica guardado pelo Personal Prime. O personal só recebe depois do treino: quando você confirma ou, se você não contar nenhum problema, ${LIBERACAO_H} h depois (${LIBERACAO_NOVATO_H} h nos primeiros treinos dele).`}
        </Text>
      </View>
    </View>
  );
}

export function ParqTurma({ d }: { d: DetalheAgendamento }) {
  if (!d.parq?.length) return null;
  return (
    <View style={[s.cartao, { marginBottom: 14 }]}>
      <Sheen radius={radius.lg - 1} />
      <Cabeca objeto="prancheta" titulo={d.parq.length > 1 ? 'Saúde da turma' : 'Saúde do aluno'} sub="Resumo do questionário (PAR-Q)" />
      <View style={{ gap: 12 }}>
        {d.parq.map((p, i) => {
          const atencao = p.alguma_sim && !p.liberacao_medica;
          const cor = !p.respondido || atencao ? accents.perigo : p.alguma_sim ? accents.branco : accents.verde;
          return (
            <View key={`${p.nome}${i}`} style={{ flexDirection: 'row', gap: 10 }}>
              <View style={[s.ponto, { backgroundColor: cor }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.vagaN}>{p.nome}</Text>
                <Text style={s.vagaS}>
                  {!p.respondido ? 'Ainda não respondeu o questionário.' : !p.alguma_sim ? 'Nenhuma restrição informada.' : p.liberacao_medica ? 'Informou condição de saúde, com liberação médica.' : 'Informou condição de saúde, sem liberação médica. Converse antes de começar.'}
                </Text>
                {!!p.observacoes && <Text style={[s.vagaS, { color: colors.textPrimary, marginTop: 4 }]}>“{p.observacoes}”</Text>}
              </View>
            </View>
          );
        })}
      </View>
      <Text style={[s.nota, { marginTop: 12 }]}>Informação de saúde: use só para adaptar o treino. Não compartilhe.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  cab: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14, minHeight: 46 },
  cabT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, lineHeight: 22, letterSpacing: -0.35 },
  cabS: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, marginTop: 1 },
  over: { ...kicker, color: colors.textSecondary, flexShrink: 1 },
  corpo: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, marginTop: 4 },
  grande: { color: colors.textPrimary, ...tipo.numero, fontSize: 32, letterSpacing: -1.1 },
  falta: { color: colors.textPrimary, fontFamily: fonts.semi, fontVariant: ['tabular-nums'] },
  barra: { flexDirection: 'row', gap: 4 },
  barraP: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.09)' },
  barraOk: { backgroundColor: colors.primary },
  vaga: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  vagaVazia: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  vagaN: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  vagaS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2, lineHeight: 17 },
  selo: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: radius.pill },
  seloOk: { backgroundColor: selecao.fundo, borderWidth: 1, borderColor: 'rgba(61,214,140,0.3)' },
  seloT: { fontFamily: fonts.semi, fontSize: 11.5 },
  convite: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16, padding: 12, borderRadius: radius.md, ...poco },
  conviteR: { ...kicker, color: colors.textSecondary },
  conviteC: { color: colors.textPrimary, ...tipo.numero, fontSize: 22, letterSpacing: 2, marginTop: 2 },
  icBtn: { width: 42, height: 42, borderRadius: radius.sm, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fillStrong, alignItems: 'center', justifyContent: 'center' },
  icBtnCheio: { borderColor: 'rgba(255,255,255,0.16)', borderTopColor: 'rgba(255,255,255,0.38)', overflow: 'hidden' },
  preenche: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  nota: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, marginTop: 10 },
  digitos: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginVertical: 6 },
  digito: { width: 58, height: 70, borderRadius: radius.md, ...poco, alignItems: 'center', justifyContent: 'center' },
  digitoOn: { borderColor: selecao.borda, borderBottomColor: selecao.bordaTopo, backgroundColor: selecao.fundo },
  digitoOculto: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.textMuted },
  digitoT: { color: colors.textPrimary, ...tipo.numero, fontSize: 34 },
  linhaInfo: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  linhaInfoT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, flex: 1 },
  entrada: { marginTop: 14, borderRadius: radius.md, ...poco, borderColor: 'rgba(255,255,255,0.1)', borderBottomColor: 'rgba(255,255,255,0.16)' },
  entradaOk: { borderColor: selecao.borda, borderBottomColor: selecao.bordaTopo },
  entradaT: { color: colors.textPrimary, ...tipo.numero, fontSize: 36, letterSpacing: 18, textAlign: 'center', paddingVertical: 12 },
  previa: { marginTop: 12, padding: 10, borderRadius: radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border },
  previaT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, marginBottom: 2 },
  cartao: { padding: 16, borderRadius: radius.lg, ...vidro },
  trilha: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 14 },
  trilhaL: { flex: 1, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.09)', marginTop: 9 },
  trilhaLOk: { backgroundColor: alpha(colors.primary, 0.55) },
  trilhaN: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  trilhaNOk: { borderWidth: 1, borderColor: selecao.borda, backgroundColor: selecao.fundo },
  trilhaNAgora: { borderColor: 'rgba(255,255,255,0.5)', backgroundColor: colors.surfaceSolid },
  trilhaT: { color: colors.textMuted, fontFamily: fonts.medium, fontSize: 11, marginTop: 6 },
  ponto: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
