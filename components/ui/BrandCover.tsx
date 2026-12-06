import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { colors } from '@/theme/colors';

/** Capa da marca: preto com cortes diagonais de luz e a marca ao fundo. Usada sob fotos (aparece enquanto carregam ou quando não existem). */
export function BrandCover({ style, mark = true }: { style?: ViewStyle; mark?: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#050806', overflow: 'hidden' }, style]} pointerEvents="none">
      <LinearGradient colors={['rgba(62,207,110,0)', 'rgba(62,207,110,0.16)', 'rgba(62,207,110,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[s.beam, { top: '18%', left: '-30%' }]} />
      <LinearGradient colors={['rgba(62,207,110,0)', 'rgba(62,207,110,0.08)', 'rgba(62,207,110,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[s.beam, { top: '55%', left: '-10%', height: 40 }]} />
      {mark && <View style={s.mark}><Icon name="prime" size={140} color="rgba(62,207,110,0.10)" strokeWidth={1.4} /></View>}
      <LinearGradient colors={['rgba(0,0,0,0)', colors.background]} style={s.fade} />
    </View>
  );
}

const s = StyleSheet.create({
  beam: { position: 'absolute', width: '160%', height: 90, transform: [{ rotate: '-35deg' }] },
  mark: { position: 'absolute', right: 18, top: 40 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
});
