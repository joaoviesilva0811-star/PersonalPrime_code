import React from 'react';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { Brilho } from '@/components/brand/LogoAnimada';
import { accents, alpha, colors, deep, fonts, glass, gradients, radius, sobreSolido, sombra, type Accent } from '@/theme/colors';

/** Gradientes dos ícones sólidos (momentos de sucesso): sempre com o símbolo escuro por cima. */
const SOLIDOS: Record<Accent, readonly [string, string, ...string[]]> = {
  verde: gradients.primary,
  agua: ['#62D7C6', '#3CC8B4'],
  branco: gradients.mint,
  prata: ['#E1E8E4', '#A9B7B0'],
  perigo: ['#FF6E72', '#E0474D'],
};

/** Cor do símbolo sobre o grafite: o esmeralda vira menta (mais leve), o resto fica como é. */
export function corDoSimbolo(cor: Accent) {
  if (cor === 'verde') return colors.mint;
  if (cor === 'agua') return '#8EDDD2';
  if (cor === 'prata') return colors.textSecondary;
  return accents[cor];
}

/** Ícone num quadrado grafite com o símbolo na cor do tom. `solid` só para momentos de sucesso. */
export function AccentIcon({ name, cor = 'verde', size = 44, solid = false }: { name: IconName; cor?: Accent; size?: number; solid?: boolean }) {
  const c = accents[cor];
  const r = Math.round(size * 0.3);
  if (solid) {
    return (
      <LinearGradient colors={SOLIDOS[cor]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderTopColor: 'rgba(255,255,255,0.5)' }}>
        <Icon name={name} size={Math.round(size * 0.5)} color={sobreSolido.forte} />
      </LinearGradient>
    );
  }
  const perigo = cor === 'perigo';
  return (
    <View style={{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center', backgroundColor: perigo ? alpha(c, 0.1) : glass.fillStrong, borderWidth: 1, borderColor: perigo ? alpha(c, 0.26) : glass.border, borderTopColor: perigo ? alpha(c, 0.4) : glass.highlight }}>
      <Sheen radius={r - 1} />
      <Icon name={name} size={Math.round(size * 0.48)} color={corDoSimbolo(cor)} />
    </View>
  );
}

/**
 * Bloco de destaque.
 * - Padrão: vidro grafite; o tom aparece só na borda de cima e num reflexo fraco.
 * - `solido` (destaque): grafite profundo com uma luz suave do tom no canto. Texto claro.
 */
export function Tile({ cor = 'verde', solido = false, children, style, onPress, accessibilityLabel }: { cor?: Accent; solido?: boolean; children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const c = accents[cor];
  const r = (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? radius.xl;
  const neutro = cor === 'branco' || cor === 'prata';
  const perigo = cor === 'perigo';
  const corpo = solido ? (
    <View style={[styles.tile, { backgroundColor: deep[cor][1], borderColor: 'rgba(255,255,255,0.09)', borderTopColor: neutro ? 'rgba(255,255,255,0.2)' : alpha(cor === 'verde' ? colors.mint : c, 0.34) }, Platform.OS !== 'android' && sombra.cartao, style]}>
      <LinearGradient pointerEvents="none" colors={deep[cor]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: r - 1 }]} />
      <View pointerEvents="none" style={styles.luz}><Brilho tamanho={300} cor={neutro ? colors.white : c} forca={neutro ? 0.07 : 0.2} /></View>
      <Sheen radius={r - 1} forca={0.9} />
      {children}
    </View>
  ) : (
    <View
      style={[
        styles.tile,
        perigo
          ? { backgroundColor: alpha(c, 0.05), borderColor: alpha(c, 0.2), borderTopColor: alpha(c, 0.34) }
          : { backgroundColor: glass.fill, borderColor: glass.border, borderTopColor: neutro ? glass.highlight : alpha(c, 0.28) },
        style,
      ]}
    >
      <Sheen radius={r - 1} tint={neutro ? undefined : c} forca={neutro ? 1 : 0.55} />
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.035)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.feixe} />
      {children}
    </View>
  );
  if (!onPress) return corpo;
  return <Tap onPress={onPress} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>{corpo}</Tap>;
}

/** Selo curto com ícone, para pilares da marca e metadados. */
export function Pilar({ icon, cor, label }: { icon: IconName; cor: Accent; label: string }) {
  const c = accents[cor];
  const t = corDoSimbolo(cor);
  return (
    <View style={[styles.pilar, { borderColor: alpha(c, 0.22), borderTopColor: alpha(c, 0.36), backgroundColor: alpha(c, 0.06) }]}>
      <Icon name={icon} size={14} color={t} />
      <Text style={[styles.pilarT, { color: t }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

/** Etiqueta de modalidade com cor própria. */
export function TagCor({ label, cor, icon }: { label: string; cor: Accent; icon?: IconName }) {
  const c = accents[cor];
  const t = corDoSimbolo(cor);
  return (
    <View style={[styles.tag, { backgroundColor: alpha(c, 0.08), borderColor: alpha(c, 0.18) }]}>
      {icon && <Icon name={icon} size={12} color={t} style={{ marginRight: 5 }} />}
      <Text style={[styles.tagT, { color: t }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { borderRadius: radius.xl, borderWidth: 1, padding: 16, overflow: 'hidden' },
  luz: { position: 'absolute', top: -150, right: -120 },
  feixe: { position: 'absolute', top: -20, right: -80, width: 240, height: 44, transform: [{ rotate: '-45deg' }] },
  pilar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1 },
  pilarT: { fontFamily: fonts.semi, fontSize: 12 },
  tag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.xs, borderWidth: 1, alignSelf: 'flex-start' },
  tagT: { fontFamily: fonts.semi, fontSize: 11.5 },
});
