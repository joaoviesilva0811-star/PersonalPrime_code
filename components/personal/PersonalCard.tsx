import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { Icon } from '@/components/ui/Icon';
import { Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, radius, vidro } from '@/theme/colors';
import { Avatar } from '@/components/ui/Common';
import { TagCor } from '@/components/brand/Tile';
import { modalidade } from '@/lib/modalidades';
import { brl, km } from '@/lib/format';
import type { PersonalResumo } from '@/types';

export const PersonalCard = React.memo(PersonalCardImpl);

function PersonalCardImpl({ p, distM, onPress }: { p: PersonalResumo; distM?: number; onPress: () => void }) {
  const status = p.sinal_verde_ativo
    ? { cor: colors.primary, txt: p.sinal_verde_local ? `Agora em ${p.sinal_verde_local}` : 'Sinal Verde ativo', pulse: true }
    : p.disponivel
      ? { cor: accents.branco, txt: 'Aceitando alunos', pulse: false }
      : { cor: colors.textMuted, txt: 'Agenda fechada', pulse: false };

  return (
    <Tap onPress={onPress} scaleTo={0.98} style={[styles.card, p.sinal_verde_ativo && styles.cardLive]} accessibilityRole="button" accessibilityLabel={`Ver perfil de ${p.nome}, ${brl(p.preco_hora)} por hora`}>
      <Sheen radius={radius.xl - 1} tint={p.sinal_verde_ativo ? colors.primary : undefined} forca={0.85} />
      {/* corte diagonal de luz, eco da logo */}
      <LinearGradient
        pointerEvents="none"
        colors={[alpha(colors.primary, 0), alpha(colors.primary, p.sinal_verde_ativo ? 0.12 : 0.05), alpha(colors.primary, 0)]}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
        style={styles.beam}
      />

      <View style={styles.head}>
        <View style={[styles.avatarFrame, p.sinal_verde_ativo && styles.avatarLive]}>
          <Avatar uri={p.avatar_url} nome={p.nome} size={60} />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={styles.nome} numberOfLines={1}>{p.nome}</Text>
          <View style={styles.metaRow}>
            <Icon name="star" size={13} color={colors.star} fill strokeWidth={1.6} />
            <Text style={styles.nota}>{p.rating ? p.rating.toFixed(1) : 'Novo'}</Text>
            {p.total_avaliacoes > 0 && <Text style={styles.meta}>({p.total_avaliacoes})</Text>}
            <View style={styles.sep} />
            <Text style={styles.meta} numberOfLines={1}>{p.bairro}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.preco}>{brl(p.preco_hora).replace(',00', '')}</Text>
          <Text style={styles.hora}>/hora</Text>
        </View>
      </View>

      {p.especialidades.length > 0 && (
        <View style={styles.tags}>
          {p.especialidades.slice(0, 3).map((e) => { const m = modalidade(e); return <TagCor key={e} label={m.curto} cor={m.cor} icon={m.icon} />; })}
        </View>
      )}

      <View style={styles.foot}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {status.pulse ? <PulseDot size={7} /> : <View style={[styles.dot, { backgroundColor: status.cor }]} />}
          <Text style={[styles.status, { color: status.cor }]} numberOfLines={1}>{status.txt}</Text>
        </View>
        {distM !== undefined && (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 12 }}>
            <Icon name="navigation" size={12} color={colors.textSecondary} />
            <Text style={styles.dist}>{km(distM)}</Text>
          </View>
        )}
        <View style={styles.go}><Icon name="arrow-right" size={16} color={colors.mint} /></View>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { ...vidro, borderRadius: radius.xl, marginBottom: 14, padding: 16, overflow: 'hidden' },
  cardLive: { borderColor: alpha(colors.primary, 0.3), borderTopColor: alpha(colors.primary, 0.5) },
  beam: { position: 'absolute', top: -30, right: -70, width: 240, height: 54, transform: [{ rotate: '-45deg' }] },
  foto: { height: 132, borderRadius: radius.md, marginBottom: 14, backgroundColor: colors.surfaceAlt },
  head: { flexDirection: 'row', alignItems: 'center' },
  avatarFrame: { borderRadius: 22, padding: 2, borderWidth: 1, borderColor: glass.border },
  avatarLive: { borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.45, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, letterSpacing: -0.4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  nota: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 13, marginLeft: 4 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 4, flexShrink: 1 },
  sep: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.textMuted, marginHorizontal: 8 },
  preco: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 19, letterSpacing: -0.6 },
  hora: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11, marginTop: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  foot: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  dot: { width: 7, height: 7, borderRadius: 4 },
  status: { fontFamily: fonts.semi, fontSize: 12, marginLeft: 8, flexShrink: 1, marginRight: 10 },
  dist: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, marginLeft: 5 },
  go: { width: 32, height: 32, borderRadius: 11, backgroundColor: alpha(colors.primary, 0.1), borderWidth: 1, borderColor: alpha(colors.primary, 0.22), borderTopColor: alpha(colors.primary, 0.4), alignItems: 'center', justifyContent: 'center' },
});
