import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInRight, FadeOut } from 'react-native-reanimated';
import { Screen } from '@/components/ui/Screen';
import { Checkbox, InlineAlert, Title, TopoTela } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon } from '@/components/ui/Icon';
import { Pop, Reveal, Skeleton, Tap } from '@/components/ui/Motion';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { CartaoDestaque, Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, radius, selecao, tipo, vidro } from '@/theme/colors';
import { useVoltarPasso } from '@/hooks/useVoltarPasso';
import { api } from '@/lib/api';
import { diaMes } from '@/lib/format';
import type { Parq } from '@/types';

/** PAR-Q: as 7 perguntas clássicas de prontidão para atividade física, com um nome curto para o resumo. */
const PERGUNTAS = [
  { q: 'Algum médico já disse que você tem um problema no coração e que só deveria fazer atividade física com supervisão de um profissional de saúde?', c: 'Problema no coração' },
  { q: 'Você sente dor no peito quando pratica atividade física?', c: 'Dor no peito ao se exercitar' },
  { q: 'No último mês, você sentiu dor no peito mesmo sem praticar atividade física?', c: 'Dor no peito em repouso' },
  { q: 'Você perde o equilíbrio por causa de tontura, ou já perdeu a consciência?', c: 'Tontura ou desmaio' },
  { q: 'Você tem algum problema nos ossos ou nas articulações que pode piorar com atividade física?', c: 'Ossos ou articulações' },
  { q: 'Você toma algum remédio para pressão arterial ou para o coração?', c: 'Remédio para pressão ou coração' },
  { q: 'Você sabe de algum outro motivo pelo qual não deveria praticar atividade física?', c: 'Outro motivo' },
];
const N = PERGUNTAS.length;

/** Uma pergunta por vez: tocou na resposta, a próxima já aparece. No fim, a revisão e a autorização. */
export default function ParqTela() {
  const [atual, setAtual] = useState<Parq | null>(null);
  const [resp, setResp] = useState<(boolean | null)[]>(PERGUNTAS.map(() => null));
  const [passo, setPasso] = useState(0); // 0 a 6 são as perguntas; N é a revisão
  const [obs, setObs] = useState('');
  const [liberacao, setLiberacao] = useState(false);
  const [consent, setConsent] = useState(false);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [salvo, setSalvo] = useState<Parq | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);

  useEffect(() => {
    api.parq().then((p) => {
      setAtual(p);
      if (p.respondido && p.respostas?.length === N) {
        setResp(p.respostas);
        setObs(p.observacoes ?? '');
        setLiberacao(!!p.liberacao_medica);
        setPasso(N); // quem já respondeu cai direto na revisão
      }
    }).catch((e) => setErro(e.message));
  }, []);

  const algumSim = resp.some((r) => r === true);
  const completo = resp.every((r) => r !== null);
  const sair = () => (router.canGoBack() ? router.back() : router.replace('/(aluno)/(tabs)/perfil'));
  const voltar = useCallback(() => { clearTimeout(relogio.current); setErro(''); setPasso((p) => Math.max(0, p - 1)); }, []);
  const revisando = passo === N;
  const jaTinha = !!atual?.respondido;
  useVoltarPasso(revisando && jaTinha ? 0 : passo, voltar);

  const responder = (v: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    const nova = resp.map((x, j) => (j === passo ? v : x));
    setResp(nova); setErro('');
    // quem voltou para mudar uma resposta retorna à revisão; os outros seguem para a próxima
    const falta = nova.findIndex((x, j) => j > passo && x === null);
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setPasso(falta === -1 ? (nova.every((x) => x !== null) ? N : passo + 1) : falta), 280);
  };

  const salvar = async () => {
    if (!completo) return setErro('Responda as 7 perguntas.');
    if (!consent) return setErro('Para continuar, autorize o uso das respostas na sua segurança.');
    setErro(''); setBusy(true);
    try { setSalvo(await api.salvarParq(resp as boolean[], obs, algumSim && liberacao, consent)); }
    catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  if (salvo) {
    return (
      <Screen>
        <View style={{ alignItems: 'center', marginTop: 44 }}>
          <Pop><Objeto3D nome={salvo.valido ? 'selo' : 'prancheta'} size={196} flutua luz={0.3} /></Pop>
          <Text style={[s.titulo, { textAlign: 'center', marginTop: 18 }]}>{salvo.valido ? 'Tudo pronto para treinar' : 'Precisamos da liberação médica'}</Text>
          <Text style={[s.sub, { textAlign: 'center', maxWidth: 330 }]}>
            {salvo.valido
              ? `Suas respostas valem até ${salvo.valido_ate ? diaMes(salvo.valido_ate) : 'daqui a 1 ano'}. O personal de cada treino vê o resumo para adaptar os exercícios.`
              : 'Com alguma resposta "sim", só é possível agendar com liberação de um médico. Quando tiver, volte aqui e marque a opção.'}
          </Text>
        </View>
        <Button title={salvo.valido ? 'Continuar' : 'Voltar'} icon={salvo.valido ? 'arrow-right' : undefined} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(aluno)/(tabs)/busca'))} style={{ marginTop: 28 }} />
        {!salvo.valido && <Button title="Revisar respostas" variant="ghost" onPress={() => setSalvo(null)} />}
      </Screen>
    );
  }

  if (!atual && !erro) return <Screen><TopoTela titulo="Questionário de saúde" onVoltar={sair} /><Skeleton height={92} radiusPx={radius.lg} /><Skeleton height={232} radiusPx={radius.xl} style={{ marginTop: 16 }} /><Skeleton height={92} radiusPx={radius.lg} style={{ marginTop: 14 }} /></Screen>;

  const pergunta = PERGUNTAS[Math.min(passo, N - 1)];
  return (
    <Screen>
      <TopoTela titulo="Questionário de saúde" onVoltar={passo > 0 && !(revisando && jaTinha) ? voltar : sair} />
      <View style={s.progresso} accessibilityLabel={revisando ? 'Revisão das respostas' : `Pergunta ${passo + 1} de ${N}`}>
        {PERGUNTAS.map((_, i) => <View key={i} style={[s.traco, resp[i] !== null && { backgroundColor: alpha(colors.primary, 0.55) }, i === passo && { backgroundColor: colors.mint }]} />)}
      </View>

      {!revisando ? (<>
        <Title objeto="prancheta" sub={`São ${N} perguntas de sim ou não. Vale por um ano.`}>Antes de treinar, a sua saúde</Title>
        {!!erro && <InlineAlert>{erro}</InlineAlert>}
        <Animated.View key={passo} entering={FadeInRight.duration(260)} exiting={FadeOut.duration(90)}>
          <CartaoDestaque style={{ minHeight: 276, justifyContent: 'center', padding: 22 }}>{/* altura fixa: Não e Sim ficam no mesmo lugar em todas as perguntas */}
            <Text style={s.conta}>Pergunta {passo + 1} de {N}</Text>
            <Text style={s.pergunta} accessibilityRole="header">{pergunta.q}</Text>
          </CartaoDestaque>
          <View style={s.botoes}>
            {[false, true].map((v) => {
              const on = resp[passo] === v;
              return (
                <Tap key={String(v)} onPress={() => responder(v)} scaleTo={0.95} style={[s.bt, on && (v ? s.btSim : s.btNao)]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={v ? 'Sim' : 'Não'}>
                  <Sheen radius={radius.lg - 1} tint={on && !v ? colors.primary : undefined} forca={1.1} />
                  <View><Icon name={v ? 'check' : 'x'} size={24} color={on ? (v ? colors.textPrimary : selecao.texto) : colors.textSecondary} strokeWidth={2.4} /></View>
                  <Text style={[s.btT, on && { color: v ? colors.textPrimary : selecao.texto }]}>{v ? 'Sim' : 'Não'}</Text>
                </Tap>
              );
            })}
          </View>
        </Animated.View>
        <View style={s.privado}>
          <Icon name="lock" size={14} color={colors.textSecondary} style={{ marginTop: 2 }} />
          <Text style={s.privadoT}>Só o personal dos seus treinos vê o resumo, para adaptar os exercícios.</Text>
        </View>
      </>) : (
        <Reveal>
          <Title objeto="prancheta" sub="Confira as respostas. Toque em uma para mudar.">Tudo certo com as respostas?</Title>
          {atual?.respondido && atual.atualizado_em && (
            <InlineAlert kind={atual.valido ? 'success' : 'warning'}>{atual.valido ? `Respondido em ${diaMes(atual.atualizado_em)}. Atualize se algo mudou na sua saúde.` : 'Suas respostas precisam de atualização antes do próximo treino.'}</InlineAlert>
          )}
          <View style={s.lista}>
            <Sheen radius={radius.lg - 1} />
            {PERGUNTAS.map((p, i) => (
              <Tap key={p.c} onPress={() => setPasso(i)} scaleTo={0.99} style={[s.linha, i > 0 && s.linhaB]} accessibilityRole="button" accessibilityLabel={`${p.c}: ${resp[i] ? 'sim' : 'não'}. Mudar`}>
                <Text style={s.linhaT} numberOfLines={1}>{p.c}</Text>
                <Text style={[s.linhaV, resp[i] === true && { color: colors.textPrimary }]}>{resp[i] ? 'Sim' : 'Não'}</Text>
                <Icon name="chevron-right" size={16} color={colors.textMuted} />
              </Tap>
            ))}
          </View>

          {algumSim && (
            <Tile cor="branco" style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                <AccentIcon name="activity" cor="branco" size={38} />
                <Text style={[s.sub, { flex: 1, marginTop: 0, marginBottom: 0 }]}>Com alguma resposta “sim”, você só pode treinar com liberação de um médico. Isso protege você e o personal.</Text>
              </View>
              <Checkbox checked={liberacao} onChange={setLiberacao} label="Um médico me liberou para praticar atividade física." />
            </Tile>
          )}

          <View style={{ marginTop: 16 }}>
            <Input label="Algo que o personal deve saber? (opcional)" value={obs} onChangeText={(t) => setObs(t.slice(0, 500))} multiline placeholder="Ex.: asma controlada, cirurgia no joelho em 2023, gestação…" />
          </View>
          <View style={s.lgpd}>
            <Checkbox checked={consent} onChange={setConsent} label="Autorizo o uso destas respostas, que são dados de saúde, só para a segurança dos meus treinos, conforme a Política de Privacidade." />
          </View>
          {!!erro && <InlineAlert>{erro}</InlineAlert>}
          <Button title="Salvar respostas" icon="check" onPress={salvar} loading={busy} disabled={!completo} />
        </Reveal>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  titulo: { color: colors.textPrimary, ...tipo.h1, fontSize: 27, lineHeight: 33 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 16 },
  progresso: { flexDirection: 'row', gap: 5, marginBottom: 12 },
  traco: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' },
  conta: { color: colors.mint, fontFamily: fonts.semi, fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  pergunta: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 20, lineHeight: 29, letterSpacing: -0.4, marginTop: 10 },
  botoes: { flexDirection: 'row', gap: 12, marginTop: 14 },
  bt: { ...vidro, flex: 1, height: 92, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: glass.fillStrong },
  btNao: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  btSim: { backgroundColor: alpha(accents.branco, 0.12), borderColor: alpha(accents.branco, 0.4), borderTopColor: alpha(accents.branco, 0.55) },
  btT: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  privado: { flexDirection: 'row', gap: 9, marginTop: 18, paddingHorizontal: 4 },
  privadoT: { flex: 1, color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  lista: { ...vidro, borderRadius: radius.lg, overflow: 'hidden' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 16 },
  linhaB: { borderTopWidth: 1, borderTopColor: colors.border },
  linhaT: { flex: 1, color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  linhaV: { color: colors.mint, fontFamily: fonts.semi, fontSize: 14, lineHeight: 19 },
  lgpd: { marginTop: 4, padding: 14, paddingBottom: 0, borderRadius: radius.md, ...vidro, marginBottom: 14 },
});
