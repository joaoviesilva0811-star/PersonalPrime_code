import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from '@/lib/maps';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icon';
import { Avatar, Chip } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { TagCor } from '@/components/brand/Tile';
import { darkMapStyle } from '@/components/mapa/darkMapStyle';
import { Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, radius, sobreSolido } from '@/theme/colors';
import { api } from '@/lib/api';
import { brl, km } from '@/lib/format';
import { distanciaMetros } from '@/lib/rules';
import { modalidade } from '@/lib/modalidades';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { useBairro } from '@/hooks/useBairro';
import type { PersonalResumo } from '@/types';

type Filtro = 'todos' | 'verde' | 'disponiveis';

/** Tempo estimado de deslocamento: a pé até 1,2 km, de carro acima disso (média urbana). */
function eta(m: number) {
  if (m <= 1200) return `~${Math.max(1, Math.round(m / 80))} min a pé`;
  return `~${Math.max(3, Math.round(m / 366))} min de carro`;
}

function corPino(p: PersonalResumo) {
  if (p.sinal_verde_ativo) return accents.verde;
  if (p.disponivel) return accents.branco;
  return colors.textMuted;
}

export default function Mapa() {
  const { referencia, pos, negada, atualizar } = useLocalizacao();
  const bairro = useBairro(pos);
  const [lista, setLista] = useState<PersonalResumo[]>([]);
  const [sel, setSel] = useState<PersonalResumo | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const ref = useRef<MapView>(null);

  useEffect(() => { api.listPersonals().then(setLista).catch(() => {}); }, []);

  const visiveis = useMemo(() => lista
    .filter((p) => filtro === 'todos' || (filtro === 'verde' ? p.sinal_verde_ativo : p.disponivel || p.sinal_verde_ativo))
    .map((p) => ({ p, d: distanciaMetros(referencia, { latitude: p.latitude, longitude: p.longitude }) }))
    .sort((a, b) => a.d - b.d), [lista, filtro, referencia]);

  const focar = (p: PersonalResumo) => {
    setSel(p);
    ref.current?.animateToRegion({ latitude: p.latitude - 0.006, longitude: p.longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 450);
  };
  const centralizar = async () => {
    const p = pos ?? (await atualizar());
    const alvo = p ?? referencia;
    ref.current?.animateToRegion({ ...alvo, latitudeDelta: 0.04, longitudeDelta: 0.04 }, 500);
  };

  const dSel = sel ? distanciaMetros(referencia, { latitude: sel.latitude, longitude: sel.longitude }) : 0;
  const verdes = lista.filter((p) => p.sinal_verde_ativo).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MapView
        ref={ref}
        style={StyleSheet.absoluteFill}
        customMapStyle={darkMapStyle}
        initialRegion={{ ...referencia, latitudeDelta: 0.09, longitudeDelta: 0.09 }}
        showsUserLocation
        userInterfaceStyle="dark"
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
        onPress={() => setSel(null)}
      >
        {visiveis.map(({ p }) => {
          const on = sel?.id === p.id;
          const c = corPino(p);
          return (
            <Marker key={p.id} coordinate={{ latitude: p.latitude, longitude: p.longitude }} onPress={(e: any) => { e?.stopPropagation?.(); focar(p); }} tracksViewChanges={false} anchor={{ x: 0.5, y: 1 }}>
              <View style={{ alignItems: 'center' }}>
                <View style={[styles.pin, { backgroundColor: on ? colors.textPrimary : c }]}>
                  {p.sinal_verde_ativo && !on && <View style={styles.pinVivo} />}
                  <Text style={styles.pinTxt}>{brl(p.preco_hora).replace(',00', '')}</Text>
                </View>
                <View style={[styles.pinPonta, { borderTopColor: on ? colors.textPrimary : c }]} />
              </View>
            </Marker>
          );
        })}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.topo}>
        <View style={styles.barra} pointerEvents="box-none">
          <Pressable onPress={centralizar} style={styles.onde} accessibilityRole="button" accessibilityLabel="Centralizar no meu local">
            <Sheen radius={radius.lg - 1} />
            <View style={styles.ondePonto} />
            <View style={{ flex: 1 }}>
              <Text style={styles.ondeK}>Treinar perto de</Text>
              <Text style={styles.ondeT} numberOfLines={1}>{bairro ?? (negada ? 'São Paulo · centro' : 'Minha localização')}</Text>
            </View>
            <Icon name="crosshair" size={20} color={colors.mint} />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingTop: 10 }}>
          <Chip label={`Todos · ${lista.length}`} active={filtro === 'todos'} onPress={() => setFiltro('todos')} />
          <Chip label={`Sinal Verde · ${verdes}`} icon="radio" color={accents.verde} active={filtro === 'verde'} onPress={() => setFiltro('verde')} />
          <Chip label="Disponíveis" icon="calendar" color={accents.branco} active={filtro === 'disponiveis'} onPress={() => setFiltro('disponiveis')} />
        </ScrollView>
      </SafeAreaView>

      <View style={styles.sheet}>
        <Sheen radius={27} forca={0.8} />
        <View style={styles.alca} />
        {sel ? (
          <Animated.View key={sel.id} entering={FadeInDown.duration(260)} exiting={FadeOutDown.duration(160)}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={[styles.moldura, sel.sinal_verde_ativo && { borderColor: accents.verde }]}><Avatar uri={sel.avatar_url} nome={sel.nome} size={56} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.nome} numberOfLines={1}>{sel.nome}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Icon name="star" size={12} color={accents.branco} fill strokeWidth={1.6} />
                  <Text style={styles.nota}>{sel.total_avaliacoes ? `${sel.rating.toFixed(1)} (${sel.total_avaliacoes})` : 'Novo no app'}</Text>
                  <Text style={styles.meta} numberOfLines={1}>  ·  {sel.bairro}</Text>
                </View>
              </View>
              <Pressable onPress={() => setSel(null)} hitSlop={12} style={styles.fechar} accessibilityLabel="Fechar"><Icon name="x" size={18} color={colors.textSecondary} /></Pressable>
            </View>
            {sel.sinal_verde_ativo && (
              <View style={styles.vivo}><PulseDot size={7} /><Text style={styles.vivoT} numberOfLines={1}>Sinal Verde{sel.sinal_verde_local ? ` · agora em ${sel.sinal_verde_local}` : ' · pronto para treinar'}</Text></View>
            )}
            <View style={styles.tags}>
              {sel.especialidades.slice(0, 3).map((e) => { const m = modalidade(e); return <TagCor key={e} label={m.curto} cor={m.cor} icon={m.icon} />; })}
            </View>
            <View style={styles.metricas}>
              <View style={styles.metrica}><Icon name="navigation" size={16} color={accents.branco} /><Text style={styles.mV}>{km(dSel)}</Text><Text style={styles.mL}>distância</Text></View>
              <View style={styles.metrica}><Icon name="route" size={16} color={accents.branco} /><Text style={styles.mV}>{eta(dSel).replace('~', '')}</Text><Text style={styles.mL}>estimativa</Text></View>
              <View style={styles.metrica}><Icon name="wallet" size={16} color={accents.verde} /><Text style={styles.mV}>{brl(sel.preco_hora).replace(',00', '')}</Text><Text style={styles.mL}>por hora</Text></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Perfil" variant="secondary" icon="user" onPress={() => router.push(`/(aluno)/personal/${sel.id}`)} style={{ flex: 1 }} />
              <Button title={sel.disponivel || sel.sinal_verde_ativo ? 'Agendar treino' : 'Ver agenda'} icon="calendar" onPress={() => router.push(`/(aluno)/agendar/${sel.id}`)} style={{ flex: 1.6 }} />
            </View>
          </Animated.View>
        ) : (
          <View>
            <Text style={styles.sheetT}>{visiveis.length ? `${visiveis.length} ${visiveis.length === 1 ? 'personal' : 'personais'} no mapa` : 'Nenhum personal neste filtro'}</Text>
            <Text style={styles.sheetS}>{visiveis.length ? 'Toque num preço no mapa ou escolha abaixo.' : 'Troque o filtro ou volte mais tarde: novos profissionais entram toda semana.'}</Text>
            {visiveis.slice(0, 3).map(({ p, d }) => {
              const m = modalidade(p.especialidades[0] ?? '');
              return (
                <Tap key={p.id} onPress={() => focar(p)} scaleTo={0.98} style={styles.linha} accessibilityRole="button" accessibilityLabel={`${p.nome}, ${km(d)}`}>
                  <View style={[styles.linhaIcone, { backgroundColor: alpha(accents[m.cor], 0.1), borderColor: alpha(accents[m.cor], 0.24), borderTopColor: alpha(accents[m.cor], 0.42) }]}><Icon name={m.icon} size={20} color={accents[m.cor]} /></View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.linhaN} numberOfLines={1}>{p.nome}</Text>
                    <Text style={styles.linhaM} numberOfLines={1}>{p.sinal_verde_ativo ? 'Sinal Verde · ' : ''}{eta(d)} · {km(d)}</Text>
                  </View>
                  <Text style={styles.linhaP}>{brl(p.preco_hora).replace(',00', '')}</Text>
                </Tap>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topo: { position: 'absolute', top: 0, left: 0, right: 0 },
  barra: { paddingHorizontal: 16, paddingTop: 8 },
  onde: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(10,17,14,0.93)', borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  ondePonto: { width: 10, height: 10, borderRadius: 3, backgroundColor: accents.verde, marginRight: 12, transform: [{ rotate: '45deg' }] },
  ondeK: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11 },
  ondeT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, letterSpacing: -0.2 },
  pin: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 2, borderColor: sobreSolido.forte },
  pinVivo: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.onPrimary, marginRight: 5 },
  pinTxt: { color: colors.onPrimary, fontFamily: fonts.bold, fontSize: 12 },
  pinPonta: { width: 0, height: 0, borderLeftWidth: 6, borderRightWidth: 6, borderTopWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', marginTop: -1 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,17,14,0.96)', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderBottomWidth: 0, borderColor: glass.border, borderTopColor: glass.highlight, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18, shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 24, shadowOffset: { width: 0, height: -6 }, elevation: 16 },
  alca: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 14 },
  sheetT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, letterSpacing: -0.4 },
  sheetS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginTop: 4, marginBottom: 6 },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.border, marginTop: 4 },
  linhaIcone: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  linhaN: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 },
  linhaM: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  linhaP: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 16, letterSpacing: -0.4 },
  moldura: { padding: 2, borderRadius: 20, borderWidth: 1.5, borderColor: glass.border },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, letterSpacing: -0.4 },
  nota: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 12, marginLeft: 4 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, flexShrink: 1 },
  fechar: { width: 34, height: 34, borderRadius: 17, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, alignItems: 'center', justifyContent: 'center' },
  vivo: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: alpha(accents.verde, 0.07), borderWidth: 1, borderColor: alpha(accents.verde, 0.24), borderTopColor: alpha(accents.verde, 0.4) },
  vivoT: { color: colors.mint, fontFamily: fonts.semi, fontSize: 12, marginLeft: 8, flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  metricas: { flexDirection: 'row', marginVertical: 14, borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fill, paddingVertical: 12 },
  metrica: { flex: 1, alignItems: 'center' },
  mV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginTop: 6 },
  mL: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11, marginTop: 1 },
});
