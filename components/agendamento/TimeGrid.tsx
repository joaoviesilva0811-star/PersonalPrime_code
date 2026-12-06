import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme/colors';

export function TimeGrid({ slots, selecionado, onSelect }: { slots: { hora: number; inicio: Date; livre: boolean }[]; selecionado: Date | null; onSelect: (d: Date) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {slots.map((s) => {
        const sel = selecionado?.getTime() === s.inicio.getTime();
        return (
          <Pressable key={s.hora} disabled={!s.livre} onPress={() => onSelect(s.inicio)} accessibilityRole="button" accessibilityLabel={`${s.hora} horas${s.livre ? '' : ', indisponível'}`}
            style={{ width: '22.5%', paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: sel ? colors.primary : colors.surface, borderWidth: 1.5, borderColor: sel ? colors.primary : colors.border, opacity: s.livre ? 1 : 0.3 }}>
            <Text style={{ color: sel ? '#021402' : colors.textPrimary, fontFamily: fonts.bold, fontSize: 14, textDecorationLine: s.livre ? 'none' : 'line-through' }}>{String(s.hora).padStart(2, '0')}:00</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
