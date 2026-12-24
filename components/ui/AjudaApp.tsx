import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { SectionTitle } from '@/components/ui/Common';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { useTour } from '@/store/tourStore';
import { colors, fonts, radius, vidro } from '@/theme/colors';
import type { Role } from '@/types';

/** Ajuda no Perfil do aluno e na Conta do personal: o tutorial de novo e o guia completo. */
export function AjudaApp({ role }: { role: Role }) {
  const itens: { objeto: Objeto; t: string; s: string; ir: () => void }[] = [
    { objeto: 'pino', t: 'Ver tutorial de novo', s: 'Em um minuto, cada função do app', ir: () => useTour.getState().iniciar(role) },
    { objeto: 'lupa', t: 'Guia do app', s: 'Passo a passo e dúvidas comuns', ir: () => router.push('/guia') },
  ];
  return (
    <>
      <SectionTitle>Como usar o app</SectionTitle>
      <View style={st.lista}>
        <Sheen radius={radius.lg - 1} />
        {itens.map((x, i) => (
          <Tap key={x.t} onPress={x.ir} scaleTo={0.99} style={[st.linha, i > 0 && st.divisa]} accessibilityRole="button" accessibilityLabel={x.t}>
            <Objeto3D nome={x.objeto} size={52} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={st.t}>{x.t}</Text>
              <Text style={st.s}>{x.s}</Text>
            </View>
            <Icon name="chevron-right" size={18} color={colors.textMuted} />
          </Tap>
        ))}
      </View>
    </>
  );
}

const st = StyleSheet.create({
  lista: { ...vidro, borderRadius: radius.lg, overflow: 'hidden' },
  linha: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingLeft: 10, paddingRight: 14 },
  divisa: { borderTopWidth: 1, borderTopColor: colors.border },
  t: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  s: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, marginTop: 1 },
});
