import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '@/theme/colors';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Feather.glyphMap;
  style?: ViewStyle;
  small?: boolean;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small }: Props) {
  const off = disabled || loading;
  const press = () => {
    if (off) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };
  const h = small ? 42 : 54;
  const txtColor = variant === 'primary' ? '#06130B' : variant === 'danger' ? colors.error : variant === 'secondary' ? colors.primary : colors.textSecondary;
  const content = loading ? (
    <ActivityIndicator color={txtColor} />
  ) : (
    <View style={styles.row}>
      {icon && <Feather name={icon} size={small ? 16 : 18} color={txtColor} style={{ marginRight: 8 }} />}
      <Text style={[styles.txt, { color: txtColor, fontSize: small ? 13 : 15 }]}>{title}</Text>
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={press}
      style={({ pressed }) => [{ opacity: off ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={[colors.primary, colors.primaryDark]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.base, shadow, { height: h }]}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.base, { height: h }, variant === 'secondary' && styles.outline, variant === 'danger' && styles.danger]}>{content}</View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  outline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: 'rgba(57,255,136,0.06)' },
  danger: { borderWidth: 1.5, borderColor: colors.error, backgroundColor: 'rgba(255,68,68,0.08)' },
  row: { flexDirection: 'row', alignItems: 'center' },
  txt: { fontFamily: fonts.bold, letterSpacing: 0.3 },
});
