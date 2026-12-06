import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { Easing, cancelAnimation, runOnJS, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '@/theme/colors';
import { SOS_PRESS_MS } from '@/lib/rules';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 148;
const R = 66;
const C = 2 * Math.PI * R;

/** RN12 — pressão longa de ~1,2 s com anel de progresso e haptics, para evitar acionamento acidental. */
export function SosButton({ onTrigger, disabled }: { onTrigger: () => void; disabled?: boolean }) {
  const p = useSharedValue(0);
  const fired = useRef(false);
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
        <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
          <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke="rgba(255,68,68,0.25)" strokeWidth={8} fill="none" />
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
  core: { width: 112, height: 112, borderRadius: 56, backgroundColor: colors.error, alignItems: 'center', justifyContent: 'center', shadowColor: colors.error, shadowOpacity: 0.6, shadowRadius: 18, elevation: 10 },
  txt: { color: '#fff', fontFamily: fonts.bold, fontSize: 30, letterSpacing: 2 },
  hint: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 6 },
});
