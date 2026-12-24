import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Reveal } from '@/components/ui/Motion';
import { CartaoDestaque, CartaoEsmeralda } from '@/components/ui/Glass';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { BotaoVoltar } from '@/components/ui/Common';
import { Logo } from '@/components/brand/Marca';
import { REPASSE_PERSONAL } from '@/lib/rules';
import { colors, fonts, gradients, tipo } from '@/theme/colors';

function Perfil({ forte, objeto, titulo, texto, itens, onPress }: { forte?: boolean; objeto: Objeto; titulo: string; texto: string; itens: string[]; onPress: () => void }) {
  const Cartao = forte ? CartaoEsmeralda : CartaoDestaque;
  const marca = forte ? '#A9F5D0' : colors.mint;
  return (
    <Cartao onPress={onPress} accessibilityLabel={titulo} style={{ padding: 20, marginBottom: 26, overflow: 'visible' }}>
      <Objeto3D nome={objeto} size={138} flutua style={{ position: 'absolute', right: -2, top: -34 }} />
      <View style={{ paddingRight: 122, minHeight: 82, justifyContent: 'center' }}>
        <Text style={[styles.s, { color: marca }]}>{texto}</Text>
        <Text style={styles.t}>{titulo}</Text>
      </View>
      <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 9 }}>
          {itens.map((x) => (
            <View key={x} style={{ flexDirection: 'row' }}>
              <Icon name="check" size={15} color={marca} strokeWidth={2.6} style={{ marginTop: 2 }} />
              <Text style={styles.item}>{x}</Text>
            </View>
          ))}
        </View>
        <LinearGradient colors={forte ? gradients.botao : ['#36413D', '#212926']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.disco}>
          <View><Icon name="arrow-right" size={21} color={forte ? colors.onPrimary : colors.mint} strokeWidth={2.5} /></View>
        </LinearGradient>
      </View>
    </Cartao>
  );
}

export default function Cadastro() {
  return (
    <Screen>
      <View style={styles.topo}>
        <BotaoVoltar onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} />
        <Logo layout="horizontal" largura={132} />
      </View>
      <Reveal i={0}>
        <Text style={styles.h} accessibilityRole="header">Como você vai usar o app?</Text>
        <Text style={styles.sub}>Cada perfil tem as suas ferramentas. Você escolhe uma vez.</Text>
      </Reveal>
      <Reveal i={1}>
        <Perfil forte objeto="kettlebell" titulo="Quero treinar" texto="Sou aluno"
          itens={['Personais perto de você, com nota e preço', 'Pix guardado até o treino acontecer', 'Código no local, SOS e localização ao vivo']}
          onPress={() => router.push('/(auth)/cadastro-aluno')} />
      </Reveal>
      <Reveal i={2}>
        <Perfil objeto="apito" titulo="Quero dar aulas" texto="Sou personal trainer"
          itens={['Perfil profissional com CREF conferido', 'Agenda, Sinal Verde e turmas de até 4', `${Math.round(REPASSE_PERSONAL * 100)}% de cada treino, pago pelo aluno antes`]}
          onPress={() => router.push('/(auth)/cadastro-personal')} />
      </Reveal>
      <Pressable onPress={() => router.replace('/(auth)/login')} style={{ alignSelf: 'center', paddingVertical: 12 }} accessibilityRole="button">
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 }}>Já tenho conta  <Text style={{ color: colors.mint, fontFamily: fonts.semi }}>Entrar</Text></Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h: { color: colors.textPrimary, ...tipo.h1, marginTop: 24 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21, marginTop: 6, marginBottom: 42 },
  t: { color: colors.textPrimary, ...tipo.h1, fontSize: 25, lineHeight: 30, marginTop: 2 },
  s: { fontFamily: fonts.semi, fontSize: 13, lineHeight: 18 },
  item: { color: '#DCE5E0', fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, marginLeft: 9, flex: 1 },
  disco: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', marginLeft: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderTopColor: 'rgba(255,255,255,0.5)' },
});
