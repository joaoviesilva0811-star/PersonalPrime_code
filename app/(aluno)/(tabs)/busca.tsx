import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { CardSkeleton, Reveal, Skeleton, Tap } from '@/components/ui/Motion';
import { Avatar, Chip, Empty, InlineAlert } from '@/components/ui/Common';
import { semContorno } from '@/components/ui/Input';
import { PersonalCard } from '@/components/personal/PersonalCard';
import { PersonalMini } from '@/components/personal/PersonalMini';
import { FILTROS_PADRAO, FilterSheet } from '@/components/personal/FilterSheet';
import { Categorias } from '@/components/home/Categorias';
import { Banners, type Banner } from '@/components/home/Banners';
import { Jornada } from '@/components/home/Jornada';
import { TreinoAtivo } from '@/components/home/TreinoAtivo';
import { accents, colors, fonts, glass, poco, radius, selecao, tipo, vidro } from '@/theme/colors';
import { corDoSimbolo } from '@/components/brand/Tile';
import { api } from '@/lib/api';
import { CANCEL_TOTAL_H, MAX_PARTICIPANTES, distanciaMetros } from '@/lib/rules';
import { alvo, guardarY, registrarRolagem } from '@/lib/alvos';
import { modalidade } from '@/lib/modalidades';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { useBairro } from '@/hooks/useBairro';
import { useAuth } from '@/store/authStore';
import { useFavoritos } from '@/store/favoritosStore';
import { Marca } from '@/components/brand/Marca';
import type { Filtros, PersonalResumo } from '@/types';

type Item = { p: PersonalResumo; d: number };

function Secao({ titulo, sub, cor, acao, children }: { titulo: string; sub?: string; cor?: string; acao?: { label: string; onPress: () => void }; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 28 }}>
      <View style={styles.secao}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {cor && <View style={[styles.marcador, { backgroundColor: cor }]} />}
            <Text style={styles.secaoT}>{titulo}</Text>
          </View>
          {!!sub && <Text style={styles.secaoS}>{sub}</Text>}
        </View>
        {acao && <Pressable onPress={acao.onPress} hitSlop={10} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}><Text style={styles.secaoA}>{acao.label}</Text></Pressable>}
      </View>
      {children}
    </View>
  );
}

function Trilho({ itens, destaque }: { itens: Item[]; destaque?: 'ao-vivo' | 'nota' }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
      {itens.map(({ p, d }) => <PersonalMini key={p.id} p={p} distM={d} destaque={destaque} onPress={() => router.push(`/(aluno)/personal/${p.id}`)} />)}
    </ScrollView>
  );
}

export default function Inicio() {
  const user = useAuth((s) => s.user)!;
  const { pos, referencia, negada, atualizar } = useLocalizacao();
  const bairro = useBairro(pos);
  const [lista, setLista] = useState<PersonalResumo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_PADRAO);
  const [sheet, setSheet] = useState(false);
  const estreito = useWindowDimensions().width < 380;

  const carregar = useCallback(async () => {
    try { setErro(''); setLista(await api.listPersonals()); }
    catch (e: any) { setErro(e.message); }
  }, []);
  useEffect(() => { carregar().finally(() => setLoading(false)); }, [carregar]);

  const comDist: Item[] = useMemo(
    () => lista.map((p) => ({ p, d: distanciaMetros(referencia, { latitude: p.latitude, longitude: p.longitude }) })).sort((a, b) => a.d - b.d),
    [lista, referencia],
  );

  const filtrosAtivos = (filtros.precoMax !== FILTROS_PADRAO.precoMax ? 1 : 0) + (filtros.distanciaMaxKm !== FILTROS_PADRAO.distanciaMaxKm ? 1 : 0) + (filtros.notaMin > 0 ? 1 : 0) + (filtros.apenasDisponiveis ? 1 : 0) + (filtros.ordem !== FILTROS_PADRAO.ordem ? 1 : 0);
  const buscando = !!filtros.busca.trim() || !!filtros.especialidade || filtrosAtivos > 0;

  const resultado = useMemo(() => {
    const q = filtros.busca.trim().toLowerCase();
    return comDist
      .filter(({ p, d }) =>
        (!q || p.nome.toLowerCase().includes(q) || p.bairro.toLowerCase().includes(q) || p.especialidades.some((e) => e.toLowerCase().includes(q))) &&
        (!filtros.especialidade || p.especialidades.includes(filtros.especialidade)) &&
        p.preco_hora <= filtros.precoMax && d / 1000 <= filtros.distanciaMaxKm && p.rating >= filtros.notaMin &&
        (!filtros.apenasDisponiveis || p.disponivel || p.sinal_verde_ativo))
      .sort((a, b) => filtros.ordem === 'preco' ? a.p.preco_hora - b.p.preco_hora : filtros.ordem === 'avaliacao' ? b.p.rating - a.p.rating : a.d - b.d);
  }, [comDist, filtros]);

  const aoVivo = useMemo(() => comDist.filter(({ p }) => p.sinal_verde_ativo).slice(0, 12), [comDist]);
  const topNota = useMemo(() => comDist.filter(({ p }) => p.total_avaliacoes > 0 && p.rating >= 4.5).sort((a, b) => b.p.rating - a.p.rating || b.p.total_avaliacoes - a.p.total_avaliacoes).slice(0, 12), [comDist]);
  const favIds = useFavoritos((f) => f.ids);
  const carregarFavoritos = useFavoritos((f) => f.carregar);
  useEffect(() => { carregarFavoritos(); }, [carregarFavoritos]);
  const favoritos = useMemo(() => favIds.map((id) => comDist.find((x) => x.p.id === id)).filter((x): x is Item => !!x), [favIds, comDist]);

  const banners: Banner[] = [
    { id: 'verde', forte: true, objeto: 'semaforo', titulo: 'Treine agora mesmo', texto: 'Personais com Sinal Verde perto de você.', cta: 'Abrir o mapa', onPress: () => router.push('/(aluno)/(tabs)/mapa') },
    { id: 'nota', objeto: 'trofeu', titulo: 'Os mais bem avaliados', texto: 'Nota 4,5 ou mais, dada por quem treinou.', cta: 'Ver ranking', onPress: () => setFiltros({ ...FILTROS_PADRAO, notaMin: 4.5, ordem: 'avaliacao' }) },
    { id: 'grupo', forte: true, objeto: 'turma', titulo: 'Treine com a turma', texto: `Até ${MAX_PARTICIPANTES} pessoas, com o valor dividido no app.`, cta: 'Escolher personal', onPress: () => setFiltros({ ...FILTROS_PADRAO, apenasDisponiveis: true }) },
    { id: 'reembolso', objeto: 'escudo', titulo: 'Imprevisto? Tudo bem', texto: `Desmarque até ${CANCEL_TOTAL_H} h antes e receba tudo de volta.`, cta: 'Ver regras', onPress: () => router.push({ pathname: '/legal/[doc]', params: { doc: 'cancelamento' } }) },
  ];

  const local = bairro ?? (negada ? 'São Paulo · centro' : pos ? 'Sua localização' : 'Localizando…');
  const tocarLocal = async () => { if (negada) { Linking.openSettings().catch(() => {}); return; } await atualizar(); };
  const espAtiva = filtros.especialidade ? modalidade(filtros.especialidade) : null;

  // o tutorial rola a tela até a parte que está explicando
  const rolagem = useRef<ScrollViewInstance>(null);
  useEffect(() => registrarRolagem('inicio', (y) => rolagem.current?.scrollTo({ y, animated: true })), []);

  return (
    <Screen scrollRef={rolagem} refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await Promise.all([carregar(), atualizar(), carregarFavoritos()]); setRefreshing(false); }} />}>
      <View style={styles.topo}>
        <Pressable onPress={tocarLocal} style={styles.local} accessibilityRole="button" accessibilityLabel={`Treinar em ${local}. Atualizar localização`}>
          <View style={styles.pino}><Marca altura={24} /></View>
          <View style={{ marginLeft: 10, flexShrink: 1 }}>
            <Text style={styles.localK}>Treinar em</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.localT} numberOfLines={1}>{local}</Text>
              <Icon name="chevron-down" size={14} color={colors.textSecondary} style={{ marginLeft: 4 }} />
            </View>
          </View>
        </Pressable>
        <Pressable onPress={() => router.push('/(aluno)/(tabs)/perfil')} accessibilityLabel="Abrir perfil" hitSlop={8}>
          <Avatar uri={user.avatar_url} nome={user.nome} size={42} />
        </Pressable>
      </View>

      <Text style={styles.ola}>Olá, {user.nome.split(' ')[0]}</Text>
      <Text style={styles.h}>O que vamos treinar hoje?</Text>
      <TreinoAtivo />
      {!buscando && <Jornada />}

      <View ref={alvo('inicio-busca')} onLayout={guardarY('inicio-busca')} style={styles.buscaLinha}>
        <View style={styles.busca}>
          <Icon name="search" size={18} color={colors.textSecondary} />
          <TextInput value={filtros.busca} onChangeText={(t) => setFiltros({ ...filtros, busca: t })} placeholder={estreito ? 'Nome ou modalidade' : 'Nome, modalidade ou bairro'} placeholderTextColor={colors.textMuted} style={[styles.buscaInput, semContorno]} accessibilityLabel="Buscar personal" returnKeyType="search" />
          {!!filtros.busca && <Pressable onPress={() => setFiltros({ ...filtros, busca: '' })} hitSlop={10} accessibilityLabel="Limpar busca"><Icon name="x" size={16} color={colors.textSecondary} /></Pressable>}
        </View>
        <Tap onPress={() => setSheet(true)} scaleTo={0.92} style={[styles.filtro, filtrosAtivos > 0 && styles.filtroOn]} accessibilityRole="button" accessibilityLabel={filtrosAtivos > 0 ? `Abrir filtros, ${filtrosAtivos} ativos` : 'Abrir filtros'}>
          <Icon name="sliders" size={20} color={filtrosAtivos ? selecao.texto : colors.textPrimary} />
          {filtrosAtivos > 0 && <View style={styles.badge}><Text style={styles.badgeT}>{filtrosAtivos}</Text></View>}
        </Tap>
      </View>

      <View ref={alvo('inicio-modalidades')} onLayout={guardarY('inicio-modalidades')} collapsable={false}>
        <Categorias ativa={filtros.especialidade} onChange={(m) => setFiltros({ ...filtros, especialidade: m })} />
      </View>

      {!!erro && <View style={{ marginTop: 16 }}><InlineAlert>{erro}</InlineAlert></View>}

      {buscando ? (
        <View style={{ marginTop: 22 }}>
          <View style={styles.resHead}>
            <Text style={styles.secaoT}>{loading ? 'Buscando…' : `${resultado.length} ${resultado.length === 1 ? 'personal' : 'personais'}`}{espAtiva ? <Text style={{ color: corDoSimbolo(espAtiva.cor) }}>{`  ·  ${espAtiva.curto}`}</Text> : null}</Text>
            <Chip label="Limpar" icon="x" onPress={() => setFiltros(FILTROS_PADRAO)} />
          </View>
          {loading ? <CardSkeleton n={3} /> : resultado.length === 0 ? (
            <Empty objeto="lupa" title="Ninguém com esse perfil por aqui" text="Amplie a distância, ajuste o preço ou escolha outra modalidade." />
          ) : resultado.map(({ p, d }, i) => <Reveal key={p.id} i={i}><PersonalCard p={p} distM={d} onPress={() => router.push(`/(aluno)/personal/${p.id}`)} /></Reveal>)}
        </View>
      ) : (
        <>
          <View style={{ marginTop: 24 }}><Banners itens={banners} /></View>

          {loading ? (
            <View style={{ marginTop: 28 }}>
              <Skeleton width={180} height={18} style={{ marginBottom: 14 }} />
              <View style={{ flexDirection: 'row', gap: 12 }}><Skeleton width={172} height={200} /><Skeleton width={172} height={200} /></View>
            </View>
          ) : lista.length === 0 && !erro ? (
            <View style={styles.vazio}>
              <Empty objeto="apito" title="Os primeiros personais estão chegando" text="Todo profissional passa pela validação do CREF antes de aparecer aqui. Puxe para atualizar ou volte em breve." />
            </View>
          ) : (
            <>
              {aoVivo.length > 0 && (
                <Secao titulo="Sinal Verde agora" sub="Prontos para treinar perto de você" cor={accents.verde} acao={{ label: 'Mapa', onPress: () => router.push('/(aluno)/(tabs)/mapa') }}>
                  <Trilho itens={aoVivo} destaque="ao-vivo" />
                </Secao>
              )}
              {favoritos.length > 0 && (
                <Secao titulo="Seus favoritos" sub="Quem você salvou para treinar de novo" cor={accents.branco}>
                  <Trilho itens={favoritos} />
                </Secao>
              )}
              {topNota.length > 0 && (
                <Secao titulo="Mais bem avaliados" sub="Nota de quem já treinou" cor={accents.branco} acao={{ label: 'Ver todos', onPress: () => setFiltros({ ...FILTROS_PADRAO, notaMin: 4.5, ordem: 'avaliacao' }) }}>
                  <Trilho itens={topNota} destaque="nota" />
                </Secao>
              )}
              <Secao titulo="Perto de você" sub={negada ? 'Distâncias a partir do centro de São Paulo' : 'Do mais próximo ao mais distante'} cor={accents.branco}>
                <View style={{ marginTop: 2 }}>
                  {comDist.slice(0, 30).map(({ p, d }, i) => <Reveal key={p.id} i={i}><PersonalCard p={p} distM={d} onPress={() => router.push(`/(aluno)/personal/${p.id}`)} /></Reveal>)}
                </View>
              </Secao>
            </>
          )}
        </>
      )}

      <FilterSheet visible={sheet} onClose={() => setSheet(false)} filtros={filtros} onChange={setFiltros} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  local: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
  pino: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  localK: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, letterSpacing: 0.1 },
  localT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, flexShrink: 1, letterSpacing: -0.2 },
  ola: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 },
  h: { color: colors.textPrimary, ...tipo.h1, fontSize: 27, lineHeight: 33, marginTop: 2, marginBottom: 18 },
  buscaLinha: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  busca: { flex: 1, flexDirection: 'row', alignItems: 'center', ...poco, borderRadius: radius.md, paddingHorizontal: 15 },
  buscaInput: { flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 15, marginLeft: 10 },
  filtro: { width: 54, borderRadius: radius.md, ...vidro, alignItems: 'center', justifyContent: 'center' },
  filtroOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  badge: { position: 'absolute', top: 5, right: 5, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: colors.background },
  badgeT: { color: colors.onPrimary, fontFamily: fonts.bold, fontSize: 10.5, fontVariant: ['tabular-nums'] },
  secao: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 14 },
  marcador: { width: 4, height: 16, borderRadius: 2, marginRight: 9, transform: [{ skewX: '-14deg' }] },
  secaoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, letterSpacing: -0.45 },
  secaoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 3 },
  secaoA: { color: colors.mint, fontFamily: fonts.semi, fontSize: 13 },
  resHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  vazio: { marginTop: 28, borderRadius: radius.xl, ...vidro, paddingVertical: 8 },
});
