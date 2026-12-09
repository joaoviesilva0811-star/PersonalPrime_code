import React, { useEffect, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { Logo, Marca } from '@/components/brand/Marca';
import { colors } from '@/theme/colors';

/** Brilho suave e redondo (esmeralda por padrão), o mesmo do ícone do app. */
export function Brilho({ tamanho, cor = colors.primary, forca = 0.28 }: { tamanho: number; cor?: string; forca?: number }) {
  // id próprio: na web os gradientes de SVG são globais, e dois brilhos de cores diferentes
  // na mesma página trocariam de cor entre si
  const id = 'brilho' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={tamanho} height={tamanho} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={cor} stopOpacity={forca} />
          <Stop offset="0.55" stopColor={cor} stopOpacity={forca * 0.28} />
          <Stop offset="1" stopColor={cor} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={tamanho / 2} cy={tamanho / 2} rx={tamanho / 2} ry={tamanho / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

/** Onda que sai do anel da logo, como um pino chegando ao local. */
function Onda({ atraso, cx, cy, rx, cor }: { atraso: number; cx: number; cy: number; rx: number; cor: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(atraso, withRepeat(withTiming(1, { duration: 2700, easing: Easing.out(Easing.quad) }), -1, false));
  }, [atraso, t]);
  const st = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.12, 1], [0, 0.55, 0]),
    transform: [{ scaleY: 0.224 }, { scale: interpolate(t.value, [0, 1], [0.92, 1.9]) }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.onda, { left: cx - rx, top: cy - rx, width: rx * 2, height: rx * 2, borderRadius: rx, borderColor: cor }, st]} />;
}

/**
 * Logo com movimento: o pino desce, pousa e o anel de chegada solta ondas.
 * `vertical` mostra a logo completa; `marca` só o símbolo.
 */
export function LogoAnimada({ largura, tipo = 'vertical', ondas = true }: { largura: number; tipo?: 'vertical' | 'marca'; ondas?: boolean }) {
  // centro e raio do anel em proporção do quadro de cada versão (coordenadas da arte)
  const q = tipo === 'vertical' ? { x: 232, y: 184, w: 560, h: 628 } : { x: 356, y: 189, w: 311, h: 412 };
  const escala = largura / q.w;
  const altura = q.h * escala;
  const cx = (511.5 - q.x) * escala;
  const cy = (570.3 - q.y) * escala;
  const rx = 126.5 * escala;
  const gy = (372 - q.y) * escala; // centro do pino, onde fica o brilho

  const queda = useSharedValue(0);
  const flutua = useSharedValue(0);
  useEffect(() => {
    queda.value = withSpring(1, { damping: 11, stiffness: 120, mass: 0.9 });
    flutua.value = withDelay(900, withRepeat(withSequence(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.sin) })), -1, false));
  }, [queda, flutua]);
  // o pino desce e flutua; o anel fica parado no chão
  const pino = useAnimatedStyle(() => ({
    opacity: interpolate(queda.value, [0, 0.4], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(queda.value, [0, 1], [-altura * 0.18, 0]) + flutua.value * -4 }],
  }));

  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ width: largura, height: altura }}>
      <View pointerEvents="none" style={[styles.brilho, { left: cx - largura * 0.7, top: gy - largura * 0.7 }]}>
        <Brilho tamanho={largura * 1.4} forca={0.22} />
      </View>
      {ondas ? [0, 900, 1800].map((a) => <Onda key={a} atraso={a} cx={cx} cy={cy} rx={rx} cor={colors.primary} />) : null}
      <View style={StyleSheet.absoluteFill}>
        {tipo === 'vertical' ? <Logo largura={largura} parte="base" /> : <Marca altura={altura} parte="base" />}
      </View>
      <Animated.View style={pino}>
        {tipo === 'vertical' ? <Logo largura={largura} parte="pino" /> : <Marca altura={altura} parte="pino" />}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  onda: { position: 'absolute', borderWidth: 3 },
  brilho: { position: 'absolute' },
});
