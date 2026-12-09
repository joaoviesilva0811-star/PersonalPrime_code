import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Reveal } from '@/components/ui/Motion';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { Logo } from '@/components/brand/Marca';
import { accents, colors, fonts, type Accent } from '@/theme/colors';

function Perfil({ cor, icon, titulo, texto, itens, onPress }: { cor: Accent; icon: IconName; titulo: string; texto: string; itens: string[]; onPress: () => void }) {
  const c = accents[cor];
  return (
    <Tile cor={cor} onPress={onPress} accessibilityLabel={titulo} style={{ padding: 20, marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <AccentIcon name={icon} cor={cor} size={52} solid />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={styles.t}>{titulo}</Text>
          <Text style={styles.s}>{texto}</Text>
        </View>
        <Icon name="arrow-right" size={22} color={c} />
      </View>
      <View style={{ marginTop: 16, gap: 8 }}>
        {itens.map((x) => (
          <View key={x} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="check" size={15} color={c} />
            <Text style={styles.item}>{x}</Text>
          </View>
        ))}
      </View>
    </Tile>
  );
}

export default function Cadastro() {
  return (
    <Screen>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} hitSlop={12} style={{ marginBottom: 22 }} accessibilityLabel="Voltar">
        <Icon name="arrow-left" size={24} color={colors.textPrimary} />
      </Pressable>
      <Reveal i={0}><Logo layout="horizontal" largura={150} /></Reveal>
      <Reveal i={1}>
        <Text style={styles.h}>Como você vai usar o app?</Text>
        <Text style={styles.sub}>Cada perfil tem seu contrato e suas ferramentas. Você escolhe uma vez.</Text>
      </Reveal>
      <Reveal i={2}>
        <Perfil cor="verde" icon="runner" titulo="Quero treinar" texto="Sou aluno"
          itens={['Encontre personais perto de você', 'Pix guardado até o treino acontecer', 'Código no local, SOS e sessão compartilhada']}
          onPress={() => router.push('/(auth)/cadastro-aluno')} />
      </Reveal>
      <Reveal i={3}>
        <Perfil cor="branco" icon="trophy" titulo="Quero dar aulas" texto="Sou personal trainer"
          itens={['Perfil profissional com CREF validado', 'Agenda, Sinal Verde e turmas de até 4', '85% de cada treino, já pago antes de você sair']}
          onPress={() => router.push('/(auth)/cadastro-personal')} />
      </Reveal>
      <Pressable onPress={() => router.replace('/(auth)/login')} style={{ alignSelf: 'center', paddingVertical: 14 }} accessibilityRole="button">
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>Já tenho conta  <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>Entrar</Text></Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { color: colors.textPrimary, fontFamily: fonts.marca, fontSize: 26, lineHeight: 32, letterSpacing: -0.6, marginTop: 22 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 22 },
  t: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 19, letterSpacing: -0.3 },
  s: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13, marginTop: 2 },
  item: { color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 13, marginLeft: 10, flex: 1 },
});
