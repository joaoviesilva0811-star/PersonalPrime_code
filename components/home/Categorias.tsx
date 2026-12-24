import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { colors, fonts, glass, radius, selecao } from '@/theme/colors';
import { MODALIDADES } from '@/lib/modalidades';

/** Faixa de modalidades, cada uma com o seu objeto 3D; a selecionada fica em esmeralda tingido (toque para filtrar). */
export function Categorias({ ativa, onChange }: { ativa: string | null; onChange: (m: string | null) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {MODALIDADES.map((m) => {
        const on = ativa === m.nome;
        return (
          <Tap key={m.nome} onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(on ? null : m.nome); }} scaleTo={0.93} style={[styles.item, on ? styles.on : styles.off]} accessibilityRole="button" accessibilityLabel={m.nome} accessibilityState={{ selected: on }}>
            <Sheen radius={radius.lg - 1} tint={on ? colors.primary : undefined} forca={on ? 1.1 : 0.9} />
            <Objeto3D nome={m.objeto} size={60} />
            <Text style={[styles.rotulo, on && { color: selecao.texto, fontFamily: fonts.semi }]} numberOfLines={1}>{m.curto}</Text>
            {on && <View style={styles.marcado}><Icon name="check" size={10} color={colors.onPrimary} strokeWidth={3.4} /></View>}
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  item: { width: 92, alignItems: 'center', paddingTop: 9, paddingBottom: 10, paddingHorizontal: 4, borderRadius: radius.lg, borderWidth: 1 },
  on: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  off: { backgroundColor: glass.fill, borderColor: glass.border, borderTopColor: glass.highlight },
  rotulo: { color: '#C9D3CE', fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, marginTop: 3 },
  marcado: { position: 'absolute', top: 6, right: 6, width: 17, height: 17, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
