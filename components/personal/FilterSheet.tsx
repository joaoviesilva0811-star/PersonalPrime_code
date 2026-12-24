import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts, glass, kicker, tipo } from '@/theme/colors';
import { Chip, coresDaChave, Segmentos, Sheet } from '@/components/ui/Common';
import { Icon } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { Button } from '@/components/ui/Button';
import { ESPECIALIDADES } from '@/lib/modalidades';
import { brl , nota1 } from '@/lib/format';
import type { Filtros } from '@/types';

export const FILTROS_PADRAO: Filtros = { busca: '', especialidade: null, precoMax: 300, distanciaMaxKm: 50, notaMin: 0, apenasDisponiveis: false, ordem: 'distancia' };

function Stepper({ label, value, fmt, step, min, max, onChange }: { label: string; value: number; fmt: (v: number) => string; step: number; min: number; max: number; onChange: (v: number) => void }) {
  const b = (t: string, d: number) => {
    const limite = d < 0 ? value <= min : value >= max;
    return (
      <Tap onPress={() => { if (!limite) Haptics.selectionAsync().catch(() => {}); onChange(Math.min(max, Math.max(min, +(value + d).toFixed(1)))); }} scaleTo={0.9} hitSlop={6} style={[st.passo, limite && st.passoFim]} accessibilityRole="button" accessibilityLabel={`${label} ${t}`} accessibilityState={{ disabled: limite }}>
        <Icon name={d < 0 ? 'minus' : 'plus'} size={16} color={limite ? colors.textDisabled : colors.textPrimary} />
      </Tap>
    );
  };
  return (
    <View style={st.linha}>
      <Text style={st.rot}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {b('−', -step)}
        <Text style={st.valor}>{fmt(value)}</Text>
        {b('+', step)}
      </View>
    </View>
  );
}

export function FilterSheet({ visible, onClose, filtros, onChange }: { visible: boolean; onClose: () => void; filtros: Filtros; onChange: (f: Filtros) => void }) {
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => onChange({ ...filtros, [k]: v });
  return (
    <Sheet visible={visible} onClose={onClose} title="Filtros">
      <Text style={st.secao}>Ordenar por</Text>
      <Segmentos<Filtros['ordem']>
        opcoes={[{ id: 'distancia', label: 'Distância' }, { id: 'preco', label: 'Menor preço' }, { id: 'avaliacao', label: 'Avaliação' }]}
        valor={filtros.ordem}
        onChange={(v) => set('ordem', v)}
        style={{ marginBottom: 22 }}
      />
      <Text style={st.secao}>Especialidade</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
        <Chip label="Todas" active={!filtros.especialidade} onPress={() => set('especialidade', null)} />
        {ESPECIALIDADES.slice(0, 8).map((e) => <Chip key={e} label={e} active={filtros.especialidade === e} onPress={() => set('especialidade', e)} />)}
      </View>
      <Text style={st.secao}>Limites</Text>
      <Stepper label="Preço máximo" value={filtros.precoMax} fmt={brl} step={20} min={40} max={400} onChange={(v) => set('precoMax', v)} />
      <Stepper label="Distância máxima" value={filtros.distanciaMaxKm} fmt={(v) => `${v} km`} step={5} min={5} max={100} onChange={(v) => set('distanciaMaxKm', v)} />
      <Stepper label="Avaliação mínima" value={filtros.notaMin} fmt={(v) => (v === 0 ? 'Todas' : `${nota1(v)} ou mais`)} step={0.5} min={0} max={5} onChange={(v) => set('notaMin', v)} />
      <View style={[st.linha, { marginBottom: 22, borderBottomWidth: 0 }]}>
        <Text style={st.rot}>Apenas disponíveis agora</Text>
        <Switch value={filtros.apenasDisponiveis} onValueChange={(v) => set('apenasDisponiveis', v)} {...coresDaChave()} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Limpar" variant="secondary" onPress={() => onChange({ ...FILTROS_PADRAO, busca: filtros.busca })} style={{ flex: 1 }} />
        <Button title="Aplicar" onPress={onClose} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  secao: { ...kicker, color: colors.textSecondary, marginBottom: 10 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rot: { color: colors.textPrimary, ...tipo.corpoP, flexShrink: 1, paddingRight: 8 },
  valor: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, minWidth: 92, textAlign: 'center', fontVariant: ['tabular-nums'] },
  passo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  passoFim: { backgroundColor: 'transparent', borderTopColor: glass.border },
});
