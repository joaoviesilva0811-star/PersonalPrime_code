import React from 'react';
import { Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Skeleton, Tap } from '@/components/ui/Motion';
import { Icon, type IconName } from '@/components/ui/Icon';
import { colors, fonts, glass, radius, selecao } from '@/theme/colors';

type Slot = { hora: number; inicio: Date; livre: boolean };

const PERIODOS: { nome: string; icon: IconName; de: number; ate: number }[] = [
  { nome: 'Manhã', icon: 'sunrise', de: 0, ate: 11 },
  { nome: 'Tarde', icon: 'sun', de: 12, ate: 17 },
  { nome: 'Noite', icon: 'moon', de: 18, ate: 23 },
];

/** Horários do dia agrupados em manhã, tarde e noite, com a contagem de livres em cada um. */
export function TimeGrid({ slots, selecionado, onSelect }: { slots: Slot[]; selecionado: Date | null; onSelect: (d: Date) => void }) {
  return (
    <View style={{ gap: 18 }}>
      {PERIODOS.map((p) => {
        const doPeriodo = slots.filter((s) => s.hora >= p.de && s.hora <= p.ate);
        if (!doPeriodo.length) return null;
        const livres = doPeriodo.filter((s) => s.livre).length;
        return (
          <View key={p.nome}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <Icon name={p.icon} size={15} color={livres ? colors.textSecondary : colors.textMuted} />
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginLeft: 8 }}>{p.nome}</Text>
              <Text style={{ color: livres ? colors.textSecondary : colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginLeft: 8 }}>
                {livres ? `${livres} ${livres === 1 ? 'livre' : 'livres'}` : 'sem horários'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {doPeriodo.map((s) => {
                const sel = selecionado?.getTime() === s.inicio.getTime();
                return (
                  <Tap key={s.hora} disabled={!s.livre} onPress={() => { Haptics.selectionAsync().catch(() => {}); onSelect(s.inicio); }} scaleTo={0.94} accessibilityRole="button"
                    accessibilityLabel={`${s.hora} horas${s.livre ? '' : ', indisponível'}`} accessibilityState={{ selected: sel, disabled: !s.livre }}
                    style={{
                      width: '23%', paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', borderWidth: 1,
                      backgroundColor: sel ? selecao.fundo : s.livre ? glass.fill : 'transparent',
                      borderColor: sel ? selecao.borda : s.livre ? glass.border : 'rgba(255,255,255,0.07)',
                      borderTopColor: sel ? selecao.bordaTopo : s.livre ? glass.highlight : 'rgba(255,255,255,0.07)',
                      borderStyle: s.livre ? 'solid' : 'dashed',
                    }}>
                    <Text style={{ color: sel ? selecao.texto : s.livre ? colors.textPrimary : colors.textDisabled, fontFamily: fonts.semi, fontSize: 14, letterSpacing: -0.2, textDecorationLine: s.livre ? 'none' : 'line-through', fontVariant: ['tabular-nums'] }}>{String(s.hora).padStart(2, '0')}:00</Text>
                  </Tap>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Esqueleto da grade enquanto os horários do dia carregam. */
export function TimeGridCarregando() {
  return (
    <View style={{ gap: 18 }} accessibilityRole="progressbar" accessibilityLabel="Carregando horários">
      {[4, 3].map((n, k) => (
        <View key={k}>
          <Skeleton height={14} width="34%" radiusPx={6} style={{ marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {Array.from({ length: n }, (_, i) => <Skeleton key={i} height={45} width="23%" radiusPx={radius.md} />)}
          </View>
        </View>
      ))}
    </View>
  );
}
