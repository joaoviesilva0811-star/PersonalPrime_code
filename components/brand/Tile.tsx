import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { accents, alpha, fonts, glass, gradients, radius, sobreSolido, type Accent } from '@/theme/colors';

/** Gradientes dos blocos sólidos: discretos, sempre com texto escuro por cima. */
const SOLIDOS: Record<Accent, readonly [string, string, ...string[]]> = {
  verde: gradients.primary,
  agua: ['#62D7C6', '#3CC8B4'],
  branco: gradients.mint,
  prata: ['#E1E8E4', '#A9B7B0'],
  perigo: ['#FF6E72', '#E0474D'],
};

/** Ícone em "squircle" de vidro tingido com a cor de destaque. */
export function AccentIcon({ name, cor = 'verde', size = 44, solid = false }: { name: IconName; cor?: Accent; size?: number; solid?: boolean }) {
  const c = accents[cor];
  const r = Math.round(size * 0.32);
  if (solid) {
    return (
      <LinearGradient colors={SOLIDOS[cor]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', borderTopColor: 'rgba(255,255,255,0.55)' }}>
        <Icon name={name} size={Math.round(size * 0.5)} color={sobreSolido.forte} />
      </LinearGradient>
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(c, 0.1), borderWidth: 1, borderColor: alpha(c, 0.26), borderTopColor: alpha(c, 0.45) }}>
      <Sheen radius={r - 1} tint={c} />
      <Icon name={name} size={Math.round(size * 0.5)} color={c} />
    </View>
  );
}

/**
 * Bloco de destaque. Escuro (padrão): vidro tingido pela cor do tom, com o feixe diagonal da logo
 * como reflexo. Sólido: gradiente discreto da cor, com texto sempre escuro (use `sobreSolido`).
 */
export function Tile({ cor = 'verde', solido = false, children, style, onPress, accessibilityLabel }: { cor?: Accent; solido?: boolean; children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const c = accents[cor];
  const r = (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? radius.xl;
  const neutro = cor === 'branco' || cor === 'prata';
  const corpo = solido ? (
    <LinearGradient
      colors={SOLIDOS[cor]}
      locations={cor === 'branco' ? gradients.mintLocations : undefined}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.tile, { borderColor: 'rgba(255,255,255,0.22)', borderTopColor: 'rgba(255,255,255,0.6)' }, style]}
    >
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.55, y: 0.7 }} style={[StyleSheet.absoluteFill, { borderRadius: r - 1 }]} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.feixe} />
      {children}
    </LinearGradient>
  ) : (
    <View
      style={[
        styles.tile,
        neutro
          ? { backgroundColor: glass.fill, borderColor: glass.border, borderTopColor: glass.highlight }
          : { backgroundColor: alpha(c, 0.045), borderColor: alpha(c, 0.2), borderTopColor: alpha(c, 0.36) },
        style,
      ]}
    >
      <Sheen radius={r - 1} tint={neutro ? undefined : c} forca={neutro ? 1 : 0.9} />
      <LinearGradient pointerEvents="none" colors={[alpha(neutro ? '#FFFFFF' : c, 0), alpha(neutro ? '#FFFFFF' : c, neutro ? 0.05 : 0.08), alpha(neutro ? '#FFFFFF' : c, 0)]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.feixe} />
      {children}
    </View>
  );
  if (!onPress) return corpo;
  return <Tap onPress={onPress} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>{corpo}</Tap>;
}

/** Selo curto com ícone, para pilares da marca e metadados. */
export function Pilar({ icon, cor, label }: { icon: IconName; cor: Accent; label: string }) {
  const c = accents[cor];
  return (
    <View style={[styles.pilar, { borderColor: alpha(c, 0.24), borderTopColor: alpha(c, 0.4), backgroundColor: alpha(c, 0.07) }]}>
      <Icon name={icon} size={14} color={c} />
      <Text style={[styles.pilarT, { color: c }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

/** Etiqueta de modalidade com cor própria. */
export function TagCor({ label, cor, icon }: { label: string; cor: Accent; icon?: IconName }) {
  const c = accents[cor];
  return (
    <View style={[styles.tag, { backgroundColor: alpha(c, 0.1), borderColor: alpha(c, 0.18) }]}>
      {icon && <Icon name={icon} size={12} color={c} style={{ marginRight: 5 }} />}
      <Text style={[styles.tagT, { color: c }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.xl, borderWidth: 1, padding: 16, overflow: 'hidden' },
  feixe: { position: 'absolute', top: -20, right: -80, width: 240, height: 44, transform: [{ rotate: '-45deg' }] },
  pilar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1 },
  pilarT: { fontFamily: fonts.semi, fontSize: 12 },
  tag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, alignSelf: 'flex-start' },
  tagT: { fontFamily: fonts.semi, fontSize: 11 },
});
