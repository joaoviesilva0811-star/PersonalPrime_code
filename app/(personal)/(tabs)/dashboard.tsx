import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, Switch, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CountUp, GrowBar, Reveal } from '@/components/ui/Motion';
import { Avatar, Card, Empty, InlineAlert, SectionTitle, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { SinalVerdeSheet } from '@/components/personal/SinalVerdeSheet';
import { accents, alpha, colors, fonts, sobreSolido } from '@/theme/colors';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { Icon } from '@/components/ui/Icon';
import { api, DashboardMetrics } from '@/lib/api';
import { brl, quando } from '@/lib/format';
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
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>Bom treino, {user.nome.split(' ')[0]}</Text>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 28, letterSpacing: -0.9 }}>Seu painel</Text>
        </View>
        <Avatar uri={user.avatar_url} nome={user.nome} size={46} />
      </View>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      {!m || !p ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (<>
        {p.cref_validado === false && (
          <Tile cor="branco" onPress={() => router.push('/(personal)/(tabs)/minha-conta')} accessibilityLabel="CREF em análise" style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <AccentIcon name="award" cor="branco" size={44} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ color: accents.branco, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.8 }}>CREF EM ANÁLISE</Text>
                <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, lineHeight: 20, marginTop: 4 }}>Seu perfil aparece para os alunos assim que validarmos o registro {p.cref || 'informado'}.</Text>
                <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginTop: 4 }}>Enquanto isso, deixe bio, fotos, modalidades e preço prontos em Minha conta.</Text>
              </View>
            </View>
          </Tile>
        )}
        <Tile cor={p.sinal_verde_ativo ? 'verde' : 'prata'} solido={p.sinal_verde_ativo} onPress={() => setSheet(true)} accessibilityLabel="Sinal Verde" style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: p.sinal_verde_ativo ? sobreSolido.forte : alpha(accents.prata, 0.1), borderWidth: p.sinal_verde_ativo ? 0 : 1, borderColor: alpha(accents.prata, 0.24), borderTopColor: alpha(accents.prata, 0.4) }}>
              <Icon name="radio" size={24} color={p.sinal_verde_ativo ? colors.mint : accents.prata} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={{ color: p.sinal_verde_ativo ? sobreSolido.suave : colors.textSecondary, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.8 }}>SINAL VERDE {p.sinal_verde_ativo ? 'LIGADO' : 'DESLIGADO'}</Text>
              <Text style={{ color: p.sinal_verde_ativo ? sobreSolido.forte : colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, letterSpacing: -0.3, marginTop: 3 }} numberOfLines={2}>{p.sinal_verde_ativo ? `Alunos veem você agora em ${p.sinal_verde_local ?? 'seu local'}` : 'Avise que está pronto para treinar agora'}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={p.sinal_verde_ativo ? sobreSolido.forte : colors.textSecondary} />
          </View>
        </Tile>

        <Tile cor="branco" solido onPress={() => router.push('/(personal)/(tabs)/carteira')} accessibilityLabel="Abrir carteira">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: sobreSolido.suave, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.8 }}>DISPONÍVEL PARA SAQUE</Text>
            <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: sobreSolido.forte }}>
              <Icon name="wallet" size={17} color={colors.mint} />
            </View>
          </View>
          <CountUp value={m.carteira.disponivel} format={brl} style={{ color: sobreSolido.forte, fontFamily: fonts.display, fontSize: 38, letterSpacing: -1.4, marginTop: 6 }} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            {[
              { l: 'Guardado', v: m.carteira.em_garantia + m.carteira.a_liberar },
              { l: 'Recebido no mês', v: m.carteira.recebido_mes },
              ...(m.carteira.em_analise > 0 ? [{ l: 'Em análise', v: m.carteira.em_analise }] : []),
            ].map((x) => (
              <View key={x.l} style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(4,20,13,0.07)', borderWidth: 1, borderColor: 'rgba(4,20,13,0.08)' }}>
                <Text style={{ color: sobreSolido.suave, fontFamily: fonts.medium, fontSize: 10.5 }}>{x.l}</Text>
                <Text style={{ color: sobreSolido.forte, fontFamily: fonts.semi, fontSize: 14, letterSpacing: -0.2, marginTop: 2 }}>{brl(x.v)}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: sobreSolido.suave, fontFamily: fonts.regular, fontSize: 12, marginTop: 10 }}>
            {m.carteira.proxima_liberacao ? `Próxima liberação ${quando(m.carteira.proxima_liberacao)} · ` : ''}{m.carteira.treinos_mes} {m.carteira.treinos_mes === 1 ? 'treino' : 'treinos'} no mês
          </Text>
        </Tile>

        {m.contestacoesAbertas > 0 && (
          <View style={{ marginTop: 12 }}>
            <InlineAlert kind="warning">{m.contestacoesAbertas === 1 ? 'Um aluno contou um problema' : `${m.contestacoesAbertas} alunos contaram problemas`} depois do treino. O valor fica em análise até a nossa equipe responder.</InlineAlert>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <Tile cor="branco" style={{ flex: 1 }}>
            <AccentIcon name="star" cor="branco" size={34} />
            <CountUp value={m.rating} format={(n) => (m.totalAvaliacoes ? n.toFixed(1) : '–')} style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 30, letterSpacing: -1, marginTop: 10 }} />
            <StarRating value={m.rating} size={11} numero={false} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11, marginTop: 4 }}>{m.totalAvaliacoes} {m.totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'}</Text>
          </Tile>
          <Tile cor="verde" style={{ flex: 1.35 }}>
            <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.6, marginBottom: 8 }}>TREINOS / SEMANA</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 74, gap: 8 }}>
              {m.treinosPorSemana.map((n, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: i === 3 ? colors.mint : colors.textSecondary, fontFamily: fonts.semi, fontSize: 11, marginBottom: 4 }}>{n}</Text>
                  <GrowBar height={Math.max(4, (n / max) * 48)} delay={i * 120} color={i === 3 ? accents.verde : alpha(accents.verde, 0.18)} gradient={i === 3 ? [colors.mint, colors.primary] : undefined} />
                </View>
              ))}
            </View>
            <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 6 }} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              {['-3s', '-2s', '-1s', 'Atual'].map((l, i) => <Text key={l} style={{ flex: 1, textAlign: 'center', color: i === 3 ? colors.textPrimary : colors.textMuted, fontFamily: i === 3 ? fonts.semi : fonts.regular, fontSize: 9 }}>{l}</Text>)}
            </View>
          </Tile>
        </View>

        <SectionTitle>Disponibilidade</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>Disponível agora</Text><Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Aparece como disponível no catálogo.</Text></View>
            <Switch value={p.disponivel} onValueChange={toggleDisp} trackColor={{ true: colors.primary, false: colors.borderStrong }} thumbColor="#FFFFFF" />
          </View>
          <Input label="Mensagem para os alunos" value={msg} onChangeText={setMsg} onEndEditing={() => api.atualizarPersonal({ mensagem_disponibilidade: msg }).catch(() => {})} placeholder="Recado curto que aparece no seu perfil" />
        </Card>

        <SectionTitle>Treinos de hoje</SectionTitle>
        {m.hoje.length === 0 ? <Empty icon="coffee" title="Dia livre por enquanto" text="Quando alguém agendar para hoje, aparece aqui." /> : m.hoje.map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}

        {m.proximos.length > 0 && (<>
          <SectionTitle right={<Text onPress={() => router.push('/(personal)/(tabs)/agenda')} style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 13 }}>Ver agenda</Text>}>Próximos</SectionTitle>
          {m.proximos.slice(0, 3).map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}
        </>)}

        <SinalVerdeSheet visible={sheet} onClose={() => setSheet(false)} ativo={p.sinal_verde_ativo} local={p.sinal_verde_local ?? ''} onSave={async (ativo, local) => { await api.atualizarPersonal({ sinal_verde_ativo: ativo, sinal_verde_local: ativo ? local : null }); await carregar(); }} />
      </>)}
    </Screen>
  );
}
