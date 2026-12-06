import React from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { colors, fonts } from '@/theme/colors';

const open = (doc: string) => router.push({ pathname: '/legal/[doc]', params: { doc } });
const link = { color: colors.primary, fontFamily: fonts.semi, textDecorationLine: 'underline' as const };

export function ConsentLabel({ personal = false }: { personal?: boolean }) {
  return (
    <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 }}>
      Tenho 18 anos ou mais e aceito os <Text style={link} onPress={() => open('termos')}>Termos de Uso</Text>
      {personal ? <>, os <Text style={link} onPress={() => open('termos-personal')}>Termos do Personal</Text>, a <Text style={link} onPress={() => open('pagamentos')}>Política de Pagamentos</Text> (comissão de 15%)</> : null}
      , a <Text style={link} onPress={() => open('cancelamento')}>Política de Cancelamento</Text>, as <Text style={link} onPress={() => open('comunidade')}>Diretrizes da Comunidade</Text> e declaro ter lido a{' '}
      <Text style={link} onPress={() => open('privacidade')}>Política de Privacidade</Text>.
    </Text>
  );
}
