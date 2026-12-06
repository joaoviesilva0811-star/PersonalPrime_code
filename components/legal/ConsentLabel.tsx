import React from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme/colors';

const open = (doc: string) => router.push({ pathname: '/legal/[doc]', params: { doc } });
const link = { color: colors.primary, fontFamily: fonts.semi, textDecorationLine: 'underline' as const };

export function ConsentLabel({ extra = '' }: { extra?: string }) {
  return (
    <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 }}>
      Li e aceito os <Text style={link} onPress={() => open('termos')}>Termos de Uso</Text> e a{' '}
      <Text style={link} onPress={() => open('privacidade')}>Política de Privacidade (LGPD)</Text>{extra}.
    </Text>
  );
}
