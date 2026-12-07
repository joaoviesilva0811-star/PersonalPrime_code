import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icon';
import { Float } from '@/components/ui/Motion';
import { accents, alpha } from '@/theme/colors';
import { MODALIDADES } from '@/lib/modalidades';

/** Logo no centro e as modalidades em órbita, cada uma com sua cor. */
export function BrandBurst({ size = 300 }: { size?: number }) {
  const giro = useSharedValue(0);
  useEffect(() => { giro.value = withRepeat(withTiming(1, { duration: 60000, easing: Easing.linear }), -1, false); }, [giro]);
  const orbita = useAnimatedStyle(() => ({ transform: [{ rotate: `${giro.value * 360}deg` }] }));
  const contra = useAnimatedStyle(() => ({ transform: [{ rotate: `${-giro.value * 360}deg` }] }));

  const itens = MODALIDADES.slice(0, 8);
  // Órbita + metade da bolha ficam dentro do quadrado: nada é cortado nas bordas.
  const bolha = size * 0.16;
  const r = size / 2 - bolha / 2 - 4;
  const logo = size * 0.36;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.anel, { width: r * 2, height: r * 2, borderRadius: r }]} />
      <View style={[styles.anel, { width: r * 1.36, height: r * 1.36, borderRadius: r, borderColor: alpha(accents.verde, 0.16) }]} />
      <View style={[styles.halo, { width: logo * 1.9, height: logo * 1.9, borderRadius: logo }]} />
      <Animated.View style={[StyleSheet.absoluteFill, orbita]}>
        {itens.map((m, i) => {
          const ang = (i / itens.length) * Math.PI * 2 - Math.PI / 2;
          const x = size / 2 + Math.cos(ang) * r - bolha / 2;
          const y = size / 2 + Math.sin(ang) * r - bolha / 2;
          const cor = accents[m.cor];
          return (
            <Animated.View key={m.nome} style={[{ position: 'absolute', left: x, top: y }, contra]}>
              <View style={[styles.bolha, { width: bolha, height: bolha, borderRadius: bolha * 0.34, backgroundColor: alpha(cor, 0.14), borderColor: alpha(cor, 0.5) }]}>
                <Icon name={m.icon} size={bolha * 0.5} color={cor} />
              </View>
            </Animated.View>
          );
        })}
      </Animated.View>
      <Float amp={4}>
        <Image source={require('../../assets/logo.png')} style={{ width: logo, height: logo, borderRadius: logo * 0.24 }} contentFit="cover" accessibilityLabel="Logo Personal Prime" />
      </Float>
    </View>
  );
}

const styles = StyleSheet.create({
  anel: { position: 'absolute', borderWidth: 1, borderColor: alpha(accents.verde, 0.1), borderStyle: 'dashed' },
  halo: { position: 'absolute', backgroundColor: alpha(accents.verde, 0.08) },
  bolha: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
