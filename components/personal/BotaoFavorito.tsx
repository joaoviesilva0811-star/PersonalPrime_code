import React, { useEffect } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/ui/Icon';
import { Fosco } from '@/components/ui/Glass';
import { useFavoritos } from '@/store/favoritosStore';
import { useAuth } from '@/store/authStore';
import { colors } from '@/theme/colors';

/** Coração para guardar o personal nos favoritos (só para alunos). */
export function BotaoFavorito({ personalId, nome, tamanho = 40, style }: { personalId: string; nome: string; tamanho?: number; style?: StyleProp<ViewStyle> }) {
  const aluno = useAuth((s) => s.user?.role === 'aluno');
  const fav = useFavoritos((s) => s.ids.includes(personalId));
  const carregado = useFavoritos((s) => s.carregado);
  const carregar = useFavoritos((s) => s.carregar);
  const alternar = useFavoritos((s) => s.alternar);
  const pulo = useSharedValue(1);
  useEffect(() => { if (aluno && !carregado) carregar(); }, [aluno, carregado, carregar]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: pulo.value }] }));
  if (!aluno) return null;

  const tocar = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    pulo.value = withSequence(withSpring(1.28, { damping: 6, stiffness: 400 }), withSpring(1, { damping: 10 }));
    alternar(personalId).catch(() => {});
  };
  return (
    <Pressable onPress={tocar} hitSlop={8} accessibilityRole="button" accessibilityState={{ selected: fav }}
      accessibilityLabel={fav ? `Tirar ${nome} dos favoritos` : `Salvar ${nome} nos favoritos`}
      style={[{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }, style]}>
      <Fosco intensidade={20} veu={0.5} style={{ flex: 1, borderRadius: tamanho / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: fav ? 'rgba(69,201,135,0.55)' : 'rgba(255,255,255,0.14)', borderTopColor: fav ? 'rgba(155,231,196,0.6)' : 'rgba(255,255,255,0.3)' }}>
        <Animated.View style={anim}>
          <Icon name="heart" size={tamanho * 0.46} color={fav ? colors.primary : colors.white} fill={fav} strokeWidth={2} />
        </Animated.View>
      </Fosco>
    </Pressable>
  );
}
