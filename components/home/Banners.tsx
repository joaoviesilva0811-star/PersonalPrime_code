import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { Brilho } from '@/components/brand/LogoAnimada';
import { colors, fonts, gradients, radius, sobreSolido } from '@/theme/colors';

/** `forte` pinta o destaque de esmeralda; os outros ficam em grafite. */
export interface Banner { id: string; forte?: boolean; titulo: string; texto: string; cta: string; objeto: Objeto; onPress: () => void }

/** Vitrine de destaques da tela inicial, com rolagem por página: um objeto 3D, a promessa e o botão. */
export function Banners({ itens }: { itens: Banner[] }) {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520) - 40;
  const [i, setI] = useState(0);
  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={w + 12}
        decelerationRate="fast"
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
        onScroll={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / (w + 12)))}
        scrollEventThrottle={64}
      >
        {itens.map((b) => (
          <Tap key={b.id} onPress={b.onPress} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`${b.titulo}. ${b.cta}`} style={[styles.banner, { width: w }, b.forte ? styles.bordaForte : null]}>
            <LinearGradient pointerEvents="none" colors={b.forte ? ['#0C3224', '#10503A', '#187353'] : ['#1A2320', '#141B19', '#1E2A26']} locations={[0, 0.55, 1]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            <View pointerEvents="none" style={styles.luz}><Brilho tamanho={300} cor={b.forte ? '#5BE8A8' : colors.primary} forca={b.forte ? 0.4 : 0.22} /></View>
            <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.07)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.feixe} />
            <Objeto3D nome={b.objeto} size={148} style={styles.arte} />
            <View style={styles.textos}>
              <Text style={styles.titulo} numberOfLines={2}>{b.titulo}</Text>
              <Text style={[styles.texto, b.forte && { color: 'rgba(226,247,236,0.86)' }]} numberOfLines={2}>{b.texto}</Text>
              {/* o cartão inteiro é o botão; a pílula mostra onde tocar */}
              <LinearGradient colors={b.forte ? gradients.botao : ['#FFFFFF', '#DCE5E0']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.cta}>
                <Text style={styles.ctaT} numberOfLines={1}>{b.cta}</Text>
                <Icon name="arrow-right" size={15} color={sobreSolido.forte} strokeWidth={2.6} />
              </LinearGradient>
            </View>
          </Tap>
        ))}
      </ScrollView>
      <View style={styles.pontos}>
        {itens.map((b, n) => <View key={b.id} style={[styles.ponto, n === i && { width: 18, backgroundColor: colors.mint }]} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 178, borderRadius: radius.sheet, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderTopColor: 'rgba(255,255,255,0.22)' },
  bordaForte: { borderColor: 'rgba(151,239,197,0.24)', borderTopColor: 'rgba(170,250,212,0.55)' },
  luz: { position: 'absolute', right: -90, top: -70 },
  feixe: { position: 'absolute', top: -50, right: 70, width: 70, height: 320, transform: [{ rotate: '24deg' }] },
  arte: { position: 'absolute', right: 2, bottom: 6 },
  textos: { flex: 1, justifyContent: 'center', paddingLeft: 18, paddingRight: 146 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 19, lineHeight: 24, letterSpacing: -0.5 },
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, marginTop: 5 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 13, paddingHorizontal: 14, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'rgba(255,255,255,0.8)' },
  ctaT: { color: sobreSolido.forte, fontFamily: fonts.bold, fontSize: 13, lineHeight: 17 },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  ponto: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)' },
});
