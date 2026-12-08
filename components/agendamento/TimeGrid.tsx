import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, colors, fonts, radius, sobreSolido } from '@/theme/colors';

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
              <Icon name={p.icon} size={15} color={livres ? colors.primary : colors.textMuted} />
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginLeft: 8 }}>{p.nome}</Text>
              <Text style={{ color: livres ? colors.textSecondary : colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginLeft: 8 }}>
                {livres ? `${livres} ${livres === 1 ? 'livre' : 'livres'}` : 'sem horários'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {doPeriodo.map((s) => {
                const sel = selecionado?.getTime() === s.inicio.getTime();
                return (
                  <Pressable key={s.hora} disabled={!s.livre} onPress={() => onSelect(s.inicio)} accessibilityRole="button"
                    accessibilityLabel={`${s.hora} horas${s.livre ? '' : ', indisponível'}`} accessibilityState={{ selected: sel, disabled: !s.livre }}
                    style={{ width: '23%', paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: sel ? colors.primary : s.livre ? colors.surface : 'transparent', borderWidth: 1.5, borderColor: sel ? colors.primary : s.livre ? colors.border : alpha(colors.border, 0.6), borderStyle: s.livre ? 'solid' : 'dashed' }}>
                    <Text style={{ color: sel ? sobreSolido.forte : s.livre ? colors.textPrimary : colors.textMuted, fontFamily: fonts.bold, fontSize: 14, textDecorationLine: s.livre ? 'none' : 'line-through' }}>{String(s.hora).padStart(2, '0')}:00</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}
