import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, Switch, Text, View, type ScrollViewInstance } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CountUp, GrowBar, PulseDot, Pulso, Reveal, Skeleton } from '@/components/ui/Motion';
import { Avatar, Card, coresDaChave, Empty, InlineAlert, SectionTitle, StarRating } from '@/components/ui/Common';
import { Input } from '@/components/ui/Input';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { colors, fonts, kicker, poco, radius, tipo } from '@/theme/colors';
import { CartaoDestaque, CartaoEsmeralda } from '@/components/ui/Glass';
import { Tile } from '@/components/brand/Tile';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { PilulaVer } from '@/components/personal/PilulaVer';
import { PrimeirosPassos } from '@/components/personal/PrimeirosPassos';
import { api, DashboardMetrics } from '@/lib/api';
import { brl, hhmm, lugarCurto, nota1, quando } from '@/lib/format';
import { preparoDoPerfil } from '@/lib/jornada';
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

  // até o primeiro treino, o painel mostra o que falta para receber alunos
  const preparo = !m || !p ? [] : preparoDoPerfil({
    telefone: !!user.telefoneVerificado, foto: !!user.avatar_url, fotos: p.galeria_urls.length, latitude: p.latitude, longitude: p.longitude,
    pix: !!m.carteira.recebimento, cref: p.cref_validado !== false,
  });
  const preparar = !p?.treinos_concluidos && preparo.some((i) => !i.feito && i.id !== 'cref');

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
        {preparar ? <PrimeirosPassos itens={preparo} telefone={user.telefone} pulsar={!p.sinal_verde_ativo} /> : p.cref_validado === false && (
          <CartaoDestaque style={{ marginBottom: 12, padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={st.kicker}>CREF em análise</Text>
                <Text style={st.cartaoT}>A nossa equipe está conferindo o registro {p.cref || 'informado'}</Text>
                <Text style={st.cartaoS}>Assim que ele for aprovado, o seu perfil aparece para os alunos.</Text>
              </View>
              <Objeto3D nome="selo" size={92} flutua style={{ marginLeft: 6, marginRight: -4 }} />
            </View>
          </CartaoDestaque>
        )}
        <SinalCartao p={p} abrir={abrir} pulsar={!preparar && p.cref_validado !== false && !p.sinal_verde_ativo && !p.treinos_concluidos} />

        <View ref={alvo('painel-saldo')} onLayout={guardarY('painel-saldo')} collapsable={false}>
        <CartaoDestaque onPress={() => router.push('/(personal)/(tabs)/carteira')} accessibilityLabel="Abrir carteira">
          <Objeto3D nome="moedas" size={104} style={st.moedas} />
          <Text style={st.kicker}>Disponível para saque</Text>
          <CountUp value={m.carteira.disponivel} format={brl} style={st.saldo} />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            {[
              { l: 'A receber', v: m.carteira.em_garantia + m.carteira.a_liberar },
              { l: 'Recebido no mês', v: m.carteira.recebido_mes },
            ].map((x) => (
              <View key={x.l} style={st.mini}>
                <Text style={st.miniL} numberOfLines={1}>{x.l}</Text>
                <Text style={st.miniV} numberOfLines={1} adjustsFontSizeToFit>{brl(x.v)}</Text>
              </View>
            ))}
          </View>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 12 }}>
            {m.carteira.proxima_liberacao ? `Próxima liberação ${quando(m.carteira.proxima_liberacao)} · ` : ''}{`${m.carteira.treinos_mes}\u00a0${m.carteira.treinos_mes === 1 ? 'treino' : 'treinos'}\u00a0no\u00a0mês`}
          </Text>
        </CartaoDestaque>
        </View>

        {m.contestacoesAbertas > 0 && (
          <View style={{ marginTop: 12 }}>
            <InlineAlert kind="warning">{m.contestacoesAbertas === 1 ? 'Um aluno contou um problema' : `${m.contestacoesAbertas} alunos contaram problemas`} depois do treino. {m.carteira.em_analise > 0 ? `${brl(m.carteira.em_analise)} ficam em análise` : 'O valor fica em análise'} até a nossa equipe responder.</InlineAlert>
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <Tile cor="branco" style={{ flex: 1 }}>
            <Objeto3D nome="estrela" size={52} style={{ marginLeft: -6, marginTop: -4 }} />
            <CountUp value={m.rating} format={(n) => (m.totalAvaliacoes ? nota1(n) : '–')} style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 30, letterSpacing: -1, marginTop: 4 }} />
            <StarRating value={m.rating} size={12} numero={false} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 6 }}>{m.totalAvaliacoes} {m.totalAvaliacoes === 1 ? 'avaliação' : 'avaliações'}</Text>
          </Tile>
          <Tile cor="branco" style={{ flex: 1.35 }}>
            <Text style={[st.kicker, { marginBottom: 10 }]}>Treinos por semana</Text>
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
        {m.hoje.length === 0 ? <Empty objeto="calendario" title="Dia livre por enquanto" text="Quando alguém marcar um treino para hoje, ele aparece aqui." /> : m.hoje.map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}

        {m.proximos.length > 0 && (<>
          <SectionTitle right={<Text onPress={() => router.push('/(personal)/(tabs)/agenda')} style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 13 }} accessibilityRole="link">Ver agenda</Text>}>Próximos</SectionTitle>
          {m.proximos.slice(0, 3).map((a, i) => <Reveal key={a.id} i={i}><AgendamentoCard a={a} onPress={() => router.push(`/(personal)/agendamento/${a.id}`)} /></Reveal>)}
        </>)}

      </>)}
    </Screen>
  );
}

/** Ligar e desligar o Sinal Verde: é assim que o personal entra no mapa dos alunos. */
function SinalCartao({ p, abrir, pulsar }: { p: PersonalResumo; abrir: () => void; pulsar: boolean }) {
  const on = p.sinal_verde_ativo;
  const Cartao = on ? CartaoEsmeralda : CartaoDestaque;
  const ate = p.sinal_verde_ate ? ` até ${hhmm(p.sinal_verde_ate)}` : '';
  return (
    <Cartao onPress={abrir} accessibilityLabel={on ? 'Sinal Verde ligado. Mudar ou desligar' : 'Ligar o Sinal Verde'} style={{ padding: 16, marginBottom: 12, borderRadius: radius.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            {on && <PulseDot size={6} color={colors.mint} />}
            <Text style={[st.kicker, on && { color: '#A9F5D0' }]}>{on ? `Sinal Verde ligado${ate}` : 'Sinal Verde'}</Text>
          </View>
          <Text style={st.cartaoT} numberOfLines={2}>{on ? `Os alunos veem você em ${p.sinal_verde_local ? lugarCurto(p.sinal_verde_local) : 'seu local'}` : 'Está com horário livre agora?'}</Text>
          <Text style={[st.cartaoS, on && { color: 'rgba(226,247,236,0.82)' }]}>
            {p.cref_validado === false ? 'Você aparece no mapa depois que o CREF for conferido.' : on ? 'Quem estiver perto pode marcar para já.' : 'Ligue e apareça no mapa dos alunos por 4 horas.'}
          </Text>
          <Pulso raio={18} ligado={pulsar} style={{ alignSelf: 'flex-start', marginTop: 12 }}>
            <PilulaVer rotulo={on ? 'Mudar ou desligar' : p.cref_validado === false ? 'Ver como funciona' : 'Ligar agora'} vivo={!on && p.cref_validado !== false} />
          </Pulso>
        </View>
        <Objeto3D nome="semaforo" size={108} style={{ marginLeft: 4, marginRight: -6 }} />
      </View>
    </Cartao>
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
  cartaoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16.5, lineHeight: 22, letterSpacing: -0.3, marginTop: 5 },
  cartaoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18.5, marginTop: 4 },
  moedas: { position: 'absolute', right: 6, top: 2 },
  saldo: { color: colors.textPrimary, ...tipo.numero, fontSize: 38, letterSpacing: -1.4, marginTop: 8 },
  mini: { flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.sm, ...poco },
  miniL: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11.5 },
  miniV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, letterSpacing: -0.4, marginTop: 3, fontVariant: ['tabular-nums'] },
});
