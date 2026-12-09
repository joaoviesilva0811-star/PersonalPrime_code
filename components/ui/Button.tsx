import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Tap } from '@/components/ui/Motion';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, colors, fonts, glass, gradients, radius } from '@/theme/colors';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
  small?: boolean;
  /** Cor de destaque (substitui o esmeralda da marca). */
  color?: string;
}

/** Luz suave sob o botão principal (só onde a sombra colorida existe: iOS e web). */
const brilhoPrimario: ViewStyle = Platform.OS === 'android' ? {} : { shadowColor: colors.primary, shadowOpacity: 0.28, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } };

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small, color }: Props) {
  const off = disabled || loading;
  const press = () => {
    if (off) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };
  const h = small ? 42 : 54;
  const r = small ? 14 : 18;
  const txtColor =
    variant === 'primary' ? colors.onPrimary
      : variant === 'danger' ? colors.error
        : variant === 'secondary' ? (color ?? colors.textPrimary)
          : colors.textSecondary;
  const iconColor = variant === 'secondary' && !color ? colors.primary : txtColor;
  const content = loading ? (
    <ActivityIndicator color={txtColor} />
  ) : (
    <View style={styles.row}>
      {icon && <Icon name={icon} size={small ? 16 : 18} color={iconColor} style={{ marginRight: 8 }} />}
      <Text style={[styles.txt, { color: txtColor, fontSize: small ? 13 : 15 }]}>{title}</Text>
    </View>
  );
  let corpo: React.ReactNode;
  if (variant === 'primary') {
    // Gradiente esmeralda → verde-água; com `color`, um gradiente curto da própria cor.
    const propria = !!color && color !== colors.primary;
    const g = propria ? ([color, alpha(color, 0.82)] as const) : gradients.primary;
    corpo = (
      <LinearGradient colors={g} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, styles.primary, { height: h, borderRadius: r }, !off && !propria && brilhoPrimario]}>
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={[StyleSheet.absoluteFill, { borderRadius: r - 1 }]} />
        {content}
      </LinearGradient>
    );
  } else {
    corpo = (
      <View
        style={[
          styles.base,
          { height: h, borderRadius: r },
          variant === 'secondary' && styles.vidro,
          variant === 'secondary' && color ? { borderColor: alpha(color, 0.45), borderTopColor: alpha(color, 0.6), backgroundColor: alpha(color, 0.08) } : null,
          variant === 'danger' && styles.danger,
        ]}
      >
        {content}
      </View>
    );
  }
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={press}
      scaleTo={0.97}
      style={[{ opacity: off ? 0.45 : 1 }, style]}
    >
      {corpo}
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderTopColor: 'rgba(255,255,255,0.4)' },
  vidro: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: glass.highlight, backgroundColor: 'rgba(255,255,255,0.05)' },
  danger: { borderWidth: 1, borderColor: alpha(colors.error, 0.45), backgroundColor: alpha(colors.error, 0.08) },
  row: { flexDirection: 'row', alignItems: 'center' },
  txt: { fontFamily: fonts.semi, letterSpacing: 0.1 },
});
