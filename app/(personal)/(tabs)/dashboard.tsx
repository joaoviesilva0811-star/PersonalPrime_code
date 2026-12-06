import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, Switch, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { CountUp, GrowBar, Reveal } from '@/components/ui/Motion';
import { Card, Empty, InlineAlert, SectionTitle, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { SinalVerdeSheet } from '@/components/personal/SinalVerdeSheet';
import { colors, fonts, radius, shadow } from '@/theme/colors';
import { api, DashboardMetrics } from '@/lib/api';
import { brl } from '@/lib/format';
import { useAuth } from '@/store/authStore';
import { useSinalVerdeTracking } from '@/hooks/useSinalVerdeTracking';
import type { PersonalResumo } from '@/types';

export default function Dashboard() {
  const user = useAuth((s) => s.user)!;
  const [m, setM] = useState<DashboardMetrics | null>(null);
  const [p, setP] = useState<PersonalResumo | null>(null);
  const [msg, setMsg] = useState('');
  const [sheet, setSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    try { setErro(''); const [d, me] = await Promise.all([api.dashboard(), api.meuPersonal()]); setM(d); setP(me); setMsg((x) => x || me?.mensagem_disponibilidade || ''); }
    catch (e: any) { setErro(e.message); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  useSinalVerdeTracking(!!p?.sinal_verde_ativo);

  const toggleDisp = async (v: boolean) => { setP((x) => x && { ...x, disponivel: v }); try { await api.atualizarPersonal({ disponivel: v, mensagem_disponibilidade: msg }); } catch (e: any) { setErro(e.message); carregar(); } };
  const max = Math.max(1, ...(m?.treinosPorSemana ?? [1]));

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>Bom treino, {user.nome.split(' ')[0]}</Text>
      <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 26, marginBottom: 16 }}>Seu painel</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      {!m || !p ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (<>
        <LinearGradient colors={['#10301C', '#08180F']} style={[{ borderRadius: radius.xl, padding: 20, borderWidth: 1, borderColor: 'rgba(62,207,110,0.3)' }, shadow]}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 }}>GANHOS DO MÊS (líquido · 85%)</Text>
          <CountUp value={m.liquidoMes} format={brl} style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 36, marginVertical: 4 }} />
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Bruto: {brl(m.brutoMes)} · Plataforma 15%: {brl(m.brutoMes - m.liquidoMes)}</Text>
        </LinearGradient>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <Card style={{ flex: 1 }}>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginBottom: 6 }}>Avaliação</Text>
            <CountUp value={m.rating} format={(n) => n.toFixed(1)} style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 26 }} />
            <StarRating value={m.rating} size={11} />
            <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, marginTop: 4 }}>{m.totalAvaliacoes} avaliações</Text>
          </Card>
          <Card style={{ flex: 1.3 }}>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginBottom: 8 }}>Treinos por semana</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 70, gap: 8 }}>
              {m.treinosPorSemana.map((n, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 11, marginBottom: 2 }}>{n}</Text>
                  <GrowBar height={Math.max(4, (n / max) * 46)} delay={i * 120} color={i === 3 ? colors.primary : colors.primaryDark + '88'} />
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              {['-3s', '-2s', '-1s', 'Atual'].map((l) => <Text key={l} style={{ flex: 1, textAlign: 'center', color: colors.textMuted, fontFamily: fonts.regular, fontSize: 9 }}>{l}</Text>)}
            </View>
          </Card>
        </View>

        <SectionTitle>Disponibilidade</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: colors.textPrimary, fontFamily: fonts.bold }}>Disponível agora</Text><Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Aparece como disponível no catálogo.</Text></View>
            <Switch value={p.disponivel} onValueChange={toggleDisp} trackColor={{ true: colors.primaryDark, false: colors.border }} thumbColor={p.disponivel ? colors.primary : '#888'} />
          </View>
          <Input label="Mensagem para os alunos" value={msg} onChangeText={setMsg} onEndEditing={() => api.atualizarPersonal({ mensagem_disponibilidade: msg }).catch(() => {})} placeholder="Ex.: Aceito alunos agora!" />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}><Text style={{ color: colors.textPrimary, fontFamily: fonts.bold }}>Sinal Verde {p.sinal_verde_ativo ? '· ativo' : ''}</Text><Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{p.sinal_verde_ativo ? `Ativo em ${p.sinal_verde_local}` : 'Indique que está num local pronto para treinar.'}</Text></View>
            <Button title={p.sinal_verde_ativo ? 'Editar' : 'Ativar'} small variant="secondary" onPress={() => setSheet(true)} />
          </View>
        </Card>

        <SectionTitle>Treinos de hoje</SectionTitle>
        {m.hoje.length === 0 ? <Empty icon="coffee" title="Dia livre por enquanto" text="Quando alguém agendar para hoje, aparece aqui." /> : m.hoje.map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}

        <SinalVerdeSheet visible={sheet} onClose={() => setSheet(false)} ativo={p.sinal_verde_ativo} local={p.sinal_verde_local ?? ''} onSave={async (ativo, local) => { await api.atualizarPersonal({ sinal_verde_ativo: ativo, sinal_verde_local: ativo ? local : null }); await carregar(); }} />
      </>)}
    </Screen>
  );
}
