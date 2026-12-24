import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { base3d, colors, fonts, gradients } from '@/theme/colors';

/**
 * Pílula com cara de botão dentro dos cartões de personal. O cartão inteiro recebe o toque; ela só
 * mostra onde tocar. Esmeralda cheio só em quem está no local agora.
 */
export function PilulaVer({ rotulo, vivo, cheia, style }: { rotulo: string; vivo: boolean; cheia?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[st.base, { backgroundColor: vivo ? base3d.verde : base3d.grafite }, cheia ? { alignSelf: 'stretch' } : null, style]}>
      <LinearGradient colors={vivo ? gradients.botao : ['#313B37', '#212926']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[st.face, { borderColor: vivo ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.1)', borderTopColor: vivo ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.26)' }]}>
        <Text style={[st.t, { color: vivo ? colors.onPrimary : colors.textPrimary }]} numberOfLines={1}>{rotulo}</Text>
        <Icon name="arrow-right" size={14} color={vivo ? colors.onPrimary : colors.mint} strokeWidth={2.5} />
      </LinearGradient>
    </View>
  );
}

const st = StyleSheet.create({
  base: { height: 36, borderRadius: 18 },
  face: { height: 33, borderRadius: 17, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 13 },
  t: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 17, letterSpacing: -0.1 },
});
