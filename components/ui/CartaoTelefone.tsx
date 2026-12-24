import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { CartaoEsmeralda } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { colors, fonts, tipo } from '@/theme/colors';
import type { Role } from '@/types';

/** Falta confirmar o telefone: explica por que importa e leva direto ao código. */
export function CartaoTelefone({ telefone, role }: { telefone?: string | null; role: Role }) {
  return (
    <CartaoEsmeralda style={{ marginTop: 18, marginBottom: 4 }}>
      <Objeto3D nome="balao" size={118} flutua style={{ position: 'absolute', right: -2, top: -30 }} />
      <View style={{ paddingRight: 112, minHeight: 78, justifyContent: 'center' }}>
        <Text style={st.t}>Confirme o seu telefone</Text>
        <Text style={st.s}>{role === 'aluno' ? 'É o que falta para você poder marcar treinos.' : 'Mostra aos alunos que o seu contato é de verdade.'}</Text>
      </View>
      <Button title="Receber o código" icon="arrow-right" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: telefone ?? '' } })} style={{ marginTop: 14 }} />
    </CartaoEsmeralda>
  );
}

const st = StyleSheet.create({
  t: { color: colors.textPrimary, ...tipo.h1, fontSize: 21, lineHeight: 26 },
  s: { color: 'rgba(226,247,236,0.84)', fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, marginTop: 4 },
});
