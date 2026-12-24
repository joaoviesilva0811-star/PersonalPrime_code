import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, Switch, Text, View, type ScrollViewInstance } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CountUp, GrowBar, PulseDot, Reveal, Skeleton } from '@/components/ui/Motion';
import { Avatar, Card, coresDaChave, Empty, InlineAlert, SectionTitle, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { accents, colors, fonts, glass, kicker, poco, radius, selecao, tipo } from '@/theme/colors';
import { CartaoDestaque } from '@/components/ui/Glass';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { Icon } from '@/components/ui/Icon';
import { api, DashboardMetrics } from '@/lib/api';
import { brl, nota1, quando } from '@/lib/format';
import { useAuth } from '@/store/authStore';
import { useSinal } from '@/store/sinalStore';
import { alvo, guardarY, registrarRolagem } from '@/lib/alvos';
import type { PersonalResumo } from '@/types';

export default function Dashboard() {
  const user = useAuth((s) => s.user)!;
  const [m, setM] = useState<DashboardMetrics | null>(null);
  const [p, setP] = useState<PersonalResumo | null>(null);
  const [msg, setMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');

  const { abrir, sincronizar, versao } = useSinal();
  const rolagem = useRef<ScrollViewInstance>(null);
  useEffect(() => registrarRolagem('painel', (y) => rolagem.current?.scrollTo({ y, animated: true })), []);

  const carregar = useCallback(async () => {
    try { setErro(''); const [d, me] = await Promise.all([api.dashboard(), api.meuPersonal()]); setM(d); setP(me); sincronizar(me); setMsg((x) => x || me?.mensagem_disponibilidade || ''); }
    catch (e: any) { setErro(e.message); }
  }, [sincronizar]);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  // o Sinal Verde também muda pelo botão do meio da barra
  useEffect(() => { if (versao) carregar(); }, [versao, carregar]);

  const toggleDisp = async (v: boolean) => { setP((x) => x && { ...x, disponivel: v }); try { await api.atualizarPersonal({ disponivel: v, mensagem_disponibilidade: msg }); } catch (e: any) { setErro(e.message); carregar(); } };
  const max = Math.max(1, ...(m?.treinosPorSemana ?? [1]));

  return (
    <Screen scrollRef={rolagem} refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>Bom treino, {user.nome.split(' ')[0]}</Text>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 28, letterSpacing: -0.9 }}>Seu painel</Text>
        </View>
        <Avatar uri={user.avatar_url} nome={user.nome} size={46} />
      </View>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      {!m || !p ? <PainelCarregando /> : (<>
        {p.cref_validado === false && (
          <Tile cor="branco" onPress={() => router.push('/(personal)/(tabs)/minha-conta')} accessibilityLabel="CREF em análise" style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <AccentIcon name="award" cor="branco" size={44} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[st.kicker, { color: accents.branco }]}>CREF EM ANÁLISE</Text>
                <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, lineHeight: 20, marginTop: 4 }}>Seu perfil aparece para os alunos assim que validarmos o registro {p.cref || 'informado'}.</Text>
                <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginTop: 4 }}>Enquanto isso, deixe bio, fotos, modalidades e preço prontos em Minha conta.</Text>
              </View>
            </View>
          </Tile>
        )}
        <Tile cor={p.sinal_verde_ativo ? 'verde' : 'prata'} onPress={abrir} accessibilityLabel="Sinal Verde" style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={[st.sinalIc, p.sinal_verde_ativo && { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo }]}>
              <Icon name="radio" size={22} color={p.sinal_verde_ativo ? colors.mint : colors.textSecondary} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {p.sinal_verde_ativo && <PulseDot size={6} />}
                <Text style={[st.kicker, { color: p.sinal_verde_ativo ? colors.mint : colors.textSecondary }]}>SINAL VERDE {p.sinal_verde_ativo ? 'LIGADO' : 'DESLIGADO'}</Text>
              </View>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15.5, lineHeight: 21, letterSpacing: -0.2, marginTop: 4 }} numberOfLines={2}>{p.sinal_verde_ativo ? `Alunos veem você agora em ${p.sinal_verde_local ?? 'seu local'}` : 'Avise que está pronto para treinar agora'}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={colors.textMuted} />
          </View>
        </Tile>

        <View ref={alvo('painel-saldo')} onLayout={guardarY('painel-saldo')} collapsable={false}>
        <CartaoDestaque onPress={() => router.push('/(personal)/(tabs)/carteira')} accessibilityLabel="Abrir carteira">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={st.kicker}>DISPONÍVEL PARA SAQUE</Text>
            <View style={st.icCartao}><Icon name="wallet" size={17} color={colors.textPrimary} /></View>
          </View>
          <CountUp value={m.carteira.disponivel} format={brl} style={st.saldo} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            {[
              { l: 'Guardado', v: m.carteira.em_garantia + m.carteira.a_liberar },
              { l: m.carteira.em_analise > 0 ? 'Este mês' : 'Recebido no mês', v: m.carteira.recebido_mes },
              ...(m.carteira.em_analise > 0 ? [{ l: 'Em análise', v: m.carteira.em_analise }] : []),
            ].map((x) => (
              <View key={x.l} style={st.mini}>
                <Text style={st.miniL} numberOfLines={1}>{x.l}</Text>
                <Text style={st.miniV}>{brl(x.v)}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 12 }}>
            {m.carteira.proxima_liberacao ? `Próxima liberação ${quando(m.carteira.proxima_liberacao)} · ` : ''}{m.carteira.treinos_mes} {m.carteira.treinos_mes === 1 ? 'treino' : 'treinos'} no mês
          </Text>
        </CartaoDestaque>
        </View>

        {m.contestacoesAbertas > 0 && (
          <View style={{ marginTop: 12 }}>
            <InlineAlert kind="warning">{m.contestacoesAbertas === 1 ? 'Um aluno contou um problema' : `${m.contestacoesAbertas} alunos contaram problemas`} depois do treino. O valor fica em análise até a nossa equipe responder.</InlineAlert>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <Tile cor="branco" style={{ flex: 1 }}>
            <AccentIcon name="star" cor="branco" size={34} />
            <CountUp value={m.rating} format={(n) => (m.totalAvaliacoes ? nota1(n) : '–')} style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 30, letterSpacing: -1, marginTop: 10 }} />
            <StarRating value={m.rating} size={12} numero={false} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 6 }}>{m.totalAvaliacoes} {m.totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'}</Text>
          </Tile>
          <Tile cor="branco" style={{ flex: 1.35 }}>
            <Text style={[st.kicker, { marginBottom: 10 }]}>TREINOS / SEMANA</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 76, gap: 8 }}>
              {m.treinosPorSemana.map((n, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ color: i === 3 ? colors.textPrimary : colors.textMuted, fontFamily: fonts.semi, fontSize: 12, marginBottom: 4 }}>{n}</Text>
                  <GrowBar height={Math.max(4, (n / max) * 48)} delay={i * 110} color={i === 3 ? colors.primary : 'rgba(255,255,255,0.1)'} gradient={i === 3 ? [colors.mint, colors.primary] : undefined} />
                </View>
              ))}
            </View>
            <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 6 }} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              {['-3s', '-2s', '-1s', 'Atual'].map((l, i) => <Text key={l} style={{ flex: 1, textAlign: 'center', color: i === 3 ? colors.textPrimary : colors.textMuted, fontFamily: i === 3 ? fonts.semi : fonts.regular, fontSize: 11 }}>{l}</Text>)}
            </View>
          </Tile>
        </View>

        <SectionTitle>Disponibilidade</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>Disponível agora</Text><Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Aparece como disponível no catálogo.</Text></View>
            <Switch value={p.disponivel} onValueChange={toggleDisp} {...coresDaChave()} />
          </View>
          <Input label="Mensagem para os alunos" value={msg} onChangeText={setMsg} onEndEditing={() => api.atualizarPersonal({ mensagem_disponibilidade: msg }).catch(() => {})} placeholder="Recado curto que aparece no seu perfil" />
        </Card>

        <SectionTitle>Treinos de hoje</SectionTitle>
        {m.hoje.length === 0 ? <Empty icon="coffee" title="Dia livre por enquanto" text="Quando alguém agendar para hoje, aparece aqui." /> : m.hoje.map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}

        {m.proximos.length > 0 && (<>
          <SectionTitle right={<Text onPress={() => router.push('/(personal)/(tabs)/agenda')} style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 13 }} accessibilityRole="link">Ver agenda</Text>}>Próximos</SectionTitle>
          {m.proximos.slice(0, 3).map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}
        </>)}

      </>)}
    </Screen>
  );
}

/** Esqueleto do painel enquanto os números chegam. */
function PainelCarregando() {
  return (
    <View style={{ gap: 12 }}>
      <Skeleton height={84} radiusPx={radius.xl} />
      <Skeleton height={176} radiusPx={radius.xl} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Skeleton height={150} radiusPx={radius.xl} style={{ flex: 1 }} />
        <Skeleton height={150} radiusPx={radius.xl} style={{ flex: 1.35 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  kicker: { ...kicker, color: colors.textSecondary },
  sinalIc: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  icCartao: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  saldo: { color: colors.textPrimary, ...tipo.numero, fontSize: 38, letterSpacing: -1.4, marginTop: 8 },
  mini: { flex: 1, paddingVertical: 9, paddingHorizontal: 10, borderRadius: radius.sm, ...poco },
  miniL: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11.5 },
  miniV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, letterSpacing: -0.2, marginTop: 3, fontVariant: ['tabular-nums'] },
});
