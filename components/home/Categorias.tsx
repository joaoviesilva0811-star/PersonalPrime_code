import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { accents, colors, fonts, glass, gradients, sobreSolido } from '@/theme/colors';
import { MODALIDADES } from '@/lib/modalidades';

/** Faixa de modalidades com ícone próprio em vidro; a selecionada ganha o gradiente da marca (toque para filtrar). */
export function Categorias({ ativa, onChange }: { ativa: string | null; onChange: (m: string | null) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {MODALIDADES.map((m) => {
        const on = ativa === m.nome;
        const c = accents[m.cor];
        return (
          <Tap key={m.nome} onPress={() => onChange(on ? null : m.nome)} scaleTo={0.92} style={styles.item} accessibilityRole="button" accessibilityLabel={m.nome} accessibilityState={{ selected: on }}>
            {on ? (
              <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.quad, styles.quadOn]}>
                <Icon name={m.icon} size={28} color={sobreSolido.forte} />
              </LinearGradient>
            ) : (
              <View style={[styles.quad, styles.quadOff]}>
                <Sheen radius={21} tint={c} forca={0.75} />
                <Icon name={m.icon} size={27} color={c} strokeWidth={1.8} />
              </View>
            )}
            <Text style={[styles.rotulo, on && { color: colors.textPrimary, fontFamily: fonts.semi }]} numberOfLines={1}>{m.curto}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  item: { width: 70, alignItems: 'center' },
  quad: { width: 66, height: 66, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  quadOn: { borderColor: 'rgba(255,255,255,0.22)', borderTopColor: 'rgba(255,255,255,0.5)' },
  quadOff: { backgroundColor: glass.fill, borderColor: glass.border, borderTopColor: glass.highlight },
  rotulo: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11, marginTop: 7 },
});
