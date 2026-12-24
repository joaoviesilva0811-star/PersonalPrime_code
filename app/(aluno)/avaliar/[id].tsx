import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Confetti } from '@/components/ui/Confetti';
import { Pop } from '@/components/ui/Motion';
import { Avatar, Carregando, Empty, InlineAlert, StarInput, TopoTela } from '@/components/ui/Common';
import { CartaoDestaque } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts, tipo } from '@/theme/colors';
import { api } from '@/lib/api';
import { quando } from '@/lib/format';
import { sequencia } from '@/lib/jornada';
import { useJornada } from '@/store/jornadaStore';
import type { Agendamento } from '@/types';

const FRASES = ['', 'Poxa, o que aconteceu?', 'Pode melhorar', 'Foi bom', 'Muito bom!', 'Excelente!'];

export default function Avaliar() {
  const { id, confirmar } = useLocalSearchParams<{ id: string; confirmar?: string }>();
  const [a, setA] = useState<Agendamento | null>(null);
  const [nota, setNota] = useState(5);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const treinos = useJornada((s) => s.treinos);
  const atualizarJornada = useJornada((s) => s.carregar);

  useEffect(() => { api.getAgendamento(id).then(setA); }, [id]);
  if (!a) return <Screen><TopoTela titulo="Avaliação" /><Carregando texto="Carregando o treino…" /></Screen>;
  const primeiro = a.personal_nome.split(' ')[0];
  const aosTreinos = () => router.dismissTo('/(aluno)/(tabs)/meus-treinos');
  if (a.avaliado && !ok) return <Screen><TopoTela titulo="Avaliação" /><Empty objeto="estrela" title="Treino já avaliado" text="Cada treino pode ser avaliado uma única vez."><Button title="Voltar aos treinos" variant="secondary" onPress={aosTreinos} /></Empty></Screen>;

  if (ok) {
    const feitos = treinos.filter((t) => t.status === 'concluido').length;
    const semanas = sequencia(treinos);
    return (
      <Screen>
        <Confetti n={28} />
        <View style={{ alignItems: 'center', marginTop: 40 }}>
          <Pop><Objeto3D nome="trofeu" size={204} flutua luz={0.32} /></Pop>
          <Text style={[st.h, { marginTop: 14 }]}>{feitos === 1 ? 'Primeira aula feita!' : 'Treino feito!'}</Text>
          <Text style={st.sub}>{confirmar === '1' ? 'Treino confirmado e pagamento liberado ao personal. ' : ''}A sua avaliação ajuda outros alunos a escolher com confiança.</Text>
        </View>
        {feitos > 0 && (
          <View style={st.numeros}>
            <Numero v={feitos} t={feitos === 1 ? 'treino no app' : 'treinos no app'} />
            {semanas > 0 && <Numero v={semanas} t={semanas === 1 ? 'semana treinando' : 'semanas seguidas'} />}
          </View>
        )}
        {nota >= 4
          ? <Button title={`Marcar o próximo com ${primeiro}`} icon="arrow-right" pulsar onPress={() => router.replace(`/(aluno)/agendar/${a.personal_id}`)} style={{ marginTop: 26 }} />
          : <Button title="Marcar outro treino" icon="arrow-right" onPress={() => router.dismissTo('/(aluno)/(tabs)/treinar')} style={{ marginTop: 26 }} />}
        <Button title="Voltar aos treinos" variant="ghost" onPress={aosTreinos} style={{ marginTop: 6 }} />
      </Screen>
    );
  }

  // vindo de "Confirmar e avaliar": a mesma ação confirma o treino (libera o pagamento) e registra a nota
  const confirmando = confirmar === '1' && !a.confirmado && !a.liberado;
  const enviar = async () => {
    setErro(''); setBusy(true);
    try {
      if (confirmando) await api.confirmarTreino(a, nota, txt);
      else await api.avaliar(a, nota, txt);
      await atualizarJornada().catch(() => undefined);
      setOk(true);
    } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <TopoTela titulo="Avaliação" onVoltar={() => (router.canGoBack() ? router.back() : aosTreinos())} />
      <CartaoDestaque style={{ alignItems: 'center', paddingTop: 24, paddingBottom: 26, marginBottom: 20 }}>
        <Avatar uri={a.personal_avatar} nome={a.personal_nome} size={88} />
        <Text style={[st.h, { fontSize: 23, lineHeight: 29, marginTop: 16 }]}>Como foi o treino com {primeiro}?</Text>
        <Text style={[st.sub, { marginTop: 4 }]}>{quando(a.inicio).replace(/^./, (c) => c.toUpperCase())}</Text>
        <View style={{ marginTop: 20, alignSelf: 'stretch', paddingHorizontal: 6 }}><StarInput value={nota} onChange={setNota} /></View>
        <Text style={st.frase} accessibilityLiveRegion="polite">{FRASES[nota]}</Text>
      </CartaoDestaque>
      <Input label={nota <= 3 ? 'Conte o que aconteceu (opcional)' : 'Comentário (opcional)'} value={txt} onChangeText={(t) => setTxt(t.slice(0, 500))} multiline placeholder={nota <= 3 ? 'O que poderia ter sido melhor?' : 'O que você mais gostou?'} />
      <Text style={st.conta}>{txt.length}/500</Text>
      {confirmando && <InlineAlert kind="info">Ao enviar, você confirma que o treino aconteceu e o pagamento é liberado para {primeiro}.</InlineAlert>}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Button title={confirmando ? 'Confirmar e enviar' : 'Enviar avaliação'} icon="check" onPress={enviar} loading={busy} />
      <Button title="Agora não" variant="ghost" onPress={() => (router.canGoBack() ? router.back() : aosTreinos())} />
    </Screen>
  );
}

function Numero({ v, t }: { v: number; t: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={st.n}>{v}</Text>
      <Text style={st.nT}>{t}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  h: { color: colors.textPrimary, ...tipo.h1, fontSize: 29, lineHeight: 35, textAlign: 'center' },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 330 },
  frase: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, lineHeight: 21, marginTop: 14 },
  conta: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, fontVariant: ['tabular-nums'], textAlign: 'right', marginTop: -8, marginBottom: 16 },
  numeros: { flexDirection: 'row', marginTop: 24, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  n: { color: colors.textPrimary, ...tipo.numero, fontSize: 30, lineHeight: 36, letterSpacing: -1 },
  nT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, marginTop: 2 },
});
