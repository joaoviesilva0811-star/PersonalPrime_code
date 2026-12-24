import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router, useFocusEffect } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Reveal, Tap } from '@/components/ui/Motion';
import { Card, Empty, STATUS_INFO, Title } from '@/components/ui/Common';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { colors, fonts, glass, selecao, tipo } from '@/theme/colors';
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
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: STATUS_INFO[st].color, marginRight: 6 }} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 }}>{st === 'cancelado_aluno' ? 'Cancelado' : STATUS_INFO[st].label}</Text>
          </View>
        ))}
      </View>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <Tap onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} scaleTo={0.9} hitSlop={8} style={st.navBtn} accessibilityRole="button" accessibilityLabel="Mês anterior"><Icon name="chevron-left" size={20} color={colors.textPrimary} /></Tap>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, letterSpacing: -0.2 }}>{MESES_LONGOS[mes.getMonth()]} {mes.getFullYear()}</Text>
          <Tap onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))} scaleTo={0.9} hitSlop={8} style={st.navBtn} accessibilityRole="button" accessibilityLabel="Próximo mês"><Icon name="chevron-right" size={20} color={colors.textPrimary} /></Tap>
        </View>
        <View style={{ flexDirection: 'row' }}>{DOW.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: colors.textMuted, fontFamily: fonts.semi, fontSize: 11, marginBottom: 8 }}>{d}</Text>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 46 }} />;
            const k = chaveDia(d);
            const n = porDia.get(k)?.length ?? 0;
            const ativo = chaveDia(sel) === k;
            const ehHoje = chaveDia(hoje) === k;
            return (
              <Pressable key={i} onPress={() => { Haptics.selectionAsync().catch(() => {}); setSel(d); }} style={{ width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${d.getDate()}, ${n} treinos`} accessibilityState={{ selected: ativo }}>
                <View style={[st.dia, ativo ? st.diaOn : ehHoje ? st.diaHoje : null]}>
                  <Text style={{ color: ativo ? selecao.texto : colors.textPrimary, fontFamily: ativo || ehHoje ? fonts.semi : fonts.regular, fontSize: 13.5, fontVariant: ['tabular-nums'] }}>{d.getDate()}</Text>
                </View>
                {n > 0 && (
                  <View style={{ position: 'absolute', bottom: 1, flexDirection: 'row', gap: 2 }}>
                    {(porDia.get(k) ?? []).slice(0, 3).map((a) => <View key={a.id} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: STATUS_INFO[a.status].color }} />)}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 }}>
        <Text style={{ color: colors.textPrimary, ...tipo.h3 }}>{sel.getDate()} de {MESES_LONGOS[sel.getMonth()]}</Text>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>{doDia.length} {doDia.length === 1 ? 'treino' : 'treinos'}</Text>
      </View>
      {doDia.length === 0 ? <Empty objeto="calendario" title="Nenhum treino neste dia" text="Toque em outro dia do calendário para ver os treinos marcados." /> : doDia.map((a, i) => <Reveal key={a.id + chaveDia(sel)} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}
    </Screen>
  );
}

const st = StyleSheet.create({
  navBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  dia: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  diaOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, borderWidth: 1.5 },
  diaHoje: { borderColor: 'rgba(255,255,255,0.28)' },
});
