import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, ZoomIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brilho } from '@/components/brand/LogoAnimada';
import { Logo } from '@/components/brand/Marca';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { Button } from '@/components/ui/Button';
import { GlowBackdrop } from '@/components/ui/Screen';
import { colors, fonts, kicker, tipo } from '@/theme/colors';
import { CANCEL_TOTAL_H } from '@/lib/rules';
import { marcarIntroVista } from '@/lib/intro';

/**
 * Objeto da cena. Tamanho e posição em frações do lado da cena, a partir do centro; `p` é a
 * profundidade: quanto maior, mais ele corre na frente da página ao arrastar.
 */
interface Peca { nome: Objeto; t: number; x: number; y: number; p: number; gira?: number }
interface Slide { id: string; kicker: string; titulo: string; texto: string; cena: Peca[] }

const SLIDES: Slide[] = [
  {
    id: 'marca', kicker: 'Boas-vindas', titulo: 'O personal certo, onde você estiver',
    texto: 'Treinos presenciais com profissionais de CREF conferido, perto da sua casa ou do trabalho.',
    cena: [{ nome: 'halter', t: 0.42, x: -0.39, y: 0.25, p: 0.45, gira: -10 }, { nome: 'kettlebell', t: 0.36, x: 0.4, y: 0.2, p: 0.7, gira: 8 }, { nome: 'pino', t: 0.84, x: 0, y: -0.03, p: 0 }],
  },
  {
    id: 'mapa', kicker: 'Sinal Verde', titulo: 'Veja quem pode treinar agora',
    texto: 'O personal avisa quando já está no local e livre. Você escolhe pelo mapa, pela nota ou pelo preço.',
    cena: [{ nome: 'mapa', t: 0.88, x: -0.03, y: 0.05, p: 0 }, { nome: 'semaforo', t: 0.46, x: 0.38, y: -0.2, p: 0.6 }, { nome: 'tenis', t: 0.36, x: -0.38, y: -0.27, p: 0.4, gira: -8 }],
  },
  {
    id: 'pix', kicker: 'Pagamento guardado', titulo: 'O personal só recebe depois do treino',
    texto: `Pague por Pix e o horário é seu na hora. Desmarcou com ${CANCEL_TOTAL_H} horas ou mais? O valor volta inteiro.`,
    cena: [{ nome: 'calendario', t: 0.4, x: 0.39, y: -0.17, p: 0.45, gira: 6 }, { nome: 'escudo', t: 0.74, x: -0.02, y: -0.01, p: 0 }, { nome: 'moedas', t: 0.44, x: -0.36, y: 0.25, p: 0.7 }],
  },
  {
    id: 'seguranca', kicker: 'Segurança em cada treino', titulo: 'Código no local, SOS e localização ao vivo',
    texto: 'O treino só começa com 4 números que aparecem no seu app. E alguém da sua confiança pode acompanhar.',
    cena: [{ nome: 'coracao', t: 0.36, x: -0.39, y: 0.2, p: 0.45, gira: -8 }, { nome: 'cadeado', t: 0.72, x: 0, y: 0, p: 0 }, { nome: 'sino', t: 0.42, x: 0.39, y: -0.18, p: 0.7, gira: 8 }],
  },
];

function PecaDaCena({ q, ordem, lado, i, x, largura }: { q: Peca; ordem: number; lado: number; i: number; x: SharedValue<number>; largura: number }) {
  const t = q.t * lado;
  const a = useAnimatedStyle(() => {
    const d = x.value / largura - i; // 0 com a página parada; de -1 a 1 ao entrar e sair
    const longe = Math.min(1, Math.abs(d));
    return {
      opacity: interpolate(longe, [0, 0.9], [1, 0.1]),
      transform: [{ translateX: -d * largura * q.p }, { translateY: longe * 26 * q.p }, { scale: 1 - longe * 0.22 }, { rotate: `${(q.gira ?? 0) - d * 16 * q.p}deg` }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: lado / 2 + q.x * lado - t / 2, top: lado / 2 + q.y * lado - t / 2 }, a]}>
      <Animated.View entering={i === 0 ? ZoomIn.delay(120 + ordem * 130).springify().damping(13).stiffness(140) : undefined}>
        <Objeto3D nome={q.nome} size={t} flutua />
      </Animated.View>
    </Animated.View>
  );
}

function Ponto({ ativo }: { ativo: boolean }) {
  const a = useAnimatedStyle(() => ({ width: withSpring(ativo ? 28 : 8, { damping: 16 }), backgroundColor: ativo ? colors.mint : 'rgba(255,255,255,0.18)' }));
  return <Animated.View style={[styles.ponto, a]} />;
}

export default function BoasVindas() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // a cena encolhe em telas baixas para o texto e os botões nunca saírem da tela
  const lado = Math.round(Math.max(150, Math.min(width - 40, 340, height * 0.385, height - insets.top - insets.bottom - 410)));
  const [i, setI] = useState(0);
  const lista = useRef<ScrollViewInstance>(null);
  const x = useSharedValue(0);
  const rolou = useAnimatedScrollHandler((e) => { x.value = e.contentOffset.x; });
  const ultimo = i === SLIDES.length - 1;

  const ir = (n: number) => { Haptics.selectionAsync().catch(() => {}); lista.current?.scrollTo({ x: n * width, animated: true }); setI(n); };
  const sair = async (destino: '/(auth)/cadastro' | '/(auth)/login') => { await marcarIntroVista(); router.replace(destino); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <GlowBackdrop />
      <View pointerEvents="none" style={{ position: 'absolute', left: width / 2 - lado * 0.85, top: insets.top + 62 + lado * 0.5 - lado * 0.85 }}><Brilho tamanho={lado * 1.7} forca={0.28} /></View>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={styles.barra}>
          <Animated.View entering={FadeIn.duration(500)}><Logo layout="horizontal" largura={132} /></Animated.View>
          {!ultimo && (
            <Pressable onPress={() => ir(SLIDES.length - 1)} hitSlop={12} accessibilityRole="button">
              <Text style={styles.pular}>Pular</Text>
            </Pressable>
          )}
        </View>

        <Animated.ScrollView
          ref={lista as never}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onScroll={rolou}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
          style={{ flex: 1 }}
        >
          {SLIDES.map((s, n) => (
            <View key={s.id} style={{ width, paddingHorizontal: 24, justifyContent: 'center' }} accessibilityElementsHidden={n !== i} importantForAccessibility={n === i ? 'auto' : 'no-hide-descendants'}>
              <View style={{ width: lado, height: lado, alignSelf: 'center', marginBottom: 14 }}>
                {s.cena.map((q, k) => <PecaDaCena key={q.nome} q={q} ordem={k} lado={lado} i={n} x={x} largura={width} />)}
              </View>
              <Text style={styles.kicker}>{s.kicker}</Text>
              <Text style={styles.titulo} accessibilityRole="header">{s.titulo}</Text>
              <Text style={styles.texto}>{s.texto}</Text>
            </View>
          ))}
        </Animated.ScrollView>

        <View style={styles.rodape}>
          <View style={styles.pontos} accessibilityLabel={`Página ${i + 1} de ${SLIDES.length}`}>
            {SLIDES.map((s, n) => <Ponto key={s.id} ativo={n === i} />)}
          </View>
          {ultimo
            ? <Button key="criar" title="Criar minha conta" icon="arrow-right" pulsar onPress={() => sair('/(auth)/cadastro')} />
            : <Button key="seguir" title="Continuar" icon="arrow-right" onPress={() => ir(i + 1)} />}
          <Pressable onPress={() => sair('/(auth)/login')} hitSlop={6} style={styles.entrar} accessibilityRole="button">
            <Text style={styles.entrarT}>Já tenho conta  <Text style={{ color: colors.mint, fontFamily: fonts.semi }}>Entrar</Text></Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8, minHeight: 52 },
  pular: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 14, lineHeight: 20 },
  kicker: { ...kicker, fontSize: 12, color: colors.mint, marginBottom: 8 },
  titulo: { color: colors.textPrimary, ...tipo.h1, fontSize: 28, lineHeight: 34 },
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, marginTop: 10, marginBottom: 6 },
  rodape: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 4 },
  pontos: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  ponto: { height: 8, borderRadius: 4 },
  entrar: { alignSelf: 'center', paddingVertical: 14, marginTop: 2 },
  entrarT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
});
