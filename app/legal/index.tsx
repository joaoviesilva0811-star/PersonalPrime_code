import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icon } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Motion';
import { colors, fonts } from '@/theme/colors';
import { DOCS, VERSAO_DOCS } from '@/lib/legal';

export default function CentralLegal() {
  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} accessibilityLabel="Voltar" style={{ marginBottom: 20 }}>
        <Icon name="arrow-left" size={24} />
      </Pressable>
      <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 28, letterSpacing: -0.5 }}>Termos e privacidade</Text>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 24 }}>
        Tudo o que rege o uso do Personal Prime e o tratamento dos seus dados. Revisão de {VERSAO_DOCS.split('-').reverse().join('/')}.
      </Text>
      {DOCS.map((d, i) => (
        <Reveal key={d.id} i={i}>
          <Pressable
            onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: d.id } })}
            accessibilityRole="link"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 })}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16 }}>{d.titulo}</Text>
              <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 4 }}>{d.resumo}</Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Pressable>
        </Reveal>
      ))}
    </Screen>
  );
}
