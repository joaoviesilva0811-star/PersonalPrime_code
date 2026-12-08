import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CardSkeleton, Reveal } from '@/components/ui/Motion';
import { Avatar, Empty, InlineAlert } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Tile } from '@/components/brand/Tile';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { TreinoStepper, textoDaEtapa } from '@/components/agendamento/TreinoStepper';
import { api } from '@/lib/api';
import { brl, quando } from '@/lib/format';
import { accents, alpha, colors, fonts, radius, type Accent } from '@/theme/colors';
import type { Agendamento } from '@/types';

const ATIVOS = ['pendente_pagamento', 'confirmado', 'em_andamento'];

function Destaque({ a }: { a: Agendamento }) {
  const cfg: Record<string, { cor: Accent; kicker: string; cta: string; icon: 'shield' | 'qr' | 'navigation'; ir: () => void }> = {
    em_andamento: { cor: 'verde', kicker: 'ACONTECENDO AGORA', cta: 'Abrir central do treino', icon: 'shield', ir: () => router.push(`/treino/${a.id}`) },
    pendente_pagamento: { cor: 'branco', kicker: 'FALTA PAGAR', cta: 'Pagar com Pix', icon: 'qr', ir: () => router.push(`/(aluno)/pagamento/${a.id}`) },
    confirmado: { cor: 'branco', kicker: 'PRÓXIMO TREINO', cta: 'Detalhes e check-in', icon: 'navigation', ir: () => router.push(`/(aluno)/agendamento/${a.id}`) },
  };
  const c = cfg[a.status];
  const cor = accents[c.cor];
  return (
    <Tile cor={c.cor} onPress={() => router.push(`/(aluno)/agendamento/${a.id}`)} accessibilityLabel={`${c.kicker}: treino com ${a.personal_nome}`} style={{ padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[styles.kicker, { color: cor }]}>{c.kicker}</Text>
        <Text style={[styles.quando, { color: cor }]}>{quando(a.inicio)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
        <Avatar uri={a.personal_avatar} nome={a.personal_nome} size={52} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.nome} numberOfLines={1}>{a.personal_nome}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
            <Icon name="map-pin" size={12} color={colors.textSecondary} />
            <Text style={styles.meta} numberOfLines={1}>{a.local_nome}</Text>
          </View>
        </View>
        <Text style={styles.valor}>{brl(a.valor)}</Text>
      </View>
      <View style={styles.passos}><TreinoStepper a={a} /></View>
      <Text style={styles.etapa}>{textoDaEtapa(a, true)}</Text>
      <Button title={c.cta} icon={c.icon} color={cor} onPress={c.ir} style={{ marginTop: 14 }} />
    </Tile>
  );
}

export default function MeusTreinos() {
  const [aba, setAba] = useState<'proximos' | 'historico'>('proximos');
  const [lista, setLista] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    try { setErro(''); setLista(await api.listMeusAgendamentos()); }
    catch (e: any) { setErro(e.message); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const prox = useMemo(() => lista.filter((a) => ATIVOS.includes(a.status)), [lista]);
  const hist = useMemo(() => lista.filter((a) => !ATIVOS.includes(a.status)).reverse(), [lista]);
  const destaque = useMemo(
    () => prox.find((a) => a.status === 'em_andamento') ?? prox.find((a) => a.status === 'pendente_pagamento') ?? prox[0],
    [prox],
  );
  const resto = aba === 'proximos' ? prox.filter((a) => a.id !== destaque?.id) : hist;
  const avaliar = hist.filter((a) => a.status === 'concluido' && !a.avaliado).length;

  const Aba = ({ id, label, n, cor }: { id: 'proximos' | 'historico'; label: string; n: number; cor: string }) => {
    const on = aba === id;
    return (
      <Pressable onPress={() => setAba(id)} style={[styles.aba, on && { borderBottomColor: cor }]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
        <Text style={[styles.abaT, on && { color: colors.textPrimary }]}>{label}</Text>
        {n > 0 && <View style={[styles.abaN, { backgroundColor: on ? cor : colors.surfaceAlt }]}><Text style={[styles.abaNT, on && { color: '#071009' }]}>{n}</Text></View>}
      </Pressable>
    );
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <Text style={styles.h}>Treinos</Text>
      <Text style={styles.sub}>Acompanhe cada sessão do pagamento ao fim do treino.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {loading ? <CardSkeleton n={2} /> : (
        <>
          {destaque && <Reveal i={0} style={{ marginBottom: 22 }}><Destaque a={destaque} /></Reveal>}

          <View style={styles.abas}>
            <Aba id="proximos" label="Próximos" n={prox.length} cor={accents.branco} />
            <Aba id="historico" label="Histórico" n={avaliar} cor={accents.branco} />
          </View>

          {resto.length === 0 ? (
            aba === 'proximos' ? (
              destaque ? <Text style={styles.nada}>Nenhum outro treino marcado.</Text> : (
                <View>
                  <Empty icon="stopwatch" title="Nenhum treino marcado" text="Escolha um personal, reserve o horário e pague por Pix. O treino aparece aqui na hora." />
                  <Button title="Encontrar personal" icon="search" onPress={() => router.push('/(aluno)/(tabs)/busca')} />
                </View>
              )
            ) : <Empty icon="trophy" title="Seu histórico começa no primeiro treino" text="Treinos concluídos e cancelados ficam guardados aqui." />
          ) : resto.map((a, i) => (
            <Reveal key={a.id} i={i + 1}>
              <AgendamentoCard a={a} onPress={() => router.push(a.status === 'pendente_pagamento' ? `/(aluno)/pagamento/${a.id}` : `/(aluno)/agendamento/${a.id}`)}>
                {aba === 'historico' && (
                  <View style={styles.acoes}>
                    {a.status === 'concluido' && !a.avaliado && <Button title="Avaliar" icon="star" small color={accents.branco} onPress={() => router.push(`/(aluno)/avaliar/${a.id}`)} style={{ flex: 1 }} />}
                    <Button title="Treinar de novo" icon="repeat" small variant="secondary" onPress={() => router.push(`/(aluno)/personal/${a.personal_id}`)} style={{ flex: 1 }} />
                  </View>
                )}
              </AgendamentoCard>
            </Reveal>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { color: colors.textPrimary, fontFamily: fonts.marca, fontSize: 27, letterSpacing: -0.6 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, marginTop: 4, marginBottom: 20 },
  kicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1.6 },
  quando: { fontFamily: fonts.semi, fontSize: 12 },
  nome: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.3 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 4, flex: 1 },
  valor: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 },
  passos: { marginTop: 18, padding: 12, borderRadius: radius.md, backgroundColor: alpha('#000000', 0.35) },
  etapa: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 13, marginTop: 12 },
  abas: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 16 },
  aba: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, marginRight: 24, borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -1 },
  abaT: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 15 },
  abaN: { marginLeft: 8, minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  abaNT: { color: colors.textSecondary, fontFamily: fonts.bold, fontSize: 11 },
  nada: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginVertical: 18 },
  acoes: { flexDirection: 'row', gap: 10, marginTop: 12 },
});
