import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { accents, alpha, deep, fonts, radius, type Accent } from '@/theme/colors';

/** Ícone em "squircle" tingido com a cor de destaque. */
export function AccentIcon({ name, cor = 'prime', size = 44, solid = false }: { name: IconName; cor?: Accent; size?: number; solid?: boolean }) {
  const c = accents[cor];
  return (
    <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.32), alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? c : alpha(c, 0.14), borderWidth: solid ? 0 : 1, borderColor: alpha(c, 0.32) }}>
      <Icon name={name} size={Math.round(size * 0.5)} color={solid ? '#0A0A0A' : c} />
    </View>
  );
}

/** Bloco com fundo escuro tingido da cor e feixe diagonal: base de métricas, banners e destaques. */
export function Tile({ cor = 'prime', children, style, onPress, accessibilityLabel }: { cor?: Accent; children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const [a, b] = deep[cor];
  const corpo = (
    <LinearGradient colors={[a, b]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.tile, { borderColor: alpha(accents[cor], 0.26) }, style]}>
      <LinearGradient pointerEvents="none" colors={[alpha(accents[cor], 0), alpha(accents[cor], 0.14), alpha(accents[cor], 0)]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.feixe} />
      {children}
    </LinearGradient>
  );
  if (!onPress) return corpo;
  return <Tap onPress={onPress} scaleTo={0.97} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>{corpo}</Tap>;
}

/** Selo curto com ícone, para pilares da marca e metadados. */
export function Pilar({ icon, cor, label }: { icon: IconName; cor: Accent; label: string }) {
  const c = accents[cor];
  return (
    <View style={[styles.pilar, { borderColor: alpha(c, 0.3), backgroundColor: alpha(c, 0.08) }]}>
      <Icon name={icon} size={14} color={c} />
      <Text style={[styles.pilarT, { color: c }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

/** Etiqueta de modalidade com cor própria. */
export function TagCor({ label, cor, icon }: { label: string; cor: Accent; icon?: IconName }) {
  const c = accents[cor];
  return (
    <View style={[styles.tag, { backgroundColor: alpha(c, 0.12) }]}>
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
  tag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start' },
  tagT: { fontFamily: fonts.semi, fontSize: 11 },
});

