import React from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { colors, fonts, glass } from '@/theme/colors';
import { Chip, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { ESPECIALIDADES } from '@/lib/modalidades';
import { brl } from '@/lib/format';
import type { Filtros } from '@/types';

export const FILTROS_PADRAO: Filtros = { busca: '', especialidade: null, precoMax: 300, distanciaMaxKm: 50, notaMin: 0, apenasDisponiveis: false, ordem: 'distancia' };

function Stepper({ label, value, fmt, step, min, max, onChange }: { label: string; value: number; fmt: (v: number) => string; step: number; min: number; max: number; onChange: (v: number) => void }) {
  const b = (t: string, d: number) => (
    <Pressable onPress={() => onChange(Math.min(max, Math.max(min, +(value + d).toFixed(1))))} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: glass.fillStrong, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight }} accessibilityLabel={`${label} ${t}`}>
      <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 18 }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {b('−', -step)}
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, minWidth: 70, textAlign: 'center' }}>{fmt(value)}</Text>
        {b('+', step)}
      </View>
    </View>
  );
}

export function FilterSheet({ visible, onClose, filtros, onChange }: { visible: boolean; onClose: () => void; filtros: Filtros; onChange: (f: Filtros) => void }) {
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => onChange({ ...filtros, [k]: v });
  return (
    <Sheet visible={visible} onClose={onClose} title="Filtros">
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.6, marginBottom: 10 }}>ORDENAR POR</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
        <Chip label="Distância" active={filtros.ordem === 'distancia'} onPress={() => set('ordem', 'distancia')} />
        <Chip label="Menor preço" active={filtros.ordem === 'preco'} onPress={() => set('ordem', 'preco')} />
        <Chip label="Avaliação" active={filtros.ordem === 'avaliacao'} onPress={() => set('ordem', 'avaliacao')} />
      </View>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.6, marginBottom: 10 }}>ESPECIALIDADE</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        <Chip label="Todas" active={!filtros.especialidade} onPress={() => set('especialidade', null)} />
        {ESPECIALIDADES.slice(0, 8).map((e) => <Chip key={e} label={e} active={filtros.especialidade === e} onPress={() => set('especialidade', e)} />)}
      </View>
      <Stepper label="Preço máximo" value={filtros.precoMax} fmt={brl} step={20} min={40} max={400} onChange={(v) => set('precoMax', v)} />
      <Stepper label="Distância máxima" value={filtros.distanciaMaxKm} fmt={(v) => `${v} km`} step={5} min={5} max={100} onChange={(v) => set('distanciaMaxKm', v)} />
      <Stepper label="Avaliação mínima" value={filtros.notaMin} fmt={(v) => (v === 0 ? 'Todas' : `${v.toFixed(1)}+ estrelas`)} step={0.5} min={0} max={5} onChange={(v) => set('notaMin', v)} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 14 }}>Apenas disponíveis agora</Text>
        <Switch value={filtros.apenasDisponiveis} onValueChange={(v) => set('apenasDisponiveis', v)} trackColor={{ true: colors.primary, false: colors.borderStrong }} thumbColor="#FFFFFF" />
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Limpar" variant="secondary" onPress={() => onChange({ ...FILTROS_PADRAO, busca: filtros.busca })} style={{ flex: 1 }} />
        <Button title="Aplicar" onPress={onClose} style={{ flex: 1 }} />
      </View>
    </Sheet>
  );
}
