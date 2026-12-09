import React, { useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, TextInputProps, TextStyle, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, colors, fonts, glass, radius } from '@/theme/colors';

/** Tira o anel de foco do navegador; o campo já marca o foco com a borda esmeralda. */
export const semContorno: TextStyle = Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : {};

interface Props extends TextInputProps {
  label: string;
  icon?: IconName;
  error?: string | null;
}

export function Input({ label, icon, error, style, ...rest }: Props) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focus && styles.focus, !!error && styles.err]}>
        {icon && <Icon name={icon} size={18} color={focus ? colors.primary : colors.textSecondary} style={{ marginRight: 10 }} />}
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[styles.input, semContorno, rest.multiline && { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 }, style]}
          accessibilityLabel={label}
        />
      </View>
      {!!error && <Text style={styles.errTxt}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, marginBottom: 7, marginLeft: 4, letterSpacing: 0.2 },
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.035)', borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14, minHeight: 54 },
  focus: { borderColor: alpha(colors.primary, 0.7), borderTopColor: alpha(colors.primary, 0.85), backgroundColor: alpha(colors.primary, 0.06) },
  err: { borderColor: colors.error },
  input: { flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 12 },
  errTxt: { color: colors.error, fontFamily: fonts.regular, fontSize: 12, marginTop: 4, marginLeft: 4 },
});
