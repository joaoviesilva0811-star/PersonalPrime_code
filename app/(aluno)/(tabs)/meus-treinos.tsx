import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CardSkeleton, Reveal } from '@/components/ui/Motion';
import { Chip, Empty, Title } from '@/components/ui/Common';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { api } from '@/lib/api';
import { colors } from '@/theme/colors';
import type { Agendamento } from '@/types';

export default function MeusTreinos() {
  const [aba, setAba] = useState<'proximos' | 'historico'>('proximos');
  const [lista, setLista] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const carregar = useCallback(async () => { try { setLista(await api.listMeusAgendamentos()); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const ativos = ['pendente_pagamento', 'confirmado', 'em_andamento'];
  const prox = lista.filter((a) => ativos.includes(a.status));
  const hist = lista.filter((a) => !ativos.includes(a.status)).reverse();
  const mostrar = aba === 'proximos' ? prox : hist;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <Title sub="Acompanhe suas sessões e avalie quem treinou com você.">Meus treinos</Title>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
        <Chip label={`Próximos (${prox.length})`} active={aba === 'proximos'} onPress={() => setAba('proximos')} />
        <Chip label="Histórico" active={aba === 'historico'} onPress={() => setAba('historico')} />
      </View>
      {loading ? <CardSkeleton n={2} /> : mostrar.length === 0 ? (
        <Empty icon="calendar" title={aba === 'proximos' ? 'Nenhum treino marcado' : 'Sem histórico ainda'} text={aba === 'proximos' ? 'Encontre um personal e agende sua primeira sessão.' : 'Seus treinos concluídos aparecem aqui.'} />
      ) : mostrar.map((a, i) => (
        <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(a.status === 'pendente_pagamento' ? `/(aluno)/pagamento/${a.id}` : `/(aluno)/agendamento/${a.id}`)} /></Reveal>
      ))}
    </Screen>
  );
}
