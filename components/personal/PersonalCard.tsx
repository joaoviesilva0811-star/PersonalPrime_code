import React from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { Icon, type IconName } from '@/components/ui/Icon';
import { colors, fonts, radius } from '@/theme/colors';
import { Avatar, Badge, StarRating } from '@/components/ui/Common';
import { brl, km } from '@/lib/format';
import type { PersonalResumo } from '@/types';

export const PersonalCard = React.memo(PersonalCardImpl);
function PersonalCardImpl({ p, distM, onPress }: { p: PersonalResumo; distM?: number; onPress: () => void }) {
  return (
    <Tap onPress={onPress} scaleTo={0.975} style={styles.card} accessibilityRole="button" accessibilityLabel={`Ver perfil de ${p.nome}`}>
      <LinearGradient colors={['#10301C', '#08180F']} style={styles.cover} />
      {p.galeria_urls[0] ? <Image source={{ uri: p.galeria_urls[0] }} style={styles.cover} contentFit="cover" transition={300} cachePolicy="memory-disk" />  : null}
      <View style={styles.coverFade} />
      <View style={styles.topBadges}>
        {p.sinal_verde_ativo && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><PulseDot size={8} /><Badge label="Sinal Verde" icon="radio" /></View>}
        {!p.disponivel && <Badge label="Indisponível" color={colors.textSecondary} />}
      </View>
      <View style={styles.body}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.avatarRing}><Avatar uri={p.avatar_url} nome={p.nome} size={54} /></View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.nome} numberOfLines={1}>{p.nome}</Text>
            <StarRating value={p.rating} count={p.total_avaliacoes} size={12} />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.preco}>{brl(p.preco_hora)}</Text>
            <Text style={styles.hora}>por hora</Text>
          </View>
        </View>
        <View style={styles.tags}>
          {p.especialidades.slice(0, 3).map((e) => (
            <View key={e} style={styles.tag}><Text style={styles.tagTxt}>{e}</Text></View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <Icon name="map-pin" size={13} color={colors.textSecondary} />
          <Text style={styles.local}>{p.bairro}{distM !== undefined ? ` · ${km(distM)}` : ''}</Text>
        </View>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, marginBottom: 16, overflow: 'hidden' },
  cover: { width: '100%', height: 120, position: 'absolute', top: 0, left: 0, right: 0 },
  coverFade: { position: 'absolute', top: 0, left: 0, right: 0, height: 120, backgroundColor: 'rgba(11,13,12,0.45)' },
  topBadges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  body: { padding: 16, marginTop: 90 },
  avatarRing: { borderRadius: 30, borderWidth: 2.5, borderColor: colors.primary, padding: 1, backgroundColor: colors.surface },
  nome: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 17, marginBottom: 3, marginTop: 28 },
  preco: { color: colors.primary, fontFamily: fonts.bold, fontSize: 18, marginTop: 28 },
  hora: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  tag: { backgroundColor: 'rgba(62,207,110,0.1)', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  tagTxt: { color: colors.primary, fontFamily: fonts.medium, fontSize: 11 },
  local: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 6 },
});
