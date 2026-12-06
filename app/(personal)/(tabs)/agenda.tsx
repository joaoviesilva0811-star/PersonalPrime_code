import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Reveal } from '@/components/ui/Motion';
import { Card, Empty, STATUS_INFO, Title } from '@/components/ui/Common';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { MESES_LONGOS } from '@/lib/format';
import { chaveDia } from '@/lib/rules';
import type { Agendamento } from '@/types';

const DOW = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function Agenda() {
  const hoje = new Date();
  const [mes, setMes] = useState(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
  const [sel, setSel] = useState(hoje);
  const [lista, setLista] = useState<Agendamento[]>([]);
  useFocusEffect(useCallback(() => { api.listMeusAgendamentos().then(setLista); }, []));

  const porDia = useMemo(() => {
    const m = new Map<string, Agendamento[]>();
    for (const a of lista) { if (a.status === 'pendente_pagamento') continue; const k = chaveDia(new Date(a.inicio)); m.set(k, [...(m.get(k) ?? []), a]); }
    return m;
  }, [lista]);

  const primeiro = mes.getDay();
  const total = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(primeiro).fill(null), ...Array.from({ length: total }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i + 1))];
  const doDia = (porDia.get(chaveDia(sel)) ?? []).sort((a, b) => a.inicio.localeCompare(b.inicio));

  return (
    <Screen>
      <Title sub="Toque em um dia para ver os treinos. Cada ponto mostra o status.">Minha agenda</Title>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: -6, marginBottom: 14 }}>
        {(['confirmado', 'em_andamento', 'concluido', 'cancelado_aluno'] as const).map((st) => (
          <View key={st} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: STATUS_INFO[st].color, marginRight: 6 }} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11 }}>{st === 'cancelado_aluno' ? 'Cancelado' : STATUS_INFO[st].label}</Text>
          </View>
        ))}
      </View>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Pressable onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} hitSlop={12} accessibilityLabel="Mês anterior"><Icon name="chevron-left" size={24} color={colors.primary} /></Pressable>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 }}>{MESES_LONGOS[mes.getMonth()]} {mes.getFullYear()}</Text>
          <Pressable onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))} hitSlop={12} accessibilityLabel="Próximo mês"><Icon name="chevron-right" size={24} color={colors.primary} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>{DOW.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: colors.textMuted, fontFamily: fonts.semi, fontSize: 11, marginBottom: 6 }}>{d}</Text>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 44 }} />;
            const k = chaveDia(d);
            const n = porDia.get(k)?.length ?? 0;
            const ativo = chaveDia(sel) === k;
            const ehHoje = chaveDia(hoje) === k;
            return (
              <Pressable key={i} onPress={() => setSel(d)} style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${d.getDate()}, ${n} treinos`}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: ativo ? colors.primary : 'transparent', borderWidth: ehHoje && !ativo ? 1.5 : 0, borderColor: colors.primary }}>
                  <Text style={{ color: ativo ? '#04120A' : colors.textPrimary, fontFamily: ativo ? fonts.bold : fonts.medium, fontSize: 13 }}>{d.getDate()}</Text>
                </View>
                {n > 0 && (
                  <View style={{ position: 'absolute', bottom: 0, flexDirection: 'row', gap: 2 }}>
                    {(porDia.get(k) ?? []).slice(0, 3).map((a) => <View key={a.id} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: STATUS_INFO[a.status].color }} />)}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16, marginTop: 22, marginBottom: 12 }}>
        {sel.getDate()} de {MESES_LONGOS[sel.getMonth()]} · {doDia.length} {doDia.length === 1 ? 'treino' : 'treinos'}
      </Text>
      {doDia.length === 0 ? <Empty icon="sun" title="Nenhum treino neste dia" /> : doDia.map((a, i) => <Reveal key={a.id + chaveDia(sel)} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}
    </Screen>
  );
}
