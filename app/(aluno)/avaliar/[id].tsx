import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Confetti } from '@/components/ui/Confetti';
import { Pop } from '@/components/ui/Motion';
import { Avatar, Card, Carregando, Empty, InlineAlert, StarInput, Title, TopoTela } from '@/components/ui/Common';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts, tipo } from '@/theme/colors';
import { api } from '@/lib/api';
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

  useEffect(() => { api.getAgendamento(id).then(setA); }, [id]);
  if (!a) return <Screen><TopoTela titulo="Avaliação" /><Carregando texto="Carregando o treino…" /></Screen>;
  if (a.avaliado && !ok) return <Screen><Empty icon="check-circle" title="Treino já avaliado" text="Cada treino pode ser avaliado uma única vez."><Button title="Voltar" variant="secondary" onPress={() => router.replace('/(aluno)/(tabs)/meus-treinos')} /></Empty></Screen>;

  if (ok) return (
    <Screen>
      <Confetti n={28} />
      <View style={{ alignItems: 'center', marginTop: 70 }}>
        <Pop><Icon name="heart" size={60} color={colors.primary} fill /></Pop>
        <Title sub={confirmar === '1' ? 'Treino confirmado e pagamento liberado ao personal. Sua avaliação ajuda outros alunos a escolher com confiança.' : 'Sua avaliação ajuda outros alunos a escolher com confiança.'}>Obrigado!</Title>
        <Button title="Voltar aos treinos" onPress={() => router.replace('/(aluno)/(tabs)/meus-treinos')} style={{ alignSelf: 'stretch' }} />
      </View>
    </Screen>
  );

  // vindo de "Confirmar e avaliar": a mesma ação confirma o treino (libera o pagamento) e registra a nota
  const confirmando = confirmar === '1' && !a.confirmado && !a.liberado;
  const enviar = async () => {
    setErro(''); setBusy(true);
    try {
      if (confirmando) await api.confirmarTreino(a, nota, txt);
      else await api.avaliar(a, nota, txt);
      setOk(true);
    } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginVertical: 10 }}>
        <Avatar uri={a.personal_avatar} nome={a.personal_nome} size={84} />
        <Title sub="Como foi o treino?">{a.personal_nome}</Title>
      </View>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Card style={{ alignItems: 'center', marginBottom: 18 }}>
        <StarInput value={nota} onChange={setNota} />
        <Text style={{ color: colors.textPrimary, ...tipo.h3, marginTop: 14 }} accessibilityLiveRegion="polite">{FRASES[nota]}</Text>
      </Card>
      <Input label="Comentário (opcional)" value={txt} onChangeText={(t) => setTxt(t.slice(0, 500))} multiline placeholder="Conte como foi sua experiência…" />
      <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, fontVariant: ['tabular-nums'], textAlign: 'right', marginTop: -8, marginBottom: 16 }}>{txt.length}/500</Text>
      {confirmando && <InlineAlert kind="info">Ao enviar, você confirma que o treino aconteceu e o pagamento é liberado para {a.personal_nome.split(' ')[0]}.</InlineAlert>}
      <Button title={confirmando ? 'Confirmar e enviar' : 'Enviar avaliação'} icon={confirmando ? 'check' : undefined} onPress={enviar} loading={busy} />
      <Button title="Agora não" variant="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(aluno)/(tabs)/meus-treinos'))} />
    </Screen>
  );
}
