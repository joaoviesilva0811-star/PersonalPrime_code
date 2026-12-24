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
import { MESES_LONGOS, diaRelativo } from '@/lib/format';
import { chaveDia } from '@/lib/rules';
import type { Agendamento } from '@/types';

const DOW = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const LEGENDA = [
  { t: 'Marcado', cor: STATUS_INFO.confirmado.color },
  { t: 'Feito', cor: STATUS_INFO.concluido.color },
  { t: 'Cancelado ou falta', cor: STATUS_INFO.cancelado_aluno.color },
];

export default function Agenda() {
  const hoje = new Date();
  const esteMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const [mes, setMes] = useState(esteMes);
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
  const noMes = cells.reduce((n, d) => n + (d ? (porDia.get(chaveDia(d)) ?? []).filter((a) => !a.status.startsWith('cancelado') && a.status !== 'expirado' && a.status !== 'nao_realizado').length : 0), 0);
  const outroMes = chaveDia(mes) !== chaveDia(esteMes);
  const relativo = diaRelativo(sel.toISOString());
  const perto = relativo === 'Hoje' || relativo === 'Amanhã' ? relativo : null;

  return (
    <Screen>
      <Title objeto="calendario" sub="Toque em um dia para ver quem treina com você.">Minha agenda</Title>
      <Card>
        <View style={st.topo}>
          <Tap onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))} scaleTo={0.9} hitSlop={8} style={st.navBtn} accessibilityRole="button" accessibilityLabel="Mês anterior"><Icon name="chevron-left" size={20} color={colors.textPrimary} /></Tap>
          <Tap onPress={() => { setMes(esteMes); setSel(hoje); }} disabled={!outroMes} hitSlop={8} style={{ alignItems: 'center' }} accessibilityRole="button" accessibilityLabel={outroMes ? 'Voltar para o mês atual' : `${MESES_LONGOS[mes.getMonth()]} de ${mes.getFullYear()}`}>
            <Text style={st.mes}>{MESES_LONGOS[mes.getMonth()]} {mes.getFullYear()}</Text>
            <Text style={[st.mesS, outroMes && { color: colors.mint, fontFamily: fonts.semi }]}>{outroMes ? 'Voltar para hoje' : `${noMes} ${noMes === 1 ? 'treino' : 'treinos'} no mês`}</Text>
          </Tap>
          <Tap onPress={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))} scaleTo={0.9} hitSlop={8} style={st.navBtn} accessibilityRole="button" accessibilityLabel="Próximo mês"><Icon name="chevron-right" size={20} color={colors.textPrimary} /></Tap>
        </View>
        <View style={{ flexDirection: 'row' }}>{DOW.map((d, i) => <Text key={i} style={st.dow}>{d}</Text>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={st.celula} />;
            const k = chaveDia(d);
            const n = porDia.get(k)?.length ?? 0;
            const ativo = chaveDia(sel) === k;
            const ehHoje = chaveDia(hoje) === k;
            return (
              <Pressable key={i} onPress={() => { Haptics.selectionAsync().catch(() => {}); setSel(d); }} style={st.celula} accessibilityRole="button" accessibilityLabel={`${d.getDate()}, ${n} ${n === 1 ? 'treino' : 'treinos'}`} accessibilityState={{ selected: ativo }}>
                <View style={[st.dia, ativo ? st.diaOn : ehHoje ? st.diaHoje : n > 0 ? st.diaCheio : null]}>
                  <Text style={{ color: ativo ? selecao.texto : n > 0 || ehHoje ? colors.textPrimary : colors.textSecondary, fontFamily: ativo || ehHoje || n > 0 ? fonts.semi : fonts.regular, fontSize: 14, fontVariant: ['tabular-nums'] }}>{d.getDate()}</Text>
                </View>
                {n > 0 && (
                  <View style={st.pontos}>
                    {(porDia.get(k) ?? []).slice(0, 3).map((a) => <View key={a.id} style={[st.ponto, { backgroundColor: STATUS_INFO[a.status].color }]} />)}
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
        <View style={st.legenda}>
          {LEGENDA.map((l) => (
            <View key={l.t} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={[st.ponto, { width: 7, height: 7, borderRadius: 4, marginRight: 6, backgroundColor: l.cor }]} />
              <Text style={st.legendaT}>{l.t}</Text>
            </View>
          ))}
        </View>
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 }}>
        <Text style={{ color: colors.textPrimary, ...tipo.h3 }}>{perto ? `${perto}, ` : ''}{sel.getDate()} de {MESES_LONGOS[sel.getMonth()].toLowerCase()}</Text>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>{doDia.length} {doDia.length === 1 ? 'treino' : 'treinos'}</Text>
      </View>
      {doDia.length === 0
        ? <Empty objeto="cronometro" title="Nenhum treino neste dia" text="Os dias com um ponto embaixo têm treino marcado." />
        : doDia.map((a, i) => <Reveal key={a.id + chaveDia(sel)} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}
    </Screen>
  );
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  mes: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, letterSpacing: -0.3 },
  mesS: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12.5, marginTop: 2 },
  navBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  dow: { flex: 1, textAlign: 'center', color: colors.textMuted, fontFamily: fonts.semi, fontSize: 12, marginBottom: 8 },
  celula: { width: `${100 / 7}%`, height: 48, alignItems: 'center', justifyContent: 'center' },
  dia: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  diaCheio: { backgroundColor: glass.fillStrong, borderColor: glass.border },
  diaOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, borderWidth: 1.5 },
  diaHoje: { borderColor: 'rgba(255,255,255,0.28)' },
  pontos: { position: 'absolute', bottom: 0, flexDirection: 'row', gap: 2 },
  ponto: { width: 4, height: 4, borderRadius: 2 },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6, marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  legendaT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 },
});
