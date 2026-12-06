import React, { useEffect, useMemo } from 'react';
import { Dimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors } from '@/theme/colors';

const { width: W, height: H } = Dimensions.get('window');
const CORES = [colors.primary, colors.primaryDark, colors.warning, '#ffffff', colors.info];

function Piece({ i }: { i: number }) {
  const p = useSharedValue(0);
  const cfg = useMemo(() => ({ x: Math.random() * W, drift: (Math.random() - 0.5) * 120, rot: 360 + Math.random() * 540, size: 6 + Math.random() * 8, delay: Math.random() * 500, cor: CORES[i % CORES.length], round: i % 3 === 0 }), [i]);
  useEffect(() => { p.value = withDelay(cfg.delay, withTiming(1, { duration: 2200 + Math.random() * 1200, easing: Easing.out(Easing.quad) })); }, [p, cfg]);
  const a = useAnimatedStyle(() => ({
    opacity: 1 - p.value * p.value,
    transform: [{ translateX: cfg.drift * p.value }, { translateY: p.value * H * 0.9 }, { rotate: `${cfg.rot * p.value}deg` }],
  }));
  return <Animated.View style={[{ position: 'absolute', top: -20, left: cfg.x, width: cfg.size, height: cfg.size * (cfg.round ? 1 : 1.8), borderRadius: cfg.round ? cfg.size : 2, backgroundColor: cfg.cor }, a]} />;
}

export function Confetti({ n = 36 }: { n?: number }) {
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>{Array.from({ length: n }, (_, i) => <Piece key={i} i={i} />)}</View>;
}
