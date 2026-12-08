import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Tap } from '@/components/ui/Motion';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, colors, fonts, radius } from '@/theme/colors';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
  small?: boolean;
  /** Cor de destaque (substitui o verde da marca). */
  color?: string;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small, color }: Props) {
  const off = disabled || loading;
  const press = () => {
    if (off) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };
  const h = small ? 42 : 54;
  const txtColor = variant === 'primary' ? '#071009' : variant === 'danger' ? colors.error : variant === 'secondary' ? (color ?? colors.primary) : colors.textSecondary;
  const content = loading ? (
    <ActivityIndicator color={txtColor} />
  ) : (
    <View style={styles.row}>
      {icon && <Icon name={icon} size={small ? 16 : 18} color={txtColor} style={{ marginRight: 8 }} />}
      <Text style={[styles.txt, { color: txtColor, fontSize: small ? 13 : 15 }]}>{title}</Text>
    </View>
  );
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={press}
      scaleTo={0.97}
      style={[{ opacity: off ? 0.45 : 1 }, style]}
    >
      {variant === 'primary' ? (
        <View style={[styles.base, styles.primary, { height: h }, color ? { backgroundColor: color } : null]}>{content}</View>
      ) : (
        <View style={[styles.base, { height: h }, variant === 'secondary' && styles.outline, variant === 'secondary' && color ? { borderColor: alpha(color, 0.5), backgroundColor: alpha(color, 0.08) } : null, variant === 'danger' && styles.danger]}>{content}</View>
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primary: { backgroundColor: colors.primary, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  outline: { borderWidth: 1, borderColor: 'rgba(58,180,108,0.45)', backgroundColor: 'rgba(58,180,108,0.06)' },
  danger: { borderWidth: 1, borderColor: colors.error, backgroundColor: 'rgba(255,68,68,0.08)' },
  row: { flexDirection: 'row', alignItems: 'center' },
  txt: { fontFamily: fonts.bold, letterSpacing: 0.3 },
});
