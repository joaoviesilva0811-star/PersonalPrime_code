import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from '@/lib/maps';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '@/theme/colors';
import { darkMapStyle } from '@/components/mapa/darkMapStyle';
import { Avatar, Badge, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { brl, km } from '@/lib/format';
import { distanciaMetros } from '@/lib/rules';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import type { PersonalResumo } from '@/types';

export default function Mapa() {
  const { referencia, pos, atualizar } = useLocalizacao();
  const [lista, setLista] = useState<PersonalResumo[]>([]);
  const [sel, setSel] = useState<PersonalResumo | null>(null);
  const ref = useRef<MapView>(null);

  useEffect(() => { api.listPersonals().then(setLista).catch(() => {}); }, []);
  const dist = useMemo(() => (sel ? distanciaMetros(referencia, sel) : 0), [sel, referencia]);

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
        onPress={() => setSel(null)}
      >
        {lista.map((p) => (
          <Marker key={p.id} coordinate={{ latitude: p.latitude, longitude: p.longitude }} onPress={() => setSel(p)} tracksViewChanges={false}>
            <View style={[styles.pin, sel?.id === p.id && styles.pinSel, !p.disponivel && { backgroundColor: colors.textMuted }]}>
              <Text style={styles.pinTxt}>{brl(p.preco_hora).replace('R$', '').trim()}</Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.top}>
        <View style={styles.titleBox}><Icon name="map-pin" size={16} color={colors.primary} /><Text style={styles.titleTxt}>{lista.length} personals na região</Text></View>
        <Pressable style={styles.locBtn} accessibilityLabel="Centralizar na minha posição" onPress={async () => { const p = pos ?? (await atualizar()); if (p) ref.current?.animateToRegion({ ...p, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 500); }}>
          <Icon name="crosshair" size={20} color={colors.primary} />
        </Pressable>
      </SafeAreaView>

      {sel && (
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={sel.avatar_url} nome={sel.nome} size={56} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 }}>{sel.nome}</Text>
              <StarRating value={sel.rating} count={sel.total_avaliacoes} size={12} />
              <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 3 }}>{sel.bairro} · {km(dist)}</Text>
            </View>
            <Text style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 17 }}>{brl(sel.preco_hora)}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginVertical: 10 }}>
            {sel.sinal_verde_ativo && <Badge label="Sinal Verde ativo" icon="radio" />}
            {sel.disponivel ? <Badge label="Disponível" color={colors.info} /> : <Badge label="Indisponível" color={colors.textSecondary} />}
          </View>
          <Button title="Ver perfil e agendar" onPress={() => router.push(`/(aluno)/personal/${sel.id}`)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  titleBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: colors.border },
  titleTxt: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 13, marginLeft: 8 },
  locBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  pin: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.background },
  pinSel: { backgroundColor: '#fff', transform: [{ scale: 1.15 }] },
  pinTxt: { color: '#04120A', fontFamily: fonts.bold, fontSize: 12 },
  card: { position: 'absolute', left: 16, right: 16, bottom: 20, backgroundColor: colors.surface, borderRadius: radius.xl, padding: 16, borderWidth: 1, borderColor: colors.border },
});
