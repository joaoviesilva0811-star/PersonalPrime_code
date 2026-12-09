import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from '@/components/ui/Icon';
import { colors, fonts, glass, gradients, radius } from '@/theme/colors';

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
              <Icon name={p.icon} size={15} color={livres ? colors.mint : colors.textMuted} />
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
                    style={{ width: '23%', paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', overflow: 'hidden', backgroundColor: sel ? colors.primary : s.livre ? glass.fill : 'transparent', borderWidth: 1, borderColor: sel ? 'rgba(255,255,255,0.2)' : s.livre ? glass.border : 'rgba(255,255,255,0.07)', borderTopColor: sel ? 'rgba(255,255,255,0.42)' : s.livre ? glass.highlight : 'rgba(255,255,255,0.07)', borderStyle: s.livre ? 'solid' : 'dashed' }}>
                    {sel && <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
                    <Text style={{ color: sel ? colors.onPrimary : s.livre ? colors.textPrimary : colors.textMuted, fontFamily: fonts.semi, fontSize: 14, letterSpacing: -0.2, textDecorationLine: s.livre ? 'none' : 'line-through' }}>{String(s.hora).padStart(2, '0')}:00</Text>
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
