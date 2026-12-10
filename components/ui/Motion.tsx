import React, { useEffect, useState } from 'react';
import { Pressable, PressableProps, StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';
import Animated, {
  Easing, FadeInDown, FadeInUp, ZoomIn, interpolate, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '@/theme/colors';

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
      <Animated.View style={[{ position: 'absolute', top: -60, left: -80, width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(69,201,135,0.13)' }, sa]} />
      <Animated.View style={[{ position: 'absolute', top: 260, right: -120, width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(60,200,180,0.09)' }, sb]} />
    </View>
  );
}
