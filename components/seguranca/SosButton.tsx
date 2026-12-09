import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { Easing, cancelAnimation, interpolate, runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { alpha, colors, fonts } from '@/theme/colors';
import { SOS_PRESS_MS } from '@/lib/rules';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 148;
const R = 66;
const C = 2 * Math.PI * R;

/** RN12 — pressão longa de ~1,2 s com anel de progresso e haptics, para evitar acionamento acidental. */
export function SosButton({ onTrigger, disabled }: { onTrigger: () => void; disabled?: boolean }) {
  const p = useSharedValue(0);
  const fired = useRef(false);
  const idle = useSharedValue(0);
  useEffect(() => { idle.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1); }, [idle]);
  const halo = useAnimatedStyle(() => ({ opacity: interpolate(idle.value, [0, 1], [0.35, 0]), transform: [{ scale: interpolate(idle.value, [0, 1], [0.78, 1.18]) }] }));
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }));

  const disparar = () => {
    if (fired.current) return;
    fired.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    onTrigger();
    setTimeout(() => { fired.current = false; p.value = 0; }, 1500);
  };

  const start = () => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    p.value = withTiming(1, { duration: SOS_PRESS_MS, easing: Easing.linear }, (done) => { if (done) runOnJS(disparar)(); });
  };
  const stop = () => {
    if (fired.current) return;
    cancelAnimation(p);
    p.value = withTiming(0, { duration: 200 });
  };

  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable onPressIn={start} onPressOut={stop} disabled={disabled} accessibilityRole="button" accessibilityLabel="Botão SOS. Mantenha pressionado por um segundo e meio para acionar emergência." style={styles.wrap}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.error }, halo]} />
        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={alpha(colors.error, 0.22)} strokeWidth={8} fill="none" />
          <AnimatedCircle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.error} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={`${C}`} animatedProps={animatedProps} rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`} />
        </Svg>
        <View style={styles.core}><Text style={styles.txt}>SOS</Text></View>
      </Pressable>
      <Text style={styles.hint}>Segure por ~1 segundo</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  core: { width: 112, height: 112, borderRadius: 56, backgroundColor: colors.error, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center', shadowColor: colors.error, shadowOpacity: 0.5, shadowRadius: 18, elevation: 10 },
  txt: { color: colors.white, fontFamily: fonts.bold, fontSize: 30, letterSpacing: 2.4 },
  hint: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 6 },
});
