import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, TextInput, View, Pressable, Linking } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { CardSkeleton, Reveal } from '@/components/ui/Motion';
import { Chip, Empty, InlineAlert } from '@/components/ui/Common';
import { PersonalCard } from '@/components/personal/PersonalCard';
import { FILTROS_PADRAO, FilterSheet } from '@/components/personal/FilterSheet';
import { colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { distanciaMetros } from '@/lib/rules';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { useAuth } from '@/store/authStore';
import { ESPECIALIDADES } from '@/lib/mockPersonals';
import type { Filtros, PersonalResumo } from '@/types';

export default function Busca() {
  const user = useAuth((s) => s.user)!;
  const { referencia, negada } = useLocalizacao();
  const [lista, setLista] = useState<PersonalResumo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_PADRAO);
  const [sheet, setSheet] = useState(false);

  const carregar = useCallback(async () => {
    try { setErro(''); setLista(await api.listPersonals()); }
    catch (e: any) { setErro(e.message); }
  }, []);
  useEffect(() => { carregar().finally(() => setLoading(false)); }, [carregar]);

  const resultado = useMemo(() => {
    const q = filtros.busca.trim().toLowerCase();
    return lista
      .map((p) => ({ p, d: distanciaMetros(referencia, { latitude: p.latitude, longitude: p.longitude }) }))
      .filter(({ p, d }) =>
        (!q || p.nome.toLowerCase().includes(q) || p.especialidades.some((e) => e.toLowerCase().includes(q))) &&
        (!filtros.especialidade || p.especialidades.includes(filtros.especialidade)) &&
        p.preco_hora <= filtros.precoMax && d / 1000 <= filtros.distanciaMaxKm && p.rating >= filtros.notaMin &&
        (!filtros.apenasDisponiveis || p.disponivel))
      .sort((a, b) => filtros.ordem === 'preco' ? a.p.preco_hora - b.p.preco_hora : filtros.ordem === 'avaliacao' ? b.p.rating - a.p.rating : a.d - b.d);
  }, [lista, filtros, referencia]);

  const ativos = (filtros.precoMax !== 300 ? 1 : 0) + (filtros.distanciaMaxKm !== 50 ? 1 : 0) + (filtros.notaMin > 0 ? 1 : 0) + (filtros.apenasDisponiveis ? 1 : 0);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>Olá, {user.nome.split(" ")[0]}</Text>
      <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 26, lineHeight: 34, marginBottom: 16 }}>Bora treinar hoje?</Text>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 14 }}>
          <Icon name="search" size={18} color={colors.textSecondary} />
          <TextInput value={filtros.busca} onChangeText={(t) => setFiltros({ ...filtros, busca: t })} placeholder="Nome ou especialidade" placeholderTextColor={colors.textMuted} style={{ flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, paddingVertical: 14, marginLeft: 10 }} accessibilityLabel="Buscar personal" />
        </View>
        <Pressable onPress={() => setSheet(true)} style={{ width: 52, borderRadius: radius.md, backgroundColor: ativos ? colors.primary : colors.surface, borderWidth: 1.5, borderColor: ativos ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Abrir filtros">
          <Icon name="sliders" size={20} color={ativos ? '#04120A' : colors.primary} />
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18, marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        <Chip label="Todos" active={!filtros.especialidade} onPress={() => setFiltros({ ...filtros, especialidade: null })} />
        {ESPECIALIDADES.map((e) => <Chip key={e} label={e} active={filtros.especialidade === e} onPress={() => setFiltros({ ...filtros, especialidade: filtros.especialidade === e ? null : e })} />)}
      </ScrollView>

      {negada && (
        <Pressable onPress={() => Linking.openSettings().catch(() => {})} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }} accessibilityRole="button">
          <Icon name="navigation" size={13} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 6, flex: 1 }}>Distâncias a partir do centro de SP. <Text style={{ color: colors.primary, fontFamily: fonts.semi }}>Ativar localização</Text></Text>
        </Pressable>
      )}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      {loading ? <CardSkeleton n={3} /> : resultado.length === 0 ? (
        <Empty icon="search" title="Nenhum personal encontrado" text="Tente ampliar os filtros ou buscar por outra especialidade." />
      ) : resultado.map(({ p, d }, i) => <Reveal key={p.id} i={i}><PersonalCard p={p} distM={d} onPress={() => router.push(`/(aluno)/personal/${p.id}`)} /></Reveal>)}

      <FilterSheet visible={sheet} onClose={() => setSheet(false)} filtros={filtros} onChange={setFiltros} />
    </Screen>
  );
}
