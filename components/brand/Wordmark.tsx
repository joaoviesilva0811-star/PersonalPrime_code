import React from 'react';
import { Text, View } from 'react-native';
import { colors, fonts } from '@/theme/colors';

/**
 * Assinatura tipográfica do Personal Prime: "PERSONAL" espaçado e leve sobre
 * "PRIME" pesado e inclinado, com o corte diagonal verde da logo.
 */
export function Wordmark({ size = 30, align = 'left' }: { size?: number; align?: 'left' | 'center' }) {
  return (
    <View style={{ alignItems: align === 'center' ? 'center' : 'flex-start' }} accessible accessibilityRole="header" accessibilityLabel="Personal Prime">
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.semi, fontSize: size * 0.34, letterSpacing: size * 0.26, marginLeft: align === 'center' ? size * 0.26 : 2 }}>PERSONAL</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: -size * 0.06 }}>
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: size, letterSpacing: -size * 0.02, transform: [{ skewX: '-8deg' }] }}>PRIME</Text>
        <View style={{ width: size * 0.16, height: size * 0.74, marginLeft: size * 0.14, borderRadius: 2, backgroundColor: colors.primary, transform: [{ skewX: '-24deg' }] }} />
      </View>
    </View>
  );
}
