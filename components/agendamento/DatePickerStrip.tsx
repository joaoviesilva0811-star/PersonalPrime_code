import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { colors, fonts, radius } from '@/theme/colors';
import { nomeDiaSemana, nomeMes } from '@/lib/format';
import { chaveDia } from '@/lib/rules';

export function DatePickerStrip({ dias, selecionado, onSelect, bloqueados = new Set() }: { dias: Date[]; selecionado: Date | null; onSelect: (d: Date) => void; bloqueados?: Set<string> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {dias.map((d) => {
        const k = chaveDia(d);
        const sel = selecionado && chaveDia(selecionado) === k;
        const off = bloqueados.has(k);
        return (
          <Pressable key={k} disabled={off} onPress={() => onSelect(d)} accessibilityRole="button" accessibilityLabel={`${d.getDate()} de ${nomeMes(d)}`} accessibilityState={{ selected: !!sel, disabled: off }}
            style={{ width: 62, paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', backgroundColor: sel ? colors.primary : colors.surface, borderWidth: 1.5, borderColor: sel ? colors.primary : colors.border, opacity: off ? 0.35 : 1 }}>
            <Text style={{ color: sel ? '#06130B' : colors.textSecondary, fontFamily: fonts.medium, fontSize: 11, textTransform: 'uppercase' }}>{nomeDiaSemana(d)}</Text>
            <Text style={{ color: sel ? '#06130B' : colors.textPrimary, fontFamily: fonts.bold, fontSize: 22, marginVertical: 2 }}>{d.getDate()}</Text>
            <Text style={{ color: sel ? '#06130B' : colors.textMuted, fontFamily: fonts.medium, fontSize: 10, textTransform: 'uppercase' }}>{nomeMes(d)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
