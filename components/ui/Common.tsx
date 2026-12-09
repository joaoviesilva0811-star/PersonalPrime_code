import React, { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet, Text, TextInput, View, ViewStyle, PanResponder, LayoutChangeEvent } from 'react-native';
import { Marca } from '@/components/brand/Marca';
import { Icon, type IconName } from '@/components/ui/Icon';
import { semContorno } from '@/components/ui/Input';
import * as Haptics from 'expo-haptics';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { Glass, Sheen } from '@/components/ui/Glass';
import { LinearGradient } from 'expo-linear-gradient';
import { accents, alpha, colors, fonts, glass, gradients, radius } from '@/theme/colors';
import { iniciais } from '@/lib/format';
import { senhaForte } from '@/lib/rules';
import type { AgendamentoStatus } from '@/types';

export function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.h1}>{children}</Text>
      {!!sub && <Text style={styles.sub}>{sub}</Text>}
    </View>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{children}</Text>
      {right}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  return <Glass style={[styles.card, style]} onPress={onPress}>{children}</Glass>;
}

const CORES_AVATAR = [accents.verde, accents.agua, accents.branco];
/** Cor estável por nome: cada pessoa tem sempre a mesma cor nas iniciais. */
export function corDoNome(nome: string) {
  let h = 0;
  for (let i = 0; i < nome.length; i++) h = (h * 31 + nome.charCodeAt(i)) >>> 0;
  return CORES_AVATAR[h % CORES_AVATAR.length];
}

export function Avatar({ uri, nome, size = 48 }: { uri?: string | null; nome: string; size?: number }) {
  const [erro, setErro] = useState(false);
  const s = { width: size, height: size, borderRadius: Math.round(size * 0.3) };
  if (!uri || erro) {
    const cor = corDoNome(nome);
    return (
      <View style={[s, styles.avatarFallback, { backgroundColor: alpha(cor, 0.1), borderColor: alpha(cor, 0.3), borderTopColor: alpha(cor, 0.5) }]}>
        <Sheen radius={s.borderRadius - 1} tint={cor} />
        <Text style={{ color: cor, fontFamily: fonts.semi, fontSize: size * 0.34, letterSpacing: 0.4 }}>{iniciais(nome)}</Text>
      </View>
    );
  }
  return <Image source={{ uri }} style={[s, { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: glass.highlight }]} contentFit="cover" transition={250} cachePolicy="memory-disk" onError={() => setErro(true)} />;
}

export function Badge({ label, color = colors.primary, icon }: { label: string; color?: string; icon?: IconName }) {
  return (
    <View style={[styles.badge, { backgroundColor: alpha(color, 0.12), borderColor: alpha(color, 0.3) }]}>
      {icon && <Icon name={icon} size={11} color={color} style={{ marginRight: 4 }} />}
      <Text style={[styles.badgeTxt, { color }]}>{label}</Text>
    </View>
  );
}

export const STATUS_INFO: Record<AgendamentoStatus, { label: string; color: string }> = {
  pendente_pagamento: { label: 'Aguardando pagamento', color: accents.prata },
  aguardando_grupo: { label: 'Grupo se formando', color: accents.agua },
  confirmado: { label: 'Confirmado', color: accents.agua },
  em_andamento: { label: 'Em andamento', color: accents.verde },
  concluido: { label: 'Concluído', color: accents.verde },
  nao_compareceu: { label: 'Falta registrada', color: accents.perigo },
  cancelado_aluno: { label: 'Cancelado', color: accents.perigo },
  cancelado_personal: { label: 'Cancelado pelo personal', color: accents.perigo },
  expirado: { label: 'Expirado', color: accents.prata },
  nao_realizado: { label: 'Não realizado', color: accents.prata },
};
export function StatusBadge({ status }: { status: AgendamentoStatus }) {
  const i = STATUS_INFO[status];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {(status === 'em_andamento' || status === 'aguardando_grupo') && <PulseDot size={8} color={status === 'aguardando_grupo' ? accents.agua : undefined} />}
      <Badge label={i.label} color={i.color} />
    </View>
  );
}

export function Chip({ label, active, onPress, color, icon }: { label: string; active?: boolean; onPress?: () => void; color?: string; icon?: IconName }) {
  // ativo: menta (ou a cor pedida) com texto escuro; inativo: vidro
  const fundo = color ?? colors.mint;
  const c = color ?? colors.primary;
  return (
    <Tap onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress?.(); }} scaleTo={0.93} style={[styles.chip, { flexDirection: 'row', alignItems: 'center' }, active && { backgroundColor: fundo, borderColor: fundo }]} accessibilityRole="button" accessibilityState={{ selected: !!active }}>
      {icon && <Icon name={icon} size={14} color={active ? colors.onPrimary : c} style={{ marginRight: 6 }} />}
      <Text style={[styles.chipTxt, active && { color: colors.onPrimary, fontFamily: fonts.semi }]}>{label}</Text>
    </Tap>
  );
}

export function StarRating({ value, size = 14, count, numero = true }: { value: number; size?: number; count?: number; /** false quando a nota já aparece grande ao lado */ numero?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ width: size, height: size }}>
          <Icon name="star" size={size} color={colors.textMuted} strokeWidth={1.6} />
          {value >= i - 0.5 && (
            <View style={{ position: 'absolute', left: 0, top: 0, height: size, width: value >= i ? size : size / 2, overflow: 'hidden' }}>
              <Icon name="star" size={size} color={colors.star} fill strokeWidth={1.6} />
            </View>
          )}
        </View>
      ))}
      {numero && <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: size - 1, marginLeft: 6 }}>{value.toFixed(1)}</Text>}
      {count !== undefined && <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: size - 2, marginLeft: 4 }}>({count})</Text>}
    </View>
  );
}

/** Toque ou arraste sobre as estrelas para avaliar. */
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const w = useRef(1);
  const last = useRef(value);
  const set = (x: number) => {
    const n = Math.min(5, Math.max(1, Math.ceil((x / w.current) * 5)));
    if (n !== last.current) { last.current = n; Haptics.selectionAsync().catch(() => {}); onChange(n); }
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => set(e.nativeEvent.locationX),
      onPanResponderMove: (e) => set(e.nativeEvent.locationX),
    }),
  ).current;
  return (
    <View onLayout={(e: LayoutChangeEvent) => { w.current = e.nativeEvent.layout.width; }} {...pan.panHandlers} style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' }} accessibilityRole="adjustable" accessibilityLabel={`Nota ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} pointerEvents="none"><Icon name="star" size={46} color={value >= i ? colors.star : colors.textMuted} fill={value >= i} strokeWidth={1.6} /></View>
      ))}
    </View>
  );
}

export function InlineAlert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'warning' | 'info'; children: React.ReactNode }) {
  const c = kind === 'error' ? colors.error : kind === 'success' ? colors.primary : kind === 'info' ? colors.info : colors.warning;
  const icon = kind === 'error' ? 'alert-circle' : kind === 'success' ? 'check-circle' : kind === 'info' ? 'info' : 'alert-triangle';
  return (
    <View style={[styles.alert, { backgroundColor: alpha(c, 0.07), borderColor: alpha(c, 0.26), borderTopColor: alpha(c, 0.4) }]} accessibilityRole="alert">
      <Icon name={icon} size={18} color={c} style={{ marginRight: 10, marginTop: 1 }} />
      <Text style={{ color: c, fontFamily: fonts.medium, fontSize: 13, flex: 1, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

export function Empty({ icon, title, text, children }: { icon?: IconName; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
      <View style={styles.emptyIcon}>
        <Sheen radius={21} tint={colors.primary} />
        {icon ? <Icon name={icon} size={30} color={colors.mint} /> : <Marca altura={38} />}
      </View>
      <Text style={[styles.h2, { textAlign: 'center' }]}>{title}</Text>
      {!!text && <Text style={[styles.sub, { textAlign: 'center', marginTop: 6 }]}>{text}</Text>}
      {children ? <View style={{ marginTop: 18, alignSelf: 'stretch' }}>{children}</View> : null}
    </View>
  );
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <Sheen radius={27} forca={0.8} />
        <View style={styles.grabber} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <Text style={styles.h2}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Fechar"><Icon name="x" size={22} color={colors.textSecondary} /></Pressable>
        </View>
        {children}
      </View>
    </Modal>
  );
}

export function StepIndicator({ total, atual, labels }: { total: number; atual: number; labels?: string[] }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          i <= atual
            ? <LinearGradient key={i} colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.step} />
            : <View key={i} style={styles.step} />
        ))}
      </View>
      {labels && <Text style={[styles.sub, { marginTop: 8 }]}>Passo {atual + 1} de {total} · <Text style={{ color: colors.mint }}>{labels[atual]}</Text></Text>}
    </View>
  );
}

export function PasswordStrengthMeter({ senha }: { senha: string }) {
  const r = senhaForte(senha);
  const cor = r.score <= 1 ? colors.error : r.score <= 3 ? colors.warning : colors.primary;
  const txt = senha.length === 0 ? '' : r.score <= 1 ? 'Fraca' : r.score <= 3 ? 'Média' : 'Forte';
  const req = [['8+ caracteres', r.tamanho], ['Maiúscula', r.maiuscula], ['Número', r.numero], ['Símbolo', r.especial]] as const;
  return (
    <View style={{ marginTop: -6, marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 6 }}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.step, { height: 4 }, i < r.score && { backgroundColor: cor }]} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {req.map(([l, ok]) => (
          <Text key={l} style={{ color: ok ? colors.primary : colors.textMuted, fontFamily: fonts.medium, fontSize: 11 }}>{ok ? '+' : '-'} {l}</Text>
        ))}
        {!!txt && <Text style={{ color: cor, fontFamily: fonts.semi, fontSize: 11 }}>{txt}</Text>}
      </View>
    </View>
  );
}

export function OtpInput({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  const ref = useRef<React.ElementRef<typeof TextInput>>(null);
  useEffect(() => { setTimeout(() => ref.current?.focus(), 300); }, []);
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 20 }}>
      {Array.from({ length }, (_, i) => (
        <View key={i} style={[styles.otp, !!value[i] && { borderColor: alpha(colors.primary, 0.4) }, i === value.length && { borderColor: colors.primary, backgroundColor: alpha(colors.primary, 0.07) }]}>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 24 }}>{value[i] ?? ''}</Text>
        </View>
      ))}
      <TextInput ref={ref} value={value} onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))} keyboardType="number-pad" maxLength={length} style={styles.hidden} textContentType="oneTimeCode" autoComplete="sms-otp" />
    </Pressable>
  );
}

export function TagInput({ tags, onChange, sugestoes = [] }: { tags: string[]; onChange: (t: string[]) => void; sugestoes?: string[] }) {
  const [txt, setTxt] = useState('');
  const add = (t: string) => {
    const v = t.trim();
    if (v && !tags.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...tags, v]);
    setTxt('');
  };
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[styles.sub, { marginBottom: 6, marginLeft: 4, fontSize: 12 }]}>Especialidades</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {tags.map((t) => (
          <Pressable key={t} onPress={() => onChange(tags.filter((x) => x !== t))} style={[styles.chip, styles.chipOn, { flexDirection: 'row', alignItems: 'center' }]}>
            <Text style={[styles.chipTxt, { color: colors.onPrimary, fontFamily: fonts.semi }]}>{t}</Text>
            <Icon name="x" size={12} color={colors.onPrimary} style={{ marginLeft: 6 }} />
          </Pressable>
        ))}
      </View>
      <View style={styles.tagBox}>
        <TextInput value={txt} onChangeText={setTxt} onSubmitEditing={() => add(txt)} placeholder="Adicionar e tocar em OK" placeholderTextColor={colors.textMuted} style={{ flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, paddingVertical: 12, ...semContorno }} returnKeyType="done" />
        <Pressable onPress={() => add(txt)} hitSlop={10}><Icon name="plus-circle" size={22} color={colors.primary} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {sugestoes.filter((s) => !tags.includes(s)).slice(0, 6).map((s) => <Chip key={s} label={`+ ${s}`} onPress={() => add(s)} />)}
      </View>
    </View>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode }) {
  return (
    <Pressable onPress={() => onChange(!checked)} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.cb, checked && { backgroundColor: colors.primary, borderColor: colors.primary }]}>{checked && <Icon name="check" size={14} color={colors.onPrimary} />}</View>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ icon, label, value, color }: { icon: IconName; label: string; value: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
      <View style={styles.rowIcon}><Icon name={icon} size={16} color={colors.mint} /></View>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, flex: 1 }}>{label}</Text>
      <Text style={{ color: color ?? colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>{value}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  h1: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.9 },
  h2: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, letterSpacing: -0.3 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 },
  section: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, letterSpacing: -0.35 },
  card: { borderRadius: radius.lg, padding: 16 },
  avatarFallback: { backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, alignSelf: 'flex-start' },
  badgeTxt: { fontFamily: fonts.semi, fontSize: 11, letterSpacing: 0.2 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.13)' },
  chipOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  chipTxt: { color: '#C9D4CE', fontFamily: fonts.medium, fontSize: 13 },
  alert: { flexDirection: 'row', padding: 13, borderRadius: radius.md, borderWidth: 1, marginBottom: 14 },
  emptyIcon: { width: 70, height: 70, borderRadius: 22, borderWidth: 1, borderColor: alpha(colors.primary, 0.3), borderTopColor: alpha(colors.primary, 0.5), backgroundColor: alpha(colors.primary, 0.08), alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,3,2,0.7)' },
  sheet: { backgroundColor: colors.surfaceSolid, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 34, borderWidth: 1, borderBottomWidth: 0, borderColor: glass.border, borderTopColor: glass.highlight, maxHeight: '88%' },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', alignSelf: 'center', marginBottom: 14 },
  step: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)' },
  otp: { width: 46, height: 58, borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.13)', backgroundColor: glass.fill, alignItems: 'center', justifyContent: 'center' },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  tagBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.035)', borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14 },
  cb: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  rowIcon: { width: 32, height: 32, borderRadius: 11, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
});
