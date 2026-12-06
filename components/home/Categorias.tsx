import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { accents, alpha, colors, deep, fonts } from '@/theme/colors';
import { MODALIDADES } from '@/lib/modalidades';

/** Faixa de modalidades com cor e ícone próprios (toque para filtrar). */
export function Categorias({ ativa, onChange }: { ativa: string | null; onChange: (m: string | null) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {MODALIDADES.map((m) => {
        const on = ativa === m.nome;
        const c = accents[m.cor];
        return (
          <Tap key={m.nome} onPress={() => onChange(on ? null : m.nome)} scaleTo={0.92} style={styles.item} accessibilityRole="button" accessibilityLabel={m.nome} accessibilityState={{ selected: on }}>
            <LinearGradient colors={deep[m.cor]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.quad, { borderColor: on ? c : alpha(c, 0.22) }, on && { borderWidth: 2 }]}>
              <View style={[styles.brilho, { backgroundColor: alpha(c, 0.18) }]} />
              <Icon name={m.icon} size={28} color={c} />
            </LinearGradient>
            <Text style={[styles.rotulo, on && { color: c, fontFamily: fonts.bold }]} numberOfLines={1}>{m.curto}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  item: { width: 70, alignItems: 'center' },
  quad: { width: 66, height: 66, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  brilho: { position: 'absolute', width: 40, height: 40, borderRadius: 20, top: -12, right: -12 },
  rotulo: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11, marginTop: 7 },
});
