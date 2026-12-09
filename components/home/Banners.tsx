import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tile } from '@/components/brand/Tile';
import { accents, alpha, colors, fonts, sobreSolido, type Accent } from '@/theme/colors';

export interface Banner { id: string; cor: Accent; solido?: boolean; kicker: string; titulo: string; cta: string; icon: IconName; onPress: () => void }

/** Vitrine de destaques da tela inicial, com rolagem por página. */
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
        {itens.map((b) => {
          const c = accents[b.cor];
          // Sólido: gradiente da cor, texto e botão escuros. Vidro: fundo escuro, destaques na cor.
          const tinta = b.solido ? sobreSolido.forte : c;
          const aro = b.solido ? sobreSolido.forte : c;
          return (
            <Tile key={b.id} cor={b.cor} solido={b.solido} onPress={b.onPress} accessibilityLabel={b.titulo} style={[styles.banner, { width: w }]}>
              <View style={{ flex: 1, paddingRight: 92 }}>
                <Text style={[styles.kicker, { color: b.solido ? sobreSolido.suave : c }]}>{b.kicker}</Text>
                <Text style={[styles.titulo, b.solido && { color: sobreSolido.forte }]} numberOfLines={3}>{b.titulo}</Text>
                <View style={[styles.cta, { backgroundColor: b.solido ? sobreSolido.forte : c }]}>
                  <Text style={[styles.ctaT, b.solido && { color: c }]}>{b.cta}</Text>
                  <Icon name="arrow-right" size={14} color={b.solido ? c : sobreSolido.forte} />
                </View>
              </View>
              <View style={styles.arte} pointerEvents="none">
                <View style={[styles.aro, { width: 120, height: 120, borderRadius: 60, borderColor: alpha(aro, 0.16) }]} />
                <View style={[styles.aro, { width: 84, height: 84, borderRadius: 42, borderColor: alpha(aro, 0.3), backgroundColor: alpha(aro, 0.08) }]} />
                <View style={[styles.miolo, { backgroundColor: tinta }]}><Icon name={b.icon} size={30} color={b.solido ? c : sobreSolido.forte} /></View>
              </View>
            </Tile>
          );
        })}
      </ScrollView>
      <View style={styles.pontos}>
        {itens.map((b, n) => <View key={b.id} style={[styles.ponto, n === i && { width: 18, backgroundColor: colors.mint }]} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { height: 156, padding: 18, justifyContent: 'center' },
  kicker: { fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.6, marginBottom: 6 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, lineHeight: 23, letterSpacing: -0.4 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  ctaT: { color: sobreSolido.forte, fontFamily: fonts.semi, fontSize: 12 },
  arte: { position: 'absolute', right: -6, top: 0, bottom: 0, width: 120, alignItems: 'center', justifyContent: 'center' },
  aro: { position: 'absolute', borderWidth: 1 },
  miolo: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  ponto: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)' },
});
