import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { GlassIcon, Sheen } from '@/components/ui/Glass';
import { Tap } from '@/components/ui/Motion';
import { colors, fonts, radius, vidro } from '@/theme/colors';

/** Bloco de linhas de ajuste (conta, privacidade): uma superfície só, com divisórias finas. */
export function ListaAjustes({ children }: { children: React.ReactNode }) {
  const itens = React.Children.toArray(children);
  return (
    <View style={st.lista}>
      <Sheen radius={radius.lg - 1} />
      {itens.map((c, i) => <View key={i} style={i > 0 && st.divisa}>{c}</View>)}
    </View>
  );
}

export function LinhaAjuste({ icon, titulo, sub, onPress, perigo, ocupado, aberta }: {
  icon: IconName; titulo: string; sub?: string; onPress: () => void;
  /** Ação que não volta atrás: ícone e título em vermelho. */
  perigo?: boolean;
  ocupado?: boolean;
  /** Quando a linha abre algo logo abaixo dela, a seta vira para cima ou para baixo. */
  aberta?: boolean;
}) {
  return (
    <Tap onPress={onPress} disabled={ocupado} scaleTo={0.99} style={st.linha} accessibilityRole="button" accessibilityLabel={titulo} accessibilityState={{ busy: !!ocupado, ...(aberta === undefined ? {} : { expanded: aberta }) }}>
      <GlassIcon size={38}><Icon name={icon} size={18} color={perigo ? PERIGO : colors.mint} /></GlassIcon>
      <View style={{ flex: 1 }}>
        <Text style={[st.t, perigo && { color: PERIGO }]}>{titulo}</Text>
        {!!sub && <Text style={st.s}>{sub}</Text>}
      </View>
      {ocupado ? <ActivityIndicator color={colors.mint} /> : <Icon name={aberta === undefined ? 'chevron-right' : aberta ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />}
    </Tap>
  );
}

const PERIGO = '#FF8A8E';
const st = StyleSheet.create({
  lista: { ...vidro, borderRadius: radius.lg, overflow: 'hidden' },
  divisa: { borderTopWidth: 1, borderTopColor: colors.border },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 11, paddingLeft: 12, paddingRight: 14 },
  t: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  s: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, marginTop: 1 },
});
