import React, { useCallback, useMemo, useRef, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Empty, InlineAlert } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { CardSkeleton, Pop, PulseDot, Reveal, Tap } from '@/components/ui/Motion';
import { CartaoEsmeralda, Sheen } from '@/components/ui/Glass';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { SugestaoCard } from '@/components/personal/SugestaoCard';
import { LinhaDoTempo, PASSOS_ALUNO } from '@/components/home/ComoFunciona';
import { api } from '@/lib/api';
import { escolhas } from '@/lib/jornada';
import { dataCurta } from '@/lib/format';
import { distanciaMetros } from '@/lib/rules';
import { MODALIDADES, modalidade } from '@/lib/modalidades';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { useJornada } from '@/store/jornadaStore';
import { colors, fonts, glass, radius, selecao, sobreSolido, tipo, vidro } from '@/theme/colors';
import type { PersonalResumo } from '@/types';

const VISIVEIS = 6;

function Passo({ n, children, onY }: { n: number; children: string; onY?: (y: number) => void }) {
  return (
    <View style={st.passo} onLayout={onY ? (e) => onY(e.nativeEvent.layout.y) : undefined}>
      <View style={st.passoN}><Text style={st.passoNT}>{n}</Text></View>
      <Text style={st.passoT}>{children}</Text>
    </View>
  );
}

function Quando({ on, onPress, objeto, titulo, sub, vivo }: { on: boolean; onPress: () => void; objeto: Objeto; titulo: string; sub: string; vivo?: boolean }) {
  return (
    <Tap onPress={onPress} scaleTo={0.97} style={[st.quando, on && st.escolhido]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${titulo}. ${sub}`}>
      <Sheen radius={radius.xl - 1} tint={on ? colors.primary : undefined} forca={on ? 1.1 : 0.8} />
      <Objeto3D nome={objeto} size={74} />
      <Text style={st.quandoT}>{titulo}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        {vivo && <PulseDot size={6} />}
        <Text style={[st.quandoS, vivo && { color: colors.mint }]}>{sub}</Text>
      </View>
      {on && <Marcado />}
    </Tap>
  );
}

const Marcado = () => <View style={st.marcado}><Icon name="check" size={12} color={colors.onPrimary} strokeWidth={3.2} /></View>;

/**
 * O caminho mais curto até um treino: o que treinar, quando e com quem. Cada escolha desce sozinha
 * para a próxima e a sugestão já vem com um horário livre da agenda do personal.
 */
export default function Treinar() {
  const { referencia, negada, pos, atualizar } = useLocalizacao();
  const etapa = useJornada((s) => s.etapa);
  const treinos = useJornada((s) => s.treinos);
  const [lista, setLista] = useState<PersonalResumo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');
  const [esp, setEsp] = useState<string | null>(null);
  const [agora, setAgora] = useState(false);
  const [mais, setMais] = useState(false);
  const [todos, setTodos] = useState(false);

  const rolagem = useRef<ScrollViewInstance>(null);
  const y = useRef({ quando: 0, quem: 0 });
  const descer = (para: 'quando' | 'quem') => setTimeout(() => rolagem.current?.scrollTo({ y: Math.max(0, y.current[para] - 10), animated: true }), 120);

  const carregar = useCallback(async () => {
    try { setErro(''); setLista(await api.listPersonals()); }
    catch (e: any) { setErro(e.message); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const perto = useMemo(
    () => lista.map((p) => ({ p, d: distanciaMetros(referencia, { latitude: p.latitude, longitude: p.longitude }) })),
    [lista, referencia],
  );
  // modalidades com personal disponível vêm antes; as outras continuam na lista
  const modalidades = useMemo(() => {
    const tem = new Set(lista.flatMap((p) => p.especialidades));
    return [...MODALIDADES].sort((a, b) => Number(tem.has(b.nome)) - Number(tem.has(a.nome)));
  }, [lista]);
  const daModalidade = useMemo(() => perto.filter(({ p }) => !esp || p.especialidades.includes(esp)), [perto, esp]);
  const noLocal = daModalidade.filter(({ p }) => p.sinal_verde_ativo);
  const abertos = daModalidade.filter(({ p }) => p.disponivel || p.sinal_verde_ativo);
  const candidatos = agora ? noLocal : abertos.length ? abertos : daModalidade;
  const sugestoes = useMemo(() => escolhas(candidatos, todos ? 30 : 3), [candidatos, todos]);

  const ultimo = useMemo(() => treinos.filter((a) => a.status === 'concluido').sort((a, b) => b.inicio.localeCompare(a.inicio))[0], [treinos]);
  const estreia = etapa !== 'feita';
  const m = esp ? modalidade(esp) : null;
  const vibra = () => { Haptics.selectionAsync().catch(() => {}); };
  const escolherModalidade = (nome: string | null) => { vibra(); setEsp(nome); setTodos(false); descer('quando'); };
  const escolherQuando = (v: boolean) => { vibra(); setAgora(v); setTodos(false); descer('quem'); };

  return (
    <Screen scrollRef={rolagem} refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await Promise.all([carregar(), atualizar()]); setRefreshing(false); }} />}>
      <View style={st.topo}>
        <View style={{ flex: 1 }}>
          <Text style={st.h}>{etapa === 'feita' || etapa === 'marcada' ? 'Bora marcar\no próximo treino' : 'Vamos marcar\na sua primeira aula'}</Text>
          <Text style={st.sub}>{etapa === 'feita' ? 'Escolha de novo ou experimente algo novo.' : etapa === 'marcada' ? 'A sua primeira aula já está em Treinos.' : 'Três escolhas rápidas e pronto.'}</Text>
        </View>
        <Pop key={m?.objeto ?? 'halter'} style={{ marginLeft: 6, marginRight: -4 }}><Objeto3D nome={m?.objeto ?? 'halter'} size={112} flutua luz={0.2} /></Pop>
      </View>

      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {ultimo && (
        <CartaoEsmeralda style={{ padding: 16, marginBottom: 8, borderRadius: radius.xl }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={ultimo.personal_avatar} nome={ultimo.personal_nome} size={52} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.deNovoK}>Treinar de novo com</Text>
              <Text style={st.deNovoT} numberOfLines={1}>{ultimo.personal_nome}</Text>
              <Text style={st.deNovoS} numberOfLines={1}>Último treino: {dataCurta(ultimo.inicio)}</Text>
            </View>
          </View>
          <Button title="Ver horários" icon="arrow-right" onPress={() => router.push(`/(aluno)/agendar/${ultimo.personal_id}`)} style={{ marginTop: 14 }} />
        </CartaoEsmeralda>
      )}

      <Passo n={1}>O que você quer treinar?</Passo>
      <View style={st.grade}>
        {(mais ? modalidades : modalidades.slice(0, VISIVEIS)).map((x) => {
          const on = esp === x.nome;
          return (
            <Tap key={x.nome} onPress={() => escolherModalidade(on ? null : x.nome)} scaleTo={0.94} style={[st.mod, on && st.escolhido]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.nome}>
              <Sheen radius={radius.lg - 1} tint={on ? colors.primary : undefined} forca={on ? 1.1 : 0.8} />
              <Objeto3D nome={x.objeto} size={66} />
              <Text style={[st.modT, on && { color: colors.textPrimary, fontFamily: fonts.semi }]} numberOfLines={1}>{x.curto}</Text>
              {on && <Marcado />}
            </Tap>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <Button title={mais ? 'Ver menos' : 'Ver todas'} icon="grid" small variant="secondary" onPress={() => setMais(!mais)} style={{ flex: 1 }} />
        <Button title="Ainda não sei" icon="spark" small variant="secondary" onPress={() => escolherModalidade(null)} style={{ flex: 1 }} />
      </View>

      <Passo n={2} onY={(v) => { y.current.quando = v; }}>Quando?</Passo>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Quando on={!agora} onPress={() => escolherQuando(false)} objeto="calendario" titulo="Marcar horário" sub="Escolha dia e hora" />
        <Quando on={agora} onPress={() => escolherQuando(true)} objeto="semaforo" titulo="Treinar já" vivo={noLocal.length > 0} sub={noLocal.length ? `${noLocal.length} no local agora` : 'Ninguém no local agora'} />
      </View>

      <Passo n={3} onY={(v) => { y.current.quem = v; }}>Com quem?</Passo>
      {loading ? <CardSkeleton n={2} /> : sugestoes.length === 0 ? (
        <View style={st.vazio}>
          {agora && daModalidade.length > 0 ? (
            <Empty objeto="semaforo" title="Ninguém com Sinal Verde agora" text={m ? `Nenhum personal de ${m.nome} está no local neste momento.` : 'Nenhum personal está no local neste momento.'}>
              <Button title="Marcar um horário" icon="calendar" onPress={() => escolherQuando(false)} />
            </Empty>
          ) : m && lista.length > 0 ? (
            <Empty objeto={m.objeto} title={`Ainda sem personal de ${m.nome}`} text="Veja quem já atende na sua região. Muitos trabalham com mais de uma modalidade.">
              <Button title="Ver todos os personais" icon="arrow-right" onPress={() => { vibra(); setEsp(null); }} />
            </Empty>
          ) : (
            <Empty objeto="apito" title="Os primeiros personais estão chegando" text="Todo profissional passa pela validação do CREF antes de aparecer aqui. Volte em breve." />
          )}
        </View>
      ) : (
        <>
          {sugestoes.map((e, i) => (
            <Reveal key={e.p.id} i={i}><SugestaoCard e={e} principal={i === 0} pulsar={i === 0 && etapa === 'nenhuma'} referencia={negada || !pos ? 'do centro' : 'de você'} /></Reveal>
          ))}
          {!todos && candidatos.length > sugestoes.length && <Button title={`Ver os ${candidatos.length} personais`} icon="users" variant="secondary" onPress={() => setTodos(true)} />}
        </>
      )}

      {estreia && (
        <View style={{ marginTop: 30 }}>
          <Text style={[st.passoT, { marginBottom: 14 }]}>Como funciona</Text>
          <LinhaDoTempo passos={PASSOS_ALUNO} />
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', marginTop: 2, marginBottom: 10 },
  h: { color: colors.textPrimary, ...tipo.h1, fontSize: 25, lineHeight: 31 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: 6 },
  passo: { flexDirection: 'row', alignItems: 'center', marginTop: 26, marginBottom: 14 },
  passoN: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint, marginRight: 10 },
  passoNT: { color: sobreSolido.forte, fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 },
  passoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, lineHeight: 24, letterSpacing: -0.45 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  mod: { ...vidro, borderRadius: radius.lg, width: '31%', flexGrow: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 12, paddingHorizontal: 4 },
  modT: { color: '#C9D3CE', fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, marginTop: 4 },
  escolhido: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  marcado: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  quando: { ...vidro, borderRadius: radius.xl, flex: 1, alignItems: 'center', paddingTop: 14, paddingBottom: 16, paddingHorizontal: 10 },
  quandoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, lineHeight: 21, letterSpacing: -0.3, marginTop: 8 },
  quandoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, textAlign: 'center' },
  vazio: { ...vidro, borderRadius: radius.xl, borderColor: glass.border },
  deNovoK: { color: '#A9F5D0', fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17 },
  deNovoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, lineHeight: 23, letterSpacing: -0.4 },
  deNovoS: { color: 'rgba(226,247,236,0.78)', fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18 },
});
