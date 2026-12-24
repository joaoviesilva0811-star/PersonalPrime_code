import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, colors, fonts, radius } from '@/theme/colors';

/** Tira o anel de foco do navegador; o campo já marca o foco com a borda esmeralda. */
export const semContorno: TextStyle = Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : {};

interface Props extends TextInputProps {
  label: string;
  icon?: IconName;
  error?: string | null;
}

/**
 * Campo em "poço" grafite (rebaixado em relação ao cartão). Foco: borda esmeralda e ícone menta.
 * Erro: borda vermelha e a mensagem logo abaixo, com ícone.
 */
export function Input({ label, icon, error, style, ...rest }: Props) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={[styles.label, focus && { color: colors.textPrimary }]}>{label}</Text>
      <View style={[styles.box, rest.multiline && { alignItems: 'flex-start' }, focus && styles.focus, !!error && styles.err]}>
        {icon && <Icon name={icon} size={18} color={error ? colors.error : focus ? colors.mint : colors.textMuted} style={{ marginRight: 10, marginTop: rest.multiline ? 17 : 0 }} />}
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[styles.input, semContorno, rest.multiline && { minHeight: 116, lineHeight: 21, textAlignVertical: 'top', paddingTop: 15 }, style]}
          accessibilityLabel={label}
        />
      </View>
      {!!error && (
        <Animated.View entering={FadeIn.duration(180)} style={styles.errLinha}>
          <Icon name="alert-circle" size={13} color={colors.error} />
          <Text style={styles.errTxt}>{error}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12.5, marginBottom: 8, marginLeft: 2, letterSpacing: 0.1 },
  box: {
    flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderRadius: radius.md,
    backgroundColor: 'rgba(0,0,0,0.26)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  focus: { borderColor: alpha(colors.primary, 0.6), borderBottomColor: alpha(colors.primary, 0.75), backgroundColor: 'rgba(0,0,0,0.34)' },
  err: { borderColor: alpha(colors.error, 0.75), borderBottomColor: colors.error },
  input: { flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 14 },
  errLinha: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginLeft: 2 },
  errTxt: { color: colors.error, fontFamily: fonts.medium, fontSize: 12, flexShrink: 1 },
});
