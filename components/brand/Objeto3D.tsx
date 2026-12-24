import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Brilho } from '@/components/brand/LogoAnimada';
import { Float } from '@/components/ui/Motion';
import { colors } from '@/theme/colors';

/**
 * Os objetos 3D da marca (laca esmeralda, grafite e aço), modelados e renderizados para o app.
 * Cada um quer dizer sempre a mesma coisa: o semáforo é o Sinal Verde, o cadeado é o código de
 * início, o escudo é o pagamento protegido, e assim por diante.
 */
const FONTES = {
  apito: require('@/assets/3d/apito.webp'),
  balanca: require('@/assets/3d/balanca.webp'),
  balao: require('@/assets/3d/balao.webp'),
  barra: require('@/assets/3d/barra.webp'),
  bola: require('@/assets/3d/bola.webp'),
  cadeado: require('@/assets/3d/cadeado.webp'),
  caixote: require('@/assets/3d/caixote.webp'),
  calendario: require('@/assets/3d/calendario.webp'),
  chama: require('@/assets/3d/chama.webp'),
  coracao: require('@/assets/3d/coracao.webp'),
  cronometro: require('@/assets/3d/cronometro.webp'),
  escudo: require('@/assets/3d/escudo.webp'),
  estrela: require('@/assets/3d/estrela.webp'),
  halter: require('@/assets/3d/halter.webp'),
  kettlebell: require('@/assets/3d/kettlebell.webp'),
  kit: require('@/assets/3d/kit.webp'),
  lupa: require('@/assets/3d/lupa.webp'),
  luva: require('@/assets/3d/luva.webp'),
  maca: require('@/assets/3d/maca.webp'),
  mapa: require('@/assets/3d/mapa.webp'),
  moedas: require('@/assets/3d/moedas.webp'),
  pino: require('@/assets/3d/pino.webp'),
  prancheta: require('@/assets/3d/prancheta.webp'),
  selo: require('@/assets/3d/selo.webp'),
  semaforo: require('@/assets/3d/semaforo.webp'),
  sino: require('@/assets/3d/sino.webp'),
  tapete: require('@/assets/3d/tapete.webp'),
  tenis: require('@/assets/3d/tenis.webp'),
  trofeu: require('@/assets/3d/trofeu.webp'),
  turma: require('@/assets/3d/turma.webp'),
} as const;

export type Objeto = keyof typeof FONTES;

export function Objeto3D({ nome, size, style, flutua = false, luz = 0 }: {
  nome: Objeto; size: number; style?: StyleProp<ViewStyle>;
  /** Sobe e desce de leve, para o objeto que é o assunto da tela. */
  flutua?: boolean;
  /** Força da luz esmeralda atrás do objeto (0 = sem luz). */
  luz?: number;
}) {
  const img = (
    <Image source={FONTES[nome]} style={{ width: size, height: size }} contentFit="contain" transition={160} cachePolicy="memory-disk" accessible={false} accessibilityElementsHidden importantForAccessibility="no" />
  );
  return (
    <View pointerEvents="none" style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {luz > 0 && <View style={{ position: 'absolute', left: -size * 0.3, top: -size * 0.3 }}><Brilho tamanho={size * 1.6} cor={colors.primary} forca={luz} /></View>}
      {flutua ? <Float amp={Math.max(3, size * 0.022)} duration={2400}>{img}</Float> : img}
    </View>
  );
}
