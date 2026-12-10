import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { corDoSimbolo, Tile } from '@/components/brand/Tile';
import { accents, alpha, colors, fonts, glass, kicker, radius, selecao, type Accent } from '@/theme/colors';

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
          const verde = b.cor === 'verde' || b.cor === 'agua';
          const tom = corDoSimbolo(b.cor);
          return (
            <Tile key={b.id} cor={b.cor} solido={b.solido} onPress={b.onPress} accessibilityLabel={b.titulo} style={[styles.banner, { width: w }]}>
              <View style={{ flex: 1, paddingRight: 92 }}>
                <Text style={[styles.kicker, { color: verde ? tom : colors.textSecondary }]}>{b.kicker}</Text>
                <Text style={styles.titulo} numberOfLines={3}>{b.titulo}</Text>
                <View style={[styles.cta, verde ? { backgroundColor: selecao.fundo, borderColor: selecao.borda } : { backgroundColor: glass.fillStrong, borderColor: 'rgba(255,255,255,0.14)' }]}>
                  <Text style={[styles.ctaT, { color: verde ? selecao.texto : colors.textPrimary }]}>{b.cta}</Text>
                  <Icon name="arrow-right" size={14} color={verde ? selecao.texto : colors.textPrimary} />
                </View>
              </View>
              <View style={styles.arte} pointerEvents="none">
                <View style={[styles.aro, { width: 120, height: 120, borderRadius: 60, borderColor: 'rgba(255,255,255,0.05)' }]} />
                <View style={[styles.aro, { width: 84, height: 84, borderRadius: 42, borderColor: verde ? alpha(accents[b.cor], 0.2) : 'rgba(255,255,255,0.09)', backgroundColor: verde ? alpha(accents[b.cor], 0.05) : 'rgba(255,255,255,0.025)' }]} />
                <View style={[styles.miolo, verde ? { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo } : null]}><Icon name={b.icon} size={28} color={verde ? tom : colors.textPrimary} /></View>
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
  kicker: { ...kicker, marginBottom: 6 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, lineHeight: 23, letterSpacing: -0.4 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1 },
  ctaT: { fontFamily: fonts.semi, fontSize: 12 },
  arte: { position: 'absolute', right: -6, top: 0, bottom: 0, width: 120, alignItems: 'center', justifyContent: 'center' },
  aro: { position: 'absolute', borderWidth: 1 },
  miolo: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }], backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  pontos: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 10 },
  ponto: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)' },
});
