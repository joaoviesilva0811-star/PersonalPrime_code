import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, fonts, radius } from '@/theme/colors';

interface Props extends TextInputProps {
  label: string;
  icon?: keyof typeof Feather.glyphMap;
  error?: string | null;
}

export function Input({ label, icon, error, style, ...rest }: Props) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focus && styles.focus, !!error && styles.err]}>
        {icon && <Feather name={icon} size={18} color={focus ? colors.primary : colors.textSecondary} style={{ marginRight: 10 }} />}
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => { setFocus(true); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[styles.input, rest.multiline && { minHeight: 90, textAlignVertical: 'top', paddingTop: 12 }, style]}
          accessibilityLabel={label}
        />
      </View>
      {!!error && <Text style={styles.errTxt}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, marginBottom: 6, marginLeft: 4 },
  box: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: 14, minHeight: 52 },
  focus: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt },
  err: { borderColor: colors.error },
  input: { flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 12 },
  errTxt: { color: colors.error, fontFamily: fonts.regular, fontSize: 12, marginTop: 4, marginLeft: 4 },
});
