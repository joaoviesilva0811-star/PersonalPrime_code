import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Checkbox, InlineAlert } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon } from '@/components/ui/Icon';
import { Pop, Reveal, Tap } from '@/components/ui/Motion';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { accents, alpha, colors, fonts, glass, radius, vidro } from '@/theme/colors';
import { api } from '@/lib/api';
import { dataCurta } from '@/lib/format';
import type { Parq } from '@/types';

/** PAR-Q: as 7 perguntas clássicas de prontidão para atividade física. */
const PERGUNTAS = [
  'Algum médico já disse que você tem um problema no coração e que só deveria fazer atividade física com supervisão de um profissional de saúde?',
  'Você sente dor no peito quando pratica atividade física?',
  'No último mês, você sentiu dor no peito mesmo sem praticar atividade física?',
  'Você perde o equilíbrio por causa de tontura, ou já perdeu a consciência?',
  'Você tem algum problema nos ossos ou nas articulações que pode piorar com atividade física?',
  'Você toma algum remédio para pressão arterial ou para o coração?',
  'Você sabe de algum outro motivo pelo qual não deveria praticar atividade física?',
];

export default function ParqTela() {
  const [atual, setAtual] = useState<Parq | null>(null);
  const [resp, setResp] = useState<(boolean | null)[]>(PERGUNTAS.map(() => null));
  const [obs, setObs] = useState('');
  const [liberacao, setLiberacao] = useState(false);
  const [consent, setConsent] = useState(false);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [salvo, setSalvo] = useState<Parq | null>(null);

  useEffect(() => {
    api.parq().then((p) => {
      setAtual(p);
      if (p.respondido && p.respostas?.length === PERGUNTAS.length) {
        setResp(p.respostas);
        setObs(p.observacoes ?? '');
        setLiberacao(!!p.liberacao_medica);
      }
    }).catch((e) => setErro(e.message));
  }, []);

  const respondidas = resp.filter((r) => r !== null).length;
  const algumSim = resp.some((r) => r === true);
  const completo = respondidas === PERGUNTAS.length;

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
        <View style={{ alignItems: 'center', marginTop: 70 }}>
          <Pop><AccentIcon name={salvo.valido ? 'check-circle' : 'alert-triangle'} cor={salvo.valido ? 'verde' : 'branco'} size={88} solid={salvo.valido} /></Pop>
          <Text style={[s.titulo, { textAlign: 'center', marginTop: 22 }]}>{salvo.valido ? 'Tudo pronto para treinar' : 'Precisamos da liberação médica'}</Text>
          <Text style={[s.sub, { textAlign: 'center', maxWidth: 330 }]}>
            {salvo.valido
              ? `Suas respostas valem até ${salvo.valido_ate ? dataCurta(salvo.valido_ate) : 'daqui a 1 ano'}. O personal de cada treino vê o resumo para adaptar os exercícios.`
              : 'Com alguma resposta "sim", só é possível agendar com liberação de um médico. Quando tiver, volte aqui e marque a opção.'}
          </Text>
        </View>
        <Button title={salvo.valido ? 'Continuar' : 'Voltar'} icon={salvo.valido ? 'arrow-right' : undefined} onPress={() => (router.canGoBack() ? router.back() : router.replace('/(aluno)/(tabs)/busca'))} style={{ marginTop: 30 }} />
        {!salvo.valido && <Button title="Revisar respostas" variant="ghost" onPress={() => setSalvo(null)} />}
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={s.topo}>
        <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace('/(aluno)/(tabs)/perfil'))} style={s.redondo} accessibilityRole="button" accessibilityLabel="Voltar">
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </Tap>
      </View>
      <Text style={s.titulo}>Questionário de saúde</Text>
      <Text style={s.sub}>São 7 perguntas de sim ou não (PAR-Q), pedidas antes de qualquer atividade física. Leva um minuto e vale por um ano.</Text>
      {atual?.respondido && atual.atualizado_em && (
        <View style={{ marginBottom: 14 }}><InlineAlert kind={atual.valido ? 'success' : 'warning'}>{atual.valido ? `Respondido em ${dataCurta(atual.atualizado_em)}. Atualize se algo mudou na sua saúde.` : 'Suas respostas precisam de atualização antes do próximo treino.'}</InlineAlert></View>
      )}

      <View style={s.progresso}>
        <View style={[s.progressoB, { width: `${(respondidas / PERGUNTAS.length) * 100}%` }]} />
      </View>
      <Text style={s.progressoT}>{respondidas} de {PERGUNTAS.length} respondidas</Text>

      <View style={{ gap: 10, marginTop: 14 }}>
        {PERGUNTAS.map((q, i) => (
          <Reveal key={i} i={i}>
            <View style={[s.q, resp[i] === true && { borderColor: alpha(accents.branco, 0.3), borderTopColor: alpha(accents.branco, 0.45) }]}>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={[s.num, resp[i] !== null && { backgroundColor: accents.verde, borderColor: accents.verde }]}>
                  {resp[i] !== null ? <Icon name="check" size={12} color={colors.onPrimary} strokeWidth={3} /> : <Text style={s.numT}>{i + 1}</Text>}
                </View>
                <Text style={s.qT}>{q}</Text>
              </View>
              <View style={s.botoes}>
                {[false, true].map((v) => {
                  const on = resp[i] === v;
                  return (
                    <Tap key={String(v)} onPress={() => setResp((r) => r.map((x, j) => (j === i ? v : x)))} scaleTo={0.96}
                      style={[s.bt, on && (v ? s.btSim : s.btNao)]} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${v ? 'Sim' : 'Não'} para a pergunta ${i + 1}`}>
                      <Text style={[s.btT, on && { color: v ? colors.textPrimary : colors.onPrimary }]}>{v ? 'Sim' : 'Não'}</Text>
                    </Tap>
                  );
                })}
              </View>
            </View>
          </Reveal>
        ))}
      </View>

      {algumSim && (
        <Tile cor="branco" style={{ marginTop: 16 }}>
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
      {atual === null ? <ActivityIndicator color={colors.primary} /> : <Button title="Salvar respostas" icon="check" onPress={salvar} loading={busy} disabled={!completo} />}
    </Screen>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', marginBottom: 18 },
  redondo: { width: 42, height: 42, borderRadius: 14, ...vidro, alignItems: 'center', justifyContent: 'center' },
  titulo: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 27, letterSpacing: -0.9 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, marginTop: 6, marginBottom: 16 },
  progresso: { height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  progressoB: { height: 5, borderRadius: 3, backgroundColor: accents.verde },
  progressoT: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 11, marginTop: 8 },
  q: { padding: 14, borderRadius: radius.lg, ...vidro },
  num: { width: 24, height: 24, borderRadius: 8, borderWidth: 1, borderColor: glass.border, backgroundColor: glass.fillStrong, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  numT: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 11 },
  qT: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 21, flex: 1 },
  botoes: { flexDirection: 'row', gap: 8, marginTop: 12, marginLeft: 36 },
  bt: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong },
  btNao: { backgroundColor: accents.verde, borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'rgba(255,255,255,0.42)' },
  btSim: { backgroundColor: alpha(accents.branco, 0.12), borderColor: alpha(accents.branco, 0.4), borderTopColor: alpha(accents.branco, 0.55) },
  btT: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 14 },
  lgpd: { marginTop: 4, padding: 14, paddingBottom: 0, borderRadius: radius.md, ...vidro, marginBottom: 14 },
});
