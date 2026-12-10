import React from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Tap } from '@/components/ui/Motion';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, colors, fonts, gradients, radius, sobreSolido, sombra } from '@/theme/colors';

/**
 * Hierarquia dos botões:
 * - primary: a ação principal da tela (gradiente esmeralda). Um por tela.
 * - secondary: alternativa à principal (vidro grafite, texto claro).
 * - ghost: ação terciária, só texto (voltar, manter, desbloquear).
 * - danger: entrada para algo destrutivo ou urgente (vidro tingido de vermelho).
 * - destructive: a confirmação final de algo destrutivo (vermelho sólido).
 */
interface Props {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'destructive';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
  small?: boolean;
  /** Cor própria: no primário vira um bloco sólido dessa cor; no secundário, tinge o vidro. */
  color?: string;
}

const VERMELHO_SOLIDO = '#D93A40';

/** Hex claro o bastante para pedir texto escuro por cima. */
function claro(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small, color }: Props) {
  const off = disabled || loading;
  // o vermelho como cor própria do primário é uma confirmação destrutiva
  const v = variant === 'primary' && color === colors.error ? 'destructive' : variant;
  const propria = v === 'primary' && !!color && color !== colors.primary && color !== colors.mint;
  const press = () => {
    if (off) return;
    Haptics.impactAsync(v === 'destructive' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };
  const h = small ? 42 : 54;
  const r = small ? radius.sm : radius.md;
  const txtColor =
    v === 'primary' ? (propria ? (claro(color!) ? sobreSolido.forte : colors.white) : colors.onPrimary)
      : v === 'destructive' ? colors.white
        : v === 'danger' ? '#FF7D81'
          : v === 'secondary' ? (color && color !== colors.white ? color : colors.textPrimary)
            : colors.textSecondary;
  const content = loading ? (
    <ActivityIndicator color={txtColor} />
  ) : (
    <View style={styles.row}>
      {icon && <Icon name={icon} size={small ? 16 : 18} color={txtColor} style={{ marginRight: 8 }} />}
      <Text style={[styles.txt, { color: txtColor, fontSize: small ? 13 : 15 }]} numberOfLines={1}>{title}</Text>
    </View>
  );
  // principal desligado: grafite com texto apagado, em vez de um verde desbotado
  const desligado = !!disabled && !loading && (v === 'primary' || v === 'destructive');
  let corpo: React.ReactNode;
  if (desligado) {
    corpo = (
      <View style={[styles.base, styles.desligado, { height: h, borderRadius: r }]}>
        <View style={styles.row}>
          {icon && <Icon name={icon} size={small ? 16 : 18} color={colors.textMuted} style={{ marginRight: 8 }} />}
          <Text style={[styles.txt, { color: colors.textMuted, fontSize: small ? 13 : 15 }]} numberOfLines={1}>{title}</Text>
        </View>
      </View>
    );
  } else if (v === 'primary' && !propria) {
    corpo = (
      <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, styles.primary, { height: h, borderRadius: r }, !off && Platform.OS !== 'android' && sombra.acao]}>
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.6 }} style={[StyleSheet.absoluteFill, { borderRadius: r - 1 }]} />
        {content}
      </LinearGradient>
    );
  } else {
    corpo = (
      <View
        style={[
          styles.base,
          { height: h, borderRadius: r },
          v === 'primary' && { backgroundColor: color, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', borderTopColor: 'rgba(255,255,255,0.4)' },
          v === 'secondary' && styles.secundario,
          v === 'secondary' && color && color !== colors.white ? { borderColor: alpha(color, 0.38), borderTopColor: alpha(color, 0.55), backgroundColor: alpha(color, 0.08) } : null,
          v === 'danger' && styles.perigo,
          v === 'destructive' && styles.destrutivo,
          v === 'ghost' && small && { paddingHorizontal: 12 },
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
      style={[{ opacity: disabled && !loading && !desligado ? 0.42 : 1 }, style]}
    >
      {corpo}
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderTopColor: 'rgba(255,255,255,0.36)' },
  secundario: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.06)' },
  perigo: { borderWidth: 1, borderColor: alpha(colors.error, 0.42), borderTopColor: alpha(colors.error, 0.58), backgroundColor: alpha(colors.error, 0.09) },
  desligado: { backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  destrutivo: { backgroundColor: VERMELHO_SOLIDO, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: 'rgba(255,255,255,0.3)' },
  row: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
  txt: { fontFamily: fonts.semi, letterSpacing: 0.1, flexShrink: 1 },
});
