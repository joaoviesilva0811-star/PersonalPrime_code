import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Marca } from '@/components/brand/Marca';
import { Brilho } from '@/components/brand/LogoAnimada';
import { colors } from '@/theme/colors';

/** Capa da marca: preto esverdeado com brilho esmeralda e o pino da logo ao fundo. Fica sob fotos (aparece enquanto carregam ou quando não existem). */
export function BrandCover({ style, mark = true }: { style?: ViewStyle; mark?: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#06100C', overflow: 'hidden' }, style]} pointerEvents="none">
      <View style={s.brilho}><Brilho tamanho={460} forca={0.2} /></View>
      {mark && <View style={s.mark}><Marca altura={190} cor="rgba(69,201,135,0.11)" detalhe="#06100C" /></View>}
      <LinearGradient colors={['rgba(0,0,0,0)', colors.background]} style={s.fade} />
    </View>
  );
}

const s = StyleSheet.create({
  brilho: { position: 'absolute', top: -150, right: -150 },
  mark: { position: 'absolute', right: 22, top: 34 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
});
