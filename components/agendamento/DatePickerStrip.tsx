import React from 'react';
import { Pressable, ScrollView, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { alpha, colors, fonts, glass, gradients, radius } from '@/theme/colors';
import { nomeDiaSemana, nomeMes } from '@/lib/format';
import { chaveDia } from '@/lib/rules';

/** "hoje" e "amanhã" no lugar do dia da semana. */
function relativo(d: Date): string | null {
  const hoje = new Date();
  if (chaveDia(d) === chaveDia(hoje)) return 'hoje';
  const am = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1);
  return chaveDia(d) === chaveDia(am) ? 'amanhã' : null;
}

export function DatePickerStrip({ dias, selecionado, onSelect, bloqueados = new Set() }: { dias: Date[]; selecionado: Date | null; onSelect: (d: Date) => void; bloqueados?: Set<string> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
      {dias.map((d) => {
        const k = chaveDia(d);
        const sel = selecionado && chaveDia(selecionado) === k;
        const off = bloqueados.has(k);
        const rel = relativo(d);
        return (
          <Pressable key={k} disabled={off} onPress={() => onSelect(d)} accessibilityRole="button" accessibilityLabel={`${d.getDate()} de ${nomeMes(d)}`} accessibilityState={{ selected: !!sel, disabled: off }}
            style={{ width: 62, paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', overflow: 'hidden', backgroundColor: sel ? colors.primary : glass.fill, borderWidth: 1, borderColor: sel ? 'rgba(255,255,255,0.2)' : glass.border, borderTopColor: sel ? 'rgba(255,255,255,0.42)' : glass.highlight, opacity: off ? 0.35 : 1 }}>
            {sel && <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
            <Text style={{ color: sel ? colors.onPrimary : rel ? colors.mint : colors.textSecondary, fontFamily: rel ? fonts.semi : fonts.medium, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase' }}>{rel ?? nomeDiaSemana(d)}</Text>
            <Text style={{ color: sel ? colors.onPrimary : colors.textPrimary, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.5, marginVertical: 2 }}>{d.getDate()}</Text>
            <Text style={{ color: sel ? alpha(colors.onPrimary, 0.72) : colors.textMuted, fontFamily: fonts.medium, fontSize: 10, letterSpacing: 0.5, textTransform: 'uppercase' }}>{nomeMes(d)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
