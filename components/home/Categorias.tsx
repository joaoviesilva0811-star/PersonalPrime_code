import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { accents, colors, fonts, glass, radius, selecao } from '@/theme/colors';
import { corDoSimbolo } from '@/components/brand/Tile';
import { MODALIDADES } from '@/lib/modalidades';

/** Faixa de modalidades com ícone próprio em vidro; a selecionada fica em esmeralda tingido (toque para filtrar). */
export function Categorias({ ativa, onChange }: { ativa: string | null; onChange: (m: string | null) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {MODALIDADES.map((m) => {
        const on = ativa === m.nome;
        const c = accents[m.cor];
        return (
          <Tap key={m.nome} onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(on ? null : m.nome); }} scaleTo={0.92} style={styles.item} accessibilityRole="button" accessibilityLabel={m.nome} accessibilityState={{ selected: on }}>
            <View style={[styles.quad, on ? styles.quadOn : styles.quadOff]}>
              <Sheen radius={radius.lg - 1} tint={on ? undefined : c} forca={on ? 0.6 : 0.5} />
              <Icon name={m.icon} size={27} color={on ? selecao.texto : corDoSimbolo(m.cor)} strokeWidth={on ? 2 : 1.8} />
            </View>
            <Text style={[styles.rotulo, on && { color: selecao.texto, fontFamily: fonts.semi }]} numberOfLines={1}>{m.curto}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  item: { width: 70, alignItems: 'center' },
  quad: { width: 66, height: 66, borderRadius: radius.lg, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  quadOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, borderWidth: 1.5 },
  quadOff: { backgroundColor: glass.fill, borderColor: glass.border, borderTopColor: glass.highlight },
  rotulo: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11.5, marginTop: 7 },
});
