import React, { useEffect, useState } from 'react';
import { Pressable, PressableProps, StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';
import Animated, {
  Easing, FadeInDown, FadeInUp, ZoomIn, cancelAnimation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { alpha, colors, radius, tempo } from '@/theme/colors';

/** Entrada escalonada: <Reveal i={n}> — cada item sobe e aparece com mola. */
export function Reveal({ i = 0, children, style }: { i?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(i, 10) * 60).duration(420).springify().damping(20).stiffness(170)} style={style}>
      {children}
    </Animated.View>
  );
}
export const RevealUp = ({ i = 0, children, style }: { i?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) => (
  <Animated.View entering={FadeInUp.delay(i * 60).duration(420).springify().damping(20).stiffness(170)} style={style}>{children}</Animated.View>
);
export const Pop = ({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) => (
  <Animated.View entering={ZoomIn.delay(delay).springify().damping(14).stiffness(180)} style={style}>{children}</Animated.View>
);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable com "squish" de mola ao toque. */
export function Tap({ children, style, scaleTo = 0.96, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => { s.value = withSpring(scaleTo, { damping: 14, stiffness: 320 }); rest.onPressIn?.(e); }}
      onPressOut={(e) => { s.value = withSpring(1, { damping: 10, stiffness: 240 }); rest.onPressOut?.(e); }}
      style={[style, a]}
    >
      {children as React.ReactNode}
    </AnimatedPressable>
  );
}

/** Pulso contínuo (anel de brilho, "ao vivo", Sinal Verde). */
export function PulseDot({ color = colors.primary, size = 10 }: { color?: string; size?: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false); }, [p]);
  const ring = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 1], [0.6, 0]), transform: [{ scale: interpolate(p.value, [0, 1], [1, 2.8]) }] }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, ring]} />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
}

/** Uma onda do pulso: nasce na borda do botão, cresce o mesmo tanto nos dois lados e some. */
function Onda({ t, fase, w, h, raio, cor, alcance, forca }: { t: SharedValue<number>; fase: number; w: number; h: number; raio: number; cor: string; alcance: number; forca: number }) {
  const st = useAnimatedStyle(() => {
    const p = (t.value + fase) % 1;
    return {
      opacity: interpolate(p, [0, 0.08, 1], [0, forca, 0]),
      transform: [{ scaleX: 1 + ((alcance * 2) / w) * p }, { scaleY: 1 + ((alcance * 2) / h) * p }],
    };
  });
  return <Animated.View pointerEvents="none" style={[absolute, { borderRadius: raio, backgroundColor: cor }, st]} />;
}

/**
 * O pulso da marca: ondas saindo de um botão, como as do anel da logo. Marca a ação que a pessoa
 * deveria fazer agora, então vai em uma por tela. Com "reduzir movimento" ligado no aparelho, vira
 * um anel parado.
 */
export function Pulso({ children, raio, cor = colors.primary, alcance = 13, forca = 0.42, ligado = true, style }: {
  children: React.ReactNode; raio: number; cor?: string; alcance?: number; forca?: number; ligado?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const parado = useReducedMotion();
  const [q, setQ] = useState<{ w: number; h: number } | null>(null);
  const t = useSharedValue(0);
  const move = ligado && !parado;
  useEffect(() => {
    if (!move) { cancelAnimation(t); t.value = 0; return; }
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: tempo.pulso, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [move, t]);
  return (
    <View style={style} onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setQ((a) => (a && Math.abs(a.w - w) < 1 && Math.abs(a.h - h) < 1 ? a : { w, h })); }}>
      {move && q ? [0, 0.5].map((f) => <Onda key={f} t={t} fase={f} w={q.w} h={q.h} raio={raio} cor={cor} alcance={alcance} forca={forca} />) : null}
      {ligado && parado ? <View pointerEvents="none" style={{ position: 'absolute', top: -5, left: -5, right: -5, bottom: -5, borderRadius: raio + 5, borderWidth: 2, borderColor: alpha(cor, 0.5) }} /> : null}
      {children}
    </View>
  );
}

/** Faixa de luz que atravessa uma superfície. `repetir` liga o ciclo; sem ele, passa uma vez só. */
export function Varredura({ raio, repetir = false, atraso = 700, forca = 0.5 }: { raio: number; repetir?: boolean; atraso?: number; forca?: number }) {
  const parado = useReducedMotion();
  const [w, setW] = useState(0);
  const t = useSharedValue(0);
  useEffect(() => {
    if (parado || !w) return;
    const passa = withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) });
    t.value = 0;
    t.value = withDelay(atraso, repetir ? withRepeat(withSequence(passa, withTiming(1, { duration: tempo.pulso * 1.5 - 900 }), withTiming(0, { duration: 0 })), -1, false) : passa);
    return () => cancelAnimation(t);
  }, [parado, w, repetir, atraso, t]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(t.value, [0, 1], [-90, w + 30]) }, { skewX: '-18deg' }] }));
  if (parado) return null;
  return (
    <View pointerEvents="none" style={[absolute, { borderRadius: raio, overflow: 'hidden' }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && (
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 62 }, st]}>
          <LinearGradient colors={['rgba(255,255,255,0)', `rgba(255,255,255,${forca})`, 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
        </Animated.View>
      )}
    </View>
  );
}

/** Respiro no ritmo do pulso: cresce e volta de leve. */
export function useRespiro(ligado: boolean, quanto = 0.018) {
  const parado = useReducedMotion();
  const t = useSharedValue(0);
  const move = ligado && !parado;
  useEffect(() => {
    if (!move) { cancelAnimation(t); t.value = withTiming(0, { duration: tempo.estado }); return; }
    const meia = { duration: tempo.pulso / 4, easing: Easing.inOut(Easing.sin) };
    t.value = withRepeat(withSequence(withTiming(1, meia), withTiming(0, meia)), -1, false);
    return () => cancelAnimation(t);
  }, [move, t]);
  return useAnimatedStyle(() => ({ transform: [{ scale: 1 + quanto * t.value }] }));
}

/** Flutua suavemente (logo, ícones de destaque). */
export function Float({ children, amp = 6, duration = 2600, style }: { children: React.ReactNode; amp?: number; duration?: number; style?: StyleProp<ViewStyle> }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withRepeat(withSequence(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration, easing: Easing.inOut(Easing.sin) })), -1); }, [p, duration]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(p.value, [0, 1], [amp, -amp]) }] }));
  return <Animated.View style={[a, style]}>{children}</Animated.View>;
}

/** Esqueleto com brilho varrendo — substitui spinners em listas. */
export function Skeleton({ height = 16, width = '100%', radiusPx = 12, style }: { height?: number; width?: number | `${number}%`; radiusPx?: number; style?: StyleProp<ViewStyle> }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.linear }), -1); }, [p]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(p.value, [0, 1], [-260, 260]) }] }));
  return (
    <View style={[{ height, width, borderRadius: radiusPx, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden' }, style]}>
      <Animated.View style={[{ ...absolute }, a]}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, width: 260 }} />
      </Animated.View>
    </View>
  );
}
const absolute = { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } as const;

export function CardSkeleton({ n = 3 }: { n?: number }) {
  return (
    <View style={{ gap: 16 }}>
      {Array.from({ length: n }, (_, i) => (
        <Reveal key={i} i={i}>
          <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, borderTopColor: 'rgba(255,255,255,0.12)', backgroundColor: colors.surface }}>
            <Skeleton height={112} radiusPx={0} />
            <View style={{ padding: 16, gap: 10 }}>
              <Skeleton height={16} width="58%" radiusPx={6} /><Skeleton height={12} width="38%" radiusPx={6} /><Skeleton height={12} width="78%" radiusPx={6} />
            </View>
          </View>
        </Reveal>
      ))}
    </View>
  );
}

/** Número que "sobe" até o valor (ganhos, avaliação). */
export function CountUp({ value, format = (n: number) => String(Math.round(n)), style, duration = 900 }: { value: number; format?: (n: number) => string; style?: StyleProp<TextStyle>; duration?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = Date.now(); const from = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / duration);
      setV(from + (value - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <Text style={[{ fontVariant: ['tabular-nums'] }, style]}>{format(v)}</Text>;
}

/** Barra que cresce de baixo para cima. */
export function GrowBar({ height, color, delay = 0, style, gradient }: { height: number; color: string; delay?: number; style?: StyleProp<ViewStyle>; gradient?: readonly [string, string, ...string[]] }) {
  const h = useSharedValue(0);
  useEffect(() => { h.value = withDelay(delay, withSpring(height, { damping: 14, stiffness: 120 })); }, [height, delay, h]);
  const a = useAnimatedStyle(() => ({ height: h.value }));
  return (
    <Animated.View style={[{ width: '100%', borderRadius: 6, backgroundColor: color, overflow: 'hidden' }, a, style]}>
      {gradient ? <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : null}
    </Animated.View>
  );
}

/** Orbes de luz flutuando ao fundo — dá vida às telas de entrada. */
export function Orbs() {
  const mk = (delay: number) => {
    const p = useSharedValue(0);
    useEffect(() => { p.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 5200, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 5200, easing: Easing.inOut(Easing.sin) })), -1)); }, [p]);
    return p;
  };
  const a = mk(0), b = mk(1800);
  const sa = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(a.value, [0, 1], [-30, 40]) }, { translateY: interpolate(a.value, [0, 1], [0, 50]) }], opacity: interpolate(a.value, [0, 1], [0.5, 0.9]) }));
  const sb = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(b.value, [0, 1], [30, -40]) }, { translateY: interpolate(b.value, [0, 1], [40, -20]) }], opacity: interpolate(b.value, [0, 1], [0.4, 0.8]) }));
  return (
    <View pointerEvents="none" style={{ ...absolute }}>
      <Animated.View style={[{ position: 'absolute', top: -60, left: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(61,214,140,0.13)' }, sa]} />
      <Animated.View style={[{ position: 'absolute', top: 260, right: -120, width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(60,200,180,0.09)' }, sb]} />
    </View>
  );
}
