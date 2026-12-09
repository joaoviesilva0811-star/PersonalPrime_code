import React, { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { LogoAnimada } from '@/components/brand/LogoAnimada';
import { Logo } from '@/components/brand/Marca';
import { IlustraEscudo, IlustraMapa, IlustraPix } from '@/components/brand/Ilustracoes';
import { Button } from '@/components/ui/Button';
import { Float } from '@/components/ui/Motion';
import { accents, alpha, colors, fonts, type Accent } from '@/theme/colors';
import { CHECKIN_RAIO_M } from '@/lib/rules';
import { marcarIntroVista } from '@/lib/intro';

/** `lado` é o maior quadrado que cabe na área da arte sem cortar nada. */
interface Slide { id: string; cor: Accent; kicker: string; titulo: string; texto: string; arte: (lado: number, largura: number) => React.ReactNode }

const SLIDES: Slide[] = [
  {
    id: 'marca', cor: 'verde', kicker: 'BEM-VINDO', titulo: 'O personal certo, onde você estiver.',
    texto: 'Treinos presenciais com profissionais de CREF validado, agenda em tempo real e pagamento protegido.',
    arte: (lado) => <LogoAnimada largura={Math.round(lado * 0.86)} />,
  },
  {
    id: 'mapa', cor: 'verde', kicker: 'SINAL VERDE', titulo: 'Veja quem pode treinar agora.',
    texto: 'Personais avisam quando estão prontos num parque, academia ou condomínio perto de você. Escolha pelo mapa, pela nota ou pelo preço.',
    arte: (_lado, largura) => <IlustraMapa width={largura} />,
  },
  {
    id: 'pix', cor: 'branco', kicker: 'PAGAMENTO GUARDADO', titulo: 'Pagou, confirmou.',
    texto: 'Pague por Pix e o treino é confirmado na hora. O personal só recebe depois que o treino acontece. Cancelou com 2 horas ou mais de antecedência? Volta tudo, no mesmo Pix.',
    arte: (_lado, largura) => <IlustraPix width={largura} />,
  },
  {
    id: 'seguranca', cor: 'verde', kicker: 'SEGURANÇA EM CADA SESSÃO', titulo: 'Código no local, SOS e sessão compartilhada.',
    texto: `O treino começa com um código de 4 dígitos que você só vê no local (raio de ${CHECKIN_RAIO_M} m). Compartilhe a sessão com quem você confia e acione o SOS se precisar.`,
    arte: (_lado, largura) => <IlustraEscudo width={largura} />,
  },
];

function Ponto({ ativo, cor }: { ativo: boolean; cor: string }) {
  const a = useAnimatedStyle(() => ({ width: withSpring(ativo ? 26 : 8, { damping: 16 }), backgroundColor: ativo ? cor : colors.border }));
  return <Animated.View style={[styles.ponto, a]} />;
}

export default function BoasVindas() {
  const { width, height } = useWindowDimensions();
  // A arte encolhe em telas baixas para o texto e o botão nunca empurrarem nada para fora.
  const lado = Math.round(Math.min(width - 48, 320, height * 0.38));
  const largura = Math.min(width - 48, lado * 1.25); // ilustrações 5:4
  const [i, setI] = useState(0);
  const lista = useRef<FlatList<Slide>>(null);
  const ultimo = i === SLIDES.length - 1;
  const cor = accents[SLIDES[i].cor];

  const ir = (n: number) => { lista.current?.scrollToIndex({ index: n, animated: true }); setI(n); };
  const sair = async (destino: '/(auth)/cadastro' | '/(auth)/login') => { await marcarIntroVista(); router.replace(destino); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient pointerEvents="none" colors={[alpha(cor, 0.16), 'rgba(0,0,0,0)']} style={styles.topo} />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={styles.barra}>
          {i > 0 ? <Animated.View entering={FadeInDown.duration(260)}><Logo layout="horizontal" largura={128} /></Animated.View> : <View />}
          {!ultimo && (
            <Pressable onPress={() => ir(SLIDES.length - 1)} hitSlop={12} accessibilityRole="button">
              <Text style={styles.pular}>Pular</Text>
            </Pressable>
          )}
        </View>

        <FlatList
          ref={lista}
          data={SLIDES}
          keyExtractor={(s) => s.id}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_d, n) => ({ length: width, offset: width * n, index: n })}
          onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
          onScroll={(e) => { const n = Math.round(e.nativeEvent.contentOffset.x / width); if (n !== i && n >= 0 && n < SLIDES.length) setI(n); }}
          scrollEventThrottle={64}
          renderItem={({ item }) => (
            <View style={{ width, paddingHorizontal: 24, flex: 1, justifyContent: 'center' }}>
              <View style={[styles.arte, { height: lado + 12 }]}>
                {item.id === 'marca' ? null : <View style={[styles.brilho, { width: lado, height: lado, borderRadius: lado / 2, backgroundColor: alpha(accents[item.cor], 0.07) }]} />}
                <Float amp={item.id === 'marca' ? 0 : 5}>{item.arte(lado, largura)}</Float>
              </View>
              <Text style={[styles.kicker, { color: accents[item.cor] }]}>{item.kicker}</Text>
              <Text style={styles.titulo}>{item.titulo}</Text>
              <Text style={styles.texto}>{item.texto}</Text>
            </View>
          )}
        />

        <View style={styles.rodape}>
          <View style={styles.pontos}>
            {SLIDES.map((s, n) => <Ponto key={s.id} ativo={n === i} cor={accents[s.cor]} />)}
          </View>
          {ultimo ? (
            <Animated.View entering={FadeInDown.duration(320)}>
              <Button title="Criar minha conta" icon="arrow-right" onPress={() => sair('/(auth)/cadastro')} />
              <Pressable onPress={() => sair('/(auth)/login')} style={styles.entrar} accessibilityRole="button">
                <Text style={styles.entrarT}>Já tenho conta  <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>Entrar</Text></Text>
              </Pressable>
            </Animated.View>
          ) : (
            <Button title="Continuar" onPress={() => ir(i + 1)} />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  topo: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8, minHeight: 52 },
  pular: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 14 },
  arte: { alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  brilho: { position: 'absolute' },
  kicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2.4, marginBottom: 10 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.marca, fontSize: 27, lineHeight: 33, letterSpacing: -0.6 },
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, marginTop: 12, marginBottom: 8 },
  rodape: { paddingHorizontal: 24, paddingTop: 14, paddingBottom: 8 },
  pontos: { flexDirection: 'row', gap: 6, marginBottom: 18 },
  ponto: { height: 8, borderRadius: 4 },
  entrar: { alignSelf: 'center', paddingVertical: 14 },
  entrarT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 },
});
