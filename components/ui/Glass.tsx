import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Tap } from '@/components/ui/Motion';
import { alpha, colors, glass, radius as raios } from '@/theme/colors';

/**
 * Brilho diagonal do vidro: luz fraca no canto de cima, sumindo até o meio.
 * Vai como primeiro filho de uma superfície (fica por baixo do conteúdo).
 */
export function Sheen({ radius = raios.lg - 1, tint, forca = 1 }: { radius?: number; tint?: string; forca?: number }) {
  const cores = tint
    ? ([alpha(tint, 0.15 * forca), alpha(tint, 0.03 * forca), alpha(tint, 0)] as const)
    : (['rgba(255,255,255,' + (0.075 * forca).toFixed(3) + ')', 'rgba(255,255,255,0.012)', 'rgba(255,255,255,0)'] as const);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={cores}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
    />
  );
}

interface GlassProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Cor que tinge o vidro (borda e brilho). Sem ela, o vidro é neutro. */
  tint?: string;
  /** Vidro opaco, para o que fica por cima do conteúdo. */
  solid?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  scaleTo?: number;
}

/**
 * Superfície de vidro: fundo translúcido, borda fina com a luz batendo no alto e um brilho
 * diagonal suave. É a base de cartões, blocos e barras do app.
 */
export function Glass({ children, style, tint, solid, onPress, accessibilityLabel, scaleTo = 0.98 }: GlassProps) {
  const r = (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? raios.lg;
  const base: ViewStyle = {
    borderRadius: raios.lg,
    backgroundColor: solid ? colors.surfaceSolid : glass.fill,
    borderWidth: 1,
    borderColor: tint ? alpha(tint, 0.24) : glass.border,
    borderTopColor: tint ? alpha(tint, 0.38) : glass.highlight,
  };
  const corpo = (
    <>
      <Sheen radius={Math.max(0, r - 1)} tint={tint} />
      {children}
    </>
  );
  if (!onPress) return <View style={[base, style]}>{corpo}</View>;
  return (
    <Tap onPress={onPress} scaleTo={scaleTo} style={[base, style]} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {corpo}
    </Tap>
  );
}

/** Ícone dentro de um quadrado de vidro (ações, linhas de detalhe, cabeçalhos de bloco). */
export function GlassIcon({ children, size = 40, tint, style }: { children: React.ReactNode; size?: number; tint?: string; style?: StyleProp<ViewStyle> }) {
  const r = Math.round(size * 0.32);
  return (
    <View
      style={[
        {
          width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center',
          backgroundColor: tint ? alpha(tint, 0.12) : glass.fillStrong,
          borderWidth: 1, borderColor: tint ? alpha(tint, 0.28) : glass.border,
          borderTopColor: tint ? alpha(tint, 0.42) : glass.highlight,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
