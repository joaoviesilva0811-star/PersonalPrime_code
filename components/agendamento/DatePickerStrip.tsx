import React from 'react';
import { ScrollView, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Tap } from '@/components/ui/Motion';
import { colors, fonts, glass, radius, selecao } from '@/theme/colors';
import { nomeDiaSemana, nomeMes } from '@/lib/format';
import { chaveDia } from '@/lib/rules';

/** "hoje" e "amanhã" no lugar do dia da semana. */
function relativo(d: Date): string | null {
  const hoje = new Date();
  if (chaveDia(d) === chaveDia(hoje)) return 'hoje';
  const am = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1);
  return chaveDia(d) === chaveDia(am) ? 'amanhã' : null;
}

/** Faixa de dias. Escolhido: esmeralda tingido com a borda acesa; os outros, vidro grafite. */
export function DatePickerStrip({ dias, selecionado, onSelect, bloqueados = new Set() }: { dias: Date[]; selecionado: Date | null; onSelect: (d: Date) => void; bloqueados?: Set<string> }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
      {dias.map((d) => {
        const k = chaveDia(d);
        const sel = !!selecionado && chaveDia(selecionado) === k;
        const off = bloqueados.has(k);
        const rel = relativo(d);
        return (
          <Tap key={k} disabled={off} onPress={() => { Haptics.selectionAsync().catch(() => {}); onSelect(d); }} scaleTo={0.94}
            accessibilityRole="button" accessibilityLabel={`${d.getDate()} de ${nomeMes(d)}`} accessibilityState={{ selected: sel, disabled: off }}
            style={{
              width: 62, paddingVertical: 12, borderRadius: radius.md, alignItems: 'center', borderWidth: 1, opacity: off ? 0.35 : 1,
              backgroundColor: sel ? selecao.fundo : glass.fill,
              borderColor: sel ? selecao.borda : glass.border,
              borderTopColor: sel ? selecao.bordaTopo : glass.highlight,
            }}>
            <Text style={{ color: sel ? selecao.texto : rel ? colors.textPrimary : colors.textSecondary, fontFamily: rel || sel ? fonts.semi : fonts.medium, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' }}>{rel ?? nomeDiaSemana(d)}</Text>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.5, marginVertical: 2 }}>{d.getDate()}</Text>
            <Text style={{ color: sel ? selecao.texto : colors.textMuted, fontFamily: fonts.medium, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' }}>{nomeMes(d)}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}
