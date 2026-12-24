import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Avatar } from '@/components/ui/Common';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { TagCor } from '@/components/brand/Tile';
import { PilulaVer } from '@/components/personal/PilulaVer';
import { Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, radius, vidro } from '@/theme/colors';
import { brl, km, lugarCurto, nota1 } from '@/lib/format';
import { modalidade } from '@/lib/modalidades';
import type { PersonalResumo } from '@/types';

/** Cartão compacto das vitrines horizontais da tela inicial. */
export const PersonalMini = React.memo(function PersonalMini({ p, distM, onPress, destaque }: { p: PersonalResumo; distM: number; onPress: () => void; destaque?: 'ao-vivo' | 'nota' }) {
  const m = modalidade(p.especialidades[0] ?? '');
  const vivo = destaque === 'ao-vivo' && p.sinal_verde_ativo;
  return (
    <Tap onPress={onPress} scaleTo={0.97} style={[styles.card, vivo && { borderColor: alpha(accents.verde, 0.32), borderTopColor: alpha(accents.verde, 0.55) }]} accessibilityRole="button" accessibilityLabel={`${p.nome}, ${brl(p.preco_hora)} por hora`}>
      <Sheen radius={radius.lg - 1} tint={vivo ? accents.verde : undefined} />
      <View style={styles.topo}>
        <View style={[styles.moldura, vivo && styles.molduraViva]}><Avatar uri={p.avatar_url} nome={p.nome} size={58} /></View>
        <View style={styles.nota}>
          <Icon name="star" size={11} color={accents.branco} fill strokeWidth={1.6} />
          <Text style={styles.notaT}>{p.total_avaliacoes ? nota1(p.rating) : 'Novo'}</Text>
        </View>
      </View>
      <Text style={styles.nome} numberOfLines={1}>{p.nome}</Text>
      {p.especialidades.length > 0 ? <TagCor label={m.curto} cor={m.cor} icon={m.icon} /> : <View style={{ height: 22 }} />}
      {vivo ? (
        <View style={styles.linha}><PulseDot size={6} /><Text style={[styles.meta, { color: colors.mint, marginLeft: 6 }]} numberOfLines={1}>{p.sinal_verde_local ? lugarCurto(p.sinal_verde_local) : 'Pronto agora'}</Text></View>
      ) : (
        <View style={styles.linha}><Icon name="navigation" size={11} color={colors.textSecondary} /><Text style={[styles.meta, { marginLeft: 5 }]} numberOfLines={1}>{km(distM)} · {p.bairro}</Text></View>
      )}
      <Text style={styles.preco}>{brl(p.preco_hora).replace(',00', '')}<Text style={styles.hora}> /hora</Text></Text>
      <PilulaVer cheia vivo={vivo} rotulo={vivo ? 'Treinar já' : 'Ver perfil'} style={{ marginTop: 12 }} />
    </Tap>
  );
});

const styles = StyleSheet.create({
  card: { width: 172, padding: 14, borderRadius: radius.lg, ...vidro },
  topo: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  moldura: { padding: 2, borderRadius: 20, borderWidth: 1, borderColor: 'transparent' },
  molduraViva: { borderColor: accents.verde },
  nota: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 9, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border },
  notaT: { color: accents.branco, fontFamily: fonts.semi, fontSize: 11 },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, letterSpacing: -0.3, marginBottom: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  meta: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11, flexShrink: 1 },
  preco: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 17, letterSpacing: -0.5, marginTop: 10 },
  hora: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 },
});
