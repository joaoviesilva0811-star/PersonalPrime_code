import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Card, Title } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { colors, fonts } from '@/theme/colors';

function Opcao({ icon, titulo, texto, onPress }: { icon: keyof typeof Feather.glyphMap; titulo: string; texto: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
      <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(62,207,110,0.12)', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
        <Feather name={icon} size={24} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 }}>{titulo}</Text>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginTop: 2 }}>{texto}</Text>
      </View>
      <Feather name="chevron-right" size={20} color={colors.textSecondary} />
    </Card>
  );
}

export default function Cadastro() {
  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: 16 }}><Feather name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
      <Title sub="Escolha como você quer usar o Personal Prime.">Bem-vindo(a)! 💚</Title>
      <Opcao icon="user" titulo="Sou aluno" texto="Quero encontrar um personal e treinar com segurança." onPress={() => router.push('/(auth)/cadastro-aluno')} />
      <Opcao icon="award" titulo="Sou personal trainer" texto="Quero receber alunos, gerenciar agenda e ganhos." onPress={() => router.push('/(auth)/cadastro-personal')} />
      <View style={{ marginTop: 10 }}><Button title="Já tenho conta" variant="ghost" onPress={() => router.replace('/(auth)/login')} /></View>
    </Screen>
  );
}
