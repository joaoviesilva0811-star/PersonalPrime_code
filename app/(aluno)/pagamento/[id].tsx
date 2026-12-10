import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import QRCode from 'react-native-qrcode-svg';
import { Screen } from '@/components/ui/Screen';
import { Confetti } from '@/components/ui/Confetti';
import { Pop, PulseDot, Reveal, Skeleton, Tap } from '@/components/ui/Motion';
import { Avatar, InlineAlert, TopoTela } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { LinearGradient } from 'expo-linear-gradient';
import { CartaoDestaque, Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, gradients, kicker, poco, radius, selecao, tipo, vidro } from '@/theme/colors';
import { api, codigoLegivel, linkConvite } from '@/lib/api';
import { hasBackend } from '@/lib/backend';
import { brl, diaRelativo, hhmm, restante } from '@/lib/format';
import { useCountdown } from '@/hooks/useCountdown';
import type { Agendamento, Cobranca, Finalidade } from '@/types';

const TITULO: Record<Finalidade, string> = {
  reserva: 'Pague com Pix',
  minha_cota: 'Pague a sua parte',
  cobrir: 'Pagar as vagas abertas',
  reduzir: 'Treinar com quem pagou',
};

export default function Pagamento() {
  const { id, finalidade } = useLocalSearchParams<{ id: string; finalidade?: Finalidade }>();
  const [ag, setAg] = useState<Agendamento | null>(null);
  const [cob, setCob] = useState<Cobranca | null>(null);
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const pedido = useRef(false);
  const seg = useCountdown(cob?.expiraEm ?? ag?.expira_em);

  const gerar = useCallback(async () => {
    setErro('');
    try {
      const a = await api.getAgendamento(id);
      if (!a) return setErro('Treino não encontrado.');
      setAg(a);
      const c = await api.criarCobranca(id, finalidade);
      setCob(c);
      if (c.pago) { setPago(true); setAg(await api.getAgendamento(id)); }
    } catch (e: any) { setErro(e.message); }
  }, [id, finalidade]);

  useEffect(() => { if (!pedido.current) { pedido.current = true; gerar(); } }, [gerar]);

  // confere o pagamento a cada 3 s: a confirmação chega pelo webhook do banco
  useEffect(() => {
    if (pago || !cob?.pagamentoId) return;
    const t = setInterval(async () => {
      const st = await api.statusPagamento(cob.pagamentoId).catch(() => null);
      if (st === 'pago') {
        setPago(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setAg(await api.getAgendamento(id).catch(() => null));
      }
    }, 3000);
    return () => clearInterval(t);
  }, [cob?.pagamentoId, pago, id]);

  if (!ag) {
    return (
      <Screen>
        <Topo />
        {erro ? <InlineAlert>{erro}</InlineAlert> : <PixCarregando />}
      </Screen>
    );
  }

  const fin: Finalidade = cob?.finalidade ?? finalidade ?? 'reserva';
  if (pago) return <Sucesso a={ag} fin={fin} />;

  const expirou = !!cob && !!cob.expiraEm && seg === 0;
  if (expirou || ['cancelado_aluno', 'cancelado_personal', 'expirado'].includes(ag.status)) {
    return (
      <Screen>
        <Topo />
        <View style={{ alignItems: 'center', marginTop: 40 }}>
          <AccentIcon name="clock" cor="prata" size={72} />
          <Text style={[st.titulo, { textAlign: 'center', marginTop: 18 }]}>O tempo para pagar acabou</Text>
          <Text style={[st.sub, { textAlign: 'center' }]}>{fin === 'reserva' ? 'O horário voltou para a agenda do personal. Nada foi cobrado.' : 'Este Pix não vale mais. Nada foi cobrado.'}</Text>
        </View>
        <View style={{ gap: 10, marginTop: 28 }}>
          {fin !== 'reserva' && ag.status === 'aguardando_grupo' && <Button title="Gerar novo Pix" icon="rotate-ccw" onPress={() => { setCob(null); gerar(); }} />}
          {fin === 'reserva' && <Button title="Escolher outro horário" icon="calendar" onPress={() => router.replace(`/(aluno)/agendar/${ag.personal_id}`)} />}
          <Button title="Ver treino" variant="ghost" onPress={() => router.replace(`/(aluno)/agendamento/${ag.id}`)} />
        </View>
      </Screen>
    );
  }

  const urgente = seg > 0 && seg < 120;
  const corTempo = urgente ? accents.perigo : accents.branco;
  const copiar = async () => {
    if (!cob?.codigoPix) return;
    await Clipboard.setStringAsync(cob.codigoPix);
    Haptics.selectionAsync().catch(() => {});
    setCopiado(true); setTimeout(() => setCopiado(false), 2500);
  };

  return (
    <Screen>
      <Topo />
      <Text style={st.titulo}>{TITULO[fin]}</Text>
      <Text style={st.sub}>{ag.personal_nome} · {diaRelativo(ag.inicio)}, {hhmm(ag.inicio)}</Text>
      {!!erro && <View style={{ marginTop: 14 }}><InlineAlert>{erro}</InlineAlert></View>}

      <Reveal i={0}>
        <CartaoDestaque style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={st.over}>Valor no Pix</Text>
            {cob?.expiraEm && seg > 0 ? (
              <View style={[st.tempo, { backgroundColor: alpha(corTempo, 0.12), borderColor: alpha(corTempo, 0.3) }]}>
                <Icon name="stopwatch" size={13} color={corTempo} />
                <Text style={[st.tempoT, { color: corTempo }]}>{restante(seg)}</Text>
              </View>
            ) : null}
          </View>
          <Text style={st.valor}>{cob ? brl(cob.valorPix) : '—'}</Text>
          {cob && cob.valorCredito > 0 && (
            <Text style={st.detalhe}>{brl(cob.valor)} com {brl(cob.valorCredito)} do seu crédito</Text>
          )}
          {fin === 'reduzir' && <Text style={st.detalhe}>A diferença para o treino com {ag.vagas_pagas} {ag.vagas_pagas === 1 ? 'pessoa' : 'pessoas'}.</Text>}
          {fin === 'cobrir' && <Text style={st.detalhe}>Você paga as vagas que ficaram abertas e a turma treina completa.</Text>}

          <View style={st.qrCaixa}>
            {cob?.qrCodeBase64 ? (
              <Image source={{ uri: `data:image/png;base64,${cob.qrCodeBase64}` }} style={{ width: 196, height: 196 }} contentFit="contain" accessibilityLabel="QR Code do Pix" />
            ) : cob?.codigoPix ? (
              <QRCode value={cob.codigoPix} size={196} />
            ) : (
              <View style={{ width: 196, height: 196, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#000" /></View>
            )}
          </View>

          <Text style={[st.over, { marginTop: 16 }]}>Pix copia e cola</Text>
          <View style={st.copia}>
            <Text numberOfLines={1} style={st.copiaT} selectable>{cob?.codigoPix ?? 'gerando…'}</Text>
            <Tap onPress={copiar} disabled={!cob?.codigoPix} scaleTo={0.94} style={[st.copiar, copiado && st.copiado]} accessibilityRole="button" accessibilityLabel="Copiar código Pix">
              <Icon name={copiado ? 'check' : 'copy'} size={15} color={copiado ? selecao.texto : colors.textPrimary} />
              <Text style={[st.copiarT, copiado && { color: selecao.texto }]}>{copiado ? 'Copiado' : 'Copiar'}</Text>
            </Tap>
          </View>
        </CartaoDestaque>
      </Reveal>

      <Reveal i={1}>
        <View style={st.passos}>
          {['Abra o app do seu banco', 'Pix → ler QR Code ou copia e cola', 'Volte aqui: a confirmação é automática'].map((t, i) => (
            <View key={t} style={st.passo}>
              <View style={st.passoN}><Text style={st.passoNT}>{i + 1}</Text></View>
              <Text style={st.passoT}>{t}</Text>
            </View>
          ))}
        </View>
        <View style={st.esperando}>
          <PulseDot size={8} />
          <Text style={st.esperandoT}>Aguardando o pagamento…</Text>
        </View>
      </Reveal>

      <Reveal i={2}>
        <View style={st.aviso}>
          <Icon name="shield" size={18} color={colors.mint} style={{ marginTop: 1 }} />
          <Text style={st.avisoT}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>Pague só por esta tela. </Text>
            O recebedor é o Personal Prime, que guarda o valor até o treino acontecer. Nunca faça Pix direto para o personal nem por pedido no chat.
          </Text>
        </View>
      </Reveal>

      {!hasBackend && cob && (
        <Button title="Prévia: simular o Pix pago" icon="zap" variant="secondary" loading={simulando}
          onPress={async () => { setSimulando(true); try { await api.simularPagamento(cob.pagamentoId); } finally { setSimulando(false); } }} style={{ marginTop: 18 }} />
      )}
    </Screen>
  );
}

function Topo() {
  return <TopoTela titulo="Pagamento" />;
}

/** Esqueleto do cartão do Pix enquanto a cobrança é gerada. */
function PixCarregando() {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Gerando o Pix">
      <Skeleton height={28} width="62%" radiusPx={8} />
      <Skeleton height={14} width="44%" radiusPx={6} style={{ marginTop: 10 }} />
      <View style={[st.resumo, { marginTop: 18, padding: 18 }]}>
        <Skeleton height={11} width="30%" radiusPx={5} />
        <Skeleton height={36} width="52%" radiusPx={8} style={{ marginTop: 12 }} />
        <Skeleton height={224} width={224} radiusPx={radius.lg} style={{ alignSelf: 'center', marginTop: 18 }} />
        <Skeleton height={46} radiusPx={radius.md} style={{ marginTop: 18 }} />
      </View>
    </View>
  );
}

/** Depois do Pix: treino confirmado ou turma se formando (com o convite pronto para mandar). */
function Sucesso({ a, fin }: { a: Agendamento; fin: Finalidade }) {
  const [copiado, setCopiado] = useState(false);
  const grupo = a.status === 'aguardando_grupo';
  const codigo = a.convite_token;
  const titulo = fin === 'minha_cota' ? 'Sua parte está paga!' : grupo ? 'Reserva garantida!' : 'Treino confirmado!';
  const texto = grupo
    ? a.papel === 'organizador'
      ? `Agora mande o convite. Cada pessoa paga ${brl(a.valor_por_pessoa)} pelo app${a.grupo_ate ? ` até ${hhmm(a.grupo_ate)}` : ''}.`
      : 'Você está na turma. Assim que todo mundo pagar, o treino fica confirmado e você recebe um aviso.'
    : `O dinheiro fica guardado até o treino. O chat com ${a.personal_nome.split(' ')[0]} já está aberto.`;

  const compartilhar = async () => {
    if (!codigo) return;
    try {
      await Share.share({ message: `Bora treinar junto? Treino com ${a.personal_nome} ${diaRelativo(a.inicio).toLowerCase()} às ${hhmm(a.inicio)}, em ${a.local_nome}. A sua parte é ${brl(a.valor_por_pessoa)}. No app Personal Prime, use o código ${codigoLegivel(codigo)} ou abra: ${linkConvite(codigo)}` });
    } catch { /* fechou */ }
  };

  return (
    <Screen>
      <Confetti />
      <View style={{ alignItems: 'center', marginTop: 56 }}>
        <Pop>
          <View style={st.check}>
            <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.preenche}>
              <Icon name="check" size={52} color={colors.onPrimary} strokeWidth={3} />
            </LinearGradient>
          </View>
        </Pop>
        <Text style={[st.titulo, { textAlign: 'center', marginTop: 24 }]}>{titulo}</Text>
        <Text style={[st.sub, { textAlign: 'center', maxWidth: 320 }]}>{texto}</Text>
      </View>

      {grupo && a.papel === 'organizador' && codigo && (
        <Reveal i={1}>
          <Tile cor="branco" style={{ marginTop: 26, padding: 18 }}>
            <Text style={st.over}>Código do convite</Text>
            <Text style={st.codigo} selectable>{codigoLegivel(codigo)}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <Button small variant="secondary" color={accents.branco} icon={copiado ? 'check' : 'copy'} title={copiado ? 'Copiado' : 'Copiar'} style={{ flex: 1 }}
                onPress={async () => { await Clipboard.setStringAsync(codigoLegivel(codigo)); setCopiado(true); setTimeout(() => setCopiado(false), 2200); }} />
              <Button small icon="share-2" title="Enviar convite" style={{ flex: 1.4 }} onPress={compartilhar} />
            </View>
          </Tile>
        </Reveal>
      )}

      <Reveal i={2}>
        <View style={st.resumo}>
          <Sheen radius={radius.lg - 1} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar uri={a.personal_avatar} nome={a.personal_nome} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={st.resumoN} numberOfLines={1}>{a.personal_nome}</Text>
              <Text style={st.detalhe} numberOfLines={1}>{diaRelativo(a.inicio)}, {hhmm(a.inicio)} · {a.local_nome}</Text>
            </View>
          </View>
          {grupo && a.participantes > 1 && (
            <View style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {Array.from({ length: a.participantes }, (_, i) => <View key={i} style={[st.vaga, i < a.vagas_pagas && st.vagaOk]} />)}
              </View>
              <Text style={[st.detalhe, { marginTop: 8 }]}>{a.vagas_pagas} de {a.participantes} pagos{a.grupo_ate ? ` · a turma fecha às ${hhmm(a.grupo_ate)}` : ''}</Text>
            </View>
          )}
          <View style={st.resumoDiv} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Icon name={grupo ? 'rotate-ccw' : 'lock'} size={16} color={colors.mint} />
            <Text style={[st.detalhe, { flex: 1, marginTop: 0, lineHeight: 19 }]}>
              {grupo
                ? a.papel === 'organizador'
                  ? 'Se a turma não fechar, você pode pagar as vagas que faltam ou reduzir a turma. Sem isso, todos recebem 100% de volta.'
                  : 'Se a turma não fechar, você recebe 100% de volta no mesmo Pix.'
                : 'No dia, o código de início aparece no app quando você estiver no local, a partir de 30 minutos antes.'}
            </Text>
          </View>
        </View>
      </Reveal>

      <View style={{ marginTop: 22, gap: 8 }}>
        <Button title="Ver meu treino" variant={grupo && a.papel === 'organizador' ? 'secondary' : 'primary'} icon="arrow-right" onPress={() => router.replace(`/(aluno)/agendamento/${a.id}`)} />
        <Button title="Voltar ao início" variant="ghost" onPress={() => router.replace('/(aluno)/(tabs)/meus-treinos')} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  titulo: { color: colors.textPrimary, ...tipo.h1 },
  resumo: { marginTop: 22, padding: 16, borderRadius: radius.lg, ...vidro },
  resumoN: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 },
  resumoDiv: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  vaga: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.09)' },
  vagaOk: { backgroundColor: colors.primary },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 6 },
  over: { ...kicker, color: colors.textSecondary },
  tempo: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, borderWidth: 1 },
  tempoT: { fontFamily: fonts.semi, fontSize: 13, fontVariant: ['tabular-nums'] },
  valor: { color: colors.textPrimary, ...tipo.numero, fontSize: 40, lineHeight: 48, letterSpacing: -1.4, marginTop: 6 },
  detalhe: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginTop: 2 },
  qrCaixa: { alignSelf: 'center', marginTop: 18, padding: 14, borderRadius: radius.lg, backgroundColor: '#FFFFFF' },
  copia: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, padding: 6, paddingLeft: 12, borderRadius: radius.md, ...poco },
  copiaT: { flex: 1, color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  copiar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 36, borderRadius: radius.sm, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  copiado: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  copiarT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 12 },
  passos: { marginTop: 18, gap: 10 },
  passo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  passoN: { width: 24, height: 24, borderRadius: 12, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center' },
  passoNT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 12, fontVariant: ['tabular-nums'] },
  passoT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, flex: 1 },
  esperando: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 20 },
  esperandoT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13 },
  aviso: { flexDirection: 'row', gap: 10, marginTop: 20, padding: 14, borderRadius: radius.md, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  avisoT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 19, flex: 1 },
  check: { width: 104, height: 104, borderRadius: 34, backgroundColor: accents.verde, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'rgba(255,255,255,0.5)', transform: [{ rotate: '-6deg' }] },
  preenche: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  codigo: { color: colors.textPrimary, ...tipo.numero, fontSize: 34, lineHeight: 42, letterSpacing: 3, marginTop: 6 },
});
