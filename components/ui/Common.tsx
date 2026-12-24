import React, { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ViewStyle, PanResponder, LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, SlideInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Marca } from '@/components/brand/Marca';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { Icon, type IconName } from '@/components/ui/Icon';
import { semContorno } from '@/components/ui/Input';
import * as Haptics from 'expo-haptics';
import { Pop, PulseDot, Tap } from '@/components/ui/Motion';
import { Glass, Sheen, Veu } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, glass, poco, radius, selecao, sombra, tipo } from '@/theme/colors';
import { iniciais, nota1 } from '@/lib/format';
import { senhaForte } from '@/lib/rules';
import type { AgendamentoStatus } from '@/types';

/** Título de tela. Com `objeto`, o objeto 3D do assunto fica ao lado e entra com um salto. */
export function Title({ children, sub, objeto }: { children: React.ReactNode; sub?: string; objeto?: Objeto }) {
  const texto = (
    <>
      <Text style={styles.h1} accessibilityRole="header">{children}</Text>
      {!!sub && <Text style={[styles.sub, { marginTop: objeto ? 6 : 4 }]}>{sub}</Text>}
    </>
  );
  if (!objeto) return <View style={{ marginBottom: 20 }}>{texto}</View>;
  return (
    <View style={styles.tituloObj}>
      <View style={{ flex: 1 }}>{texto}</View>
      <Pop key={objeto} style={{ marginLeft: 6, marginRight: -6 }}><Objeto3D nome={objeto} size={112} flutua luz={0.2} /></Pop>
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

/** Fundos das iniciais, do esmeralda ao grafite: quem não tem foto ainda assim tem presença. */
const FUNDOS_AVATAR = [
  { fundo: ['#1F6B4B', '#0D3426'], letra: '#C9F8E0' },
  { fundo: ['#1D6660', '#0C312E'], letra: '#C4F2EC' },
  { fundo: ['#46554F', '#1E2724'], letra: '#EDF3F0' },
  { fundo: ['#2F7F5E', '#123B2B'], letra: '#D6FBE8' },
] as const;
/** Fundo estável por nome: cada pessoa tem sempre o mesmo. */
function fundoDoNome(nome: string) {
  let h = 0;
  for (let i = 0; i < nome.length; i++) h = (h * 31 + nome.charCodeAt(i)) >>> 0;
  return FUNDOS_AVATAR[h % FUNDOS_AVATAR.length];
}

export function Avatar({ uri, nome, size = 48 }: { uri?: string | null; nome: string; size?: number }) {
  const [erro, setErro] = useState(false);
  const s = { width: size, height: size, borderRadius: Math.round(size * 0.3) };
  if (!uri || erro) {
    const t = fundoDoNome(nome);
    return (
      <LinearGradient colors={t.fundo} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[s, styles.avatarFallback]}>
        <Text style={{ color: t.letra, fontFamily: fonts.semi, fontSize: size * 0.36, letterSpacing: 0.2 }}>{iniciais(nome)}</Text>
      </LinearGradient>
    );
  }
  return <Image source={{ uri }} style={[s, { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: glass.highlight }]} contentFit="cover" transition={250} cachePolicy="memory-disk" onError={() => setErro(true)} />;
}

export function Badge({ label, color = colors.primary, icon }: { label: string; color?: string; icon?: IconName }) {
  // texto em tom mais claro que a cor, para ler bem sobre o fundo tingido
  const txt = color === colors.primary || color === accents.verde ? colors.mint : color;
  return (
    <View style={[styles.badge, { backgroundColor: alpha(color, 0.1), borderColor: alpha(color, 0.26) }]}>
      {icon && <Icon name={icon} size={11} color={txt} style={{ marginRight: 5 }} />}
      <Text style={[styles.badgeTxt, { color: txt }]} numberOfLines={1}>{label}</Text>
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

/**
 * Filtro ou opção curta. Escolhido: esmeralda tingido (ou a cor pedida), sem bloco sólido.
 * Livre: vidro grafite.
 */
export function Chip({ label, active, onPress, color, icon }: { label: string; active?: boolean; onPress?: () => void; color?: string; icon?: IconName }) {
  const c = color && color !== colors.primary && color !== accents.verde ? color : null;
  const on = active
    ? c
      ? { backgroundColor: alpha(c, 0.12), borderColor: alpha(c, 0.45), borderTopColor: alpha(c, 0.6) }
      : { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo }
    : null;
  const txt = active ? (c ?? selecao.texto) : '#C9D1CD';
  return (
    <Tap onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress?.(); }} scaleTo={0.94} style={[styles.chip, on]} accessibilityRole="button" accessibilityState={{ selected: !!active }}>
      {icon && <Icon name={icon} size={14} color={active ? txt : (color === accents.verde || color === colors.primary ? colors.mint : colors.textSecondary)} style={{ marginRight: 6 }} />}
      <Text style={[styles.chipTxt, { color: txt }, active && { fontFamily: fonts.semi }]}>{label}</Text>
    </Tap>
  );
}

export function StarRating({ value, size = 14, count, numero = true }: { value: number; size?: number; count?: number; /** false quando a nota já aparece grande ao lado */ numero?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ width: size, height: size }}>
          <Icon name="star" size={size} color={colors.textDisabled} strokeWidth={1.6} />
          {value >= i - 0.5 && (
            <View style={{ position: 'absolute', left: 0, top: 0, height: size, width: value >= i ? size : size / 2, overflow: 'hidden' }}>
              <Icon name="star" size={size} color={colors.star} fill strokeWidth={1.6} />
            </View>
          )}
        </View>
      ))}
      {numero && <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: Math.max(12, size - 1), marginLeft: 6 }}>{nota1(value)}</Text>}
      {count !== undefined && <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: Math.max(12, size - 2), marginLeft: 4 }}>({count})</Text>}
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
        <View key={i} pointerEvents="none"><Icon name="star" size={46} color={value >= i ? colors.star : colors.textDisabled} fill={value >= i} strokeWidth={1.6} /></View>
      ))}
    </View>
  );
}

/**
 * Aviso dentro da tela: faixa grafite com uma borda lateral na cor do tipo e o ícone. O texto
 * fica claro, para ler bem; a cor só marca o tipo.
 */
export function InlineAlert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'warning' | 'info'; children: React.ReactNode }) {
  const c = kind === 'error' ? colors.error : kind === 'success' ? colors.primary : kind === 'info' ? colors.textSecondary : colors.warning;
  const icon = kind === 'error' ? 'alert-circle' : kind === 'success' ? 'check-circle' : kind === 'info' ? 'info' : 'alert-triangle';
  return (
    <Animated.View entering={FadeIn.duration(200)} style={[styles.alert, { backgroundColor: alpha(kind === 'warning' || kind === 'info' ? '#FFFFFF' : c, kind === 'warning' || kind === 'info' ? 0.045 : 0.07), borderColor: alpha(c, 0.2), borderLeftColor: c }]} accessibilityRole="alert">
      <Icon name={icon} size={18} color={kind === 'success' ? colors.mint : c} style={{ marginRight: 10, marginTop: 1 }} />
      <Text style={{ color: kind === 'error' ? '#FFD2D3' : colors.textPrimary, fontFamily: fonts.medium, fontSize: 13, flex: 1, lineHeight: 19 }}>{children}</Text>
    </Animated.View>
  );
}

/**
 * Estado vazio: o objeto 3D do assunto (ou, em avisos de erro, um ícone), título, texto curto e,
 * quando houver, a ação que resolve.
 */
export function Empty({ icon, objeto, title, text, children }: { icon?: IconName; objeto?: Objeto; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(260)} style={{ alignItems: 'center', paddingVertical: objeto ? 28 : 40, paddingHorizontal: 24 }}>
      {objeto ? <Objeto3D nome={objeto} size={136} flutua luz={0.16} style={{ marginBottom: 14 }} /> : (
        <View style={styles.emptyAneis}>
          <View style={[styles.emptyAnel, { width: 132, height: 132, borderRadius: 66, opacity: 0.5 }]} />
          <View style={[styles.emptyAnel, { width: 100, height: 100, borderRadius: 50 }]} />
          <View style={styles.emptyIcon}>
            <Sheen radius={radius.lg - 1} />
            {icon ? <Icon name={icon} size={28} color={colors.textSecondary} /> : <Marca altura={36} />}
          </View>
        </View>
      )}
      <Text style={[styles.h3, { textAlign: 'center' }]}>{title}</Text>
      {!!text && <Text style={[styles.sub, { textAlign: 'center', marginTop: 6, maxWidth: 320 }]}>{text}</Text>}
      {children ? <View style={{ marginTop: 20, alignSelf: 'stretch' }}>{children}</View> : null}
    </Animated.View>
  );
}

/** Voltar padrão de todas as telas internas: círculo de vidro com a seta. */
export function BotaoVoltar({ onPress, rotulo = 'Voltar', style }: { onPress?: () => void; rotulo?: string; style?: ViewStyle }) {
  return (
    <Tap
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
      hitSlop={8} scaleTo={0.9} style={[styles.voltar, style]}
      accessibilityRole="button" accessibilityLabel={rotulo}
    >
      <Icon name="arrow-left" size={20} color={colors.textPrimary} />
    </Tap>
  );
}

/** Topo das telas internas: voltar, título curto no centro e um espaço (ou ação) à direita. */
export function TopoTela({ titulo, onVoltar, direita }: { titulo?: string; onVoltar?: () => void; direita?: React.ReactNode }) {
  return (
    <View style={styles.topo}>
      <BotaoVoltar onPress={onVoltar} />
      {!!titulo && <Text style={styles.topoT} numberOfLines={1}>{titulo}</Text>}
      {direita ?? <View style={{ width: 42 }} />}
    </View>
  );
}

/** Carregando uma tela inteira: um indicador discreto com o que está vindo. */
export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <Animated.View entering={FadeIn.delay(120).duration(260)} style={{ alignItems: 'center', paddingVertical: 64 }} accessibilityRole="progressbar" accessibilityLabel={texto}>
      <View style={styles.carregandoCaixa}>
        <Sheen radius={radius.md - 1} />
        <ActivityIndicator color={colors.mint} />
      </View>
      <Text style={[styles.sub, { marginTop: 12, fontSize: 13 }]}>{texto}</Text>
    </Animated.View>
  );
}

/**
 * Folha que sobe de baixo: véu que escurece e desfoca de leve a tela atrás, grafite opaco com a
 * borda de cima acesa, alça, título e conteúdo que rola quando passa da altura.
 */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const android = Platform.OS === 'android';
  return (
    <Modal visible={visible} transparent animationType={android ? 'slide' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Veu onPress={onClose} />
        <Animated.View entering={android ? undefined : SlideInDown.springify().damping(22).stiffness(210)} style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 14 }, !android && sombra.flutuante]}>
          <Sheen radius={radius.sheet - 1} forca={0.7} />
          <View style={styles.grabber} />
          <View style={styles.sheetTopo}>
            <Text style={[styles.h2, { flex: 1 }]} numberOfLines={2}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12} style={styles.fechar} accessibilityRole="button" accessibilityLabel="Fechar"><Icon name="x" size={18} color={colors.textSecondary} /></Pressable>
          </View>
          <ScrollView style={styles.sheetRolagem} contentContainerStyle={styles.sheetConteudo} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * Abas internas de uma tela (extrato/saques, próximos/histórico): trilho grafite e um indicador
 * mais claro que desliza até a aba escolhida.
 */
export function Segmentos<T extends string>({ opcoes, valor, onChange, style }: { opcoes: { id: T; label: string }[]; valor: T; onChange: (v: T) => void; style?: ViewStyle }) {
  const [w, setW] = useState(0);
  const i = Math.max(0, opcoes.findIndex((o) => o.id === valor));
  const larg = w > 0 ? (w - 8) / opcoes.length : 0;
  const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(i * larg, { damping: 20, stiffness: 240 }); }, [i, larg, x]);
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={[styles.segTrilho, style]} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityRole="tablist">
      {larg > 0 && <Animated.View pointerEvents="none" style={[styles.segInd, { width: larg }, ind]} />}
      {opcoes.map((o) => {
        const on = o.id === valor;
        return (
          <Pressable key={o.id} onPress={() => { if (!on) { Haptics.selectionAsync().catch(() => {}); onChange(o.id); } }} style={styles.seg} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={o.label}>
            <Text style={[styles.segT, on && styles.segTOn]} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Interruptor só visual: trilho grafite que acende em esmeralda e bolinha que desliza. O toque e
 * a acessibilidade (papel "switch") ficam com a linha inteira que o contém.
 */
export function Chave({ on }: { on: boolean }) {
  const x = useSharedValue(on ? 18 : 0);
  useEffect(() => { x.value = withSpring(on ? 18 : 0, { damping: 18, stiffness: 260 }); }, [on, x]);
  const bola = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={[styles.chave, on && styles.chaveOn]} pointerEvents="none">
      <Animated.View style={[styles.chaveBola, on && styles.chaveBolaOn, bola]} />
    </View>
  );
}

/**
 * Cores dos interruptores nativos: trilho grafite que acende na cor dada e bolinha branca.
 * activeThumbColor vale só na prévia web, que senão pinta a bolinha ligada de verde-azulado.
 */
export const coresDaChave = (ligado: string = colors.primary) => ({
  trackColor: { true: ligado, false: colors.borderStrong },
  thumbColor: '#FFFFFF',
  ios_backgroundColor: colors.borderStrong,
  ...({ activeThumbColor: '#FFFFFF' } as object),
});

export function StepIndicator({ total, atual, labels }: { total: number; atual: number; labels?: string[] }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.step, i < atual && { backgroundColor: alpha(colors.primary, 0.55) }, i === atual && { backgroundColor: colors.primary }]} />
        ))}
      </View>
      {labels && <Text style={[styles.sub, { marginTop: 8, fontSize: 13 }]}>Passo {atual + 1} de {total} · <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>{labels[atual]}</Text></Text>}
    </View>
  );
}

export function PasswordStrengthMeter({ senha }: { senha: string }) {
  const r = senhaForte(senha);
  const cor = r.score <= 1 ? colors.error : r.score <= 3 ? colors.warning : colors.primary;
  const txt = senha.length === 0 ? '' : r.score <= 1 ? 'Fraca' : r.score <= 3 ? 'Média' : 'Forte';
  const req = [['8+ caracteres', r.tamanho], ['Maiúscula', r.maiuscula], ['Número', r.numero], ['Símbolo', r.especial]] as const;
  return (
    <View style={{ marginTop: -6, marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 8 }}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.step, { height: 4 }, i < r.score && { backgroundColor: cor }]} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {req.map(([l, ok]) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name={ok ? 'check' : 'minus'} size={11} color={ok ? colors.mint : colors.textMuted} strokeWidth={2.4} />
            <Text style={{ color: ok ? colors.textPrimary : colors.textMuted, fontFamily: fonts.medium, fontSize: 12 }}>{l}</Text>
          </View>
        ))}
        {!!txt && <Text style={{ color: cor === colors.primary ? colors.mint : cor, fontFamily: fonts.semi, fontSize: 12 }}>{txt}</Text>}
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
        <View key={i} style={[styles.otp, !!value[i] && { borderColor: 'rgba(255,255,255,0.16)' }, i === value.length && { borderColor: alpha(colors.primary, 0.7), borderBottomColor: colors.primary, backgroundColor: 'rgba(0,0,0,0.34)' }]}>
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
    <View style={{ marginBottom: 16 }}>
      <Text style={[styles.sub, { marginBottom: 8, marginLeft: 2, fontSize: 12.5, fontFamily: fonts.medium }]}>Especialidades</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {tags.map((t) => (
          <Tap key={t} onPress={() => onChange(tags.filter((x) => x !== t))} scaleTo={0.94} style={[styles.chip, styles.chipOn]} accessibilityRole="button" accessibilityLabel={`Remover ${t}`}>
            <Text style={[styles.chipTxt, { color: selecao.texto, fontFamily: fonts.semi }]}>{t}</Text>
            <Icon name="x" size={12} color={selecao.texto} style={{ marginLeft: 6 }} />
          </Tap>
        ))}
      </View>
      <View style={styles.tagBox}>
        <TextInput value={txt} onChangeText={setTxt} onSubmitEditing={() => add(txt)} placeholder="Adicionar e tocar em OK" placeholderTextColor={colors.textMuted} selectionColor={colors.primary} style={{ flex: 1, color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 14, ...semContorno }} returnKeyType="done" />
        <Pressable onPress={() => add(txt)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Adicionar especialidade"><Icon name="plus-circle" size={22} color={colors.mint} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {sugestoes.filter((s) => !tags.includes(s)).slice(0, 6).map((s) => <Chip key={s} label={`+ ${s}`} onPress={() => add(s)} />)}
      </View>
    </View>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode }) {
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(!checked); }} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.cb, checked && { backgroundColor: colors.primary, borderColor: colors.primary }]}>{checked && <Icon name="check" size={14} color={colors.onPrimary} strokeWidth={2.6} />}</View>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ icon, label, value, color }: { icon: IconName; label: string; value: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
      <View style={styles.rowIcon}><Icon name={icon} size={16} color={colors.textSecondary} /></View>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, flex: 1 }}>{label}</Text>
      <Text style={{ color: color ?? colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>{value}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  voltar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, minHeight: 42 },
  topoT: { flex: 1, textAlign: 'center', color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, letterSpacing: -0.1, marginHorizontal: 8 },
  tituloObj: { flexDirection: 'row', alignItems: 'center', minHeight: 112, marginBottom: 20 },
  h1: { color: colors.textPrimary, ...tipo.h1 },
  h2: { color: colors.textPrimary, ...tipo.h2 },
  h3: { color: colors.textPrimary, ...tipo.h3 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 28, marginBottom: 12 },
  section: { color: colors.textPrimary, ...tipo.h3 },
  card: { borderRadius: radius.lg, padding: 16 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: 'rgba(255,255,255,0.3)' },
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, alignSelf: 'flex-start' },
  badgeTxt: { fontFamily: fonts.semi, fontSize: 11.5, letterSpacing: 0.15 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  chipOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  chipTxt: { color: '#C9D1CD', fontFamily: fonts.medium, fontSize: 13 },
  alert: { flexDirection: 'row', padding: 14, borderRadius: radius.md, borderWidth: 1, borderLeftWidth: 3, marginBottom: 14 },
  emptyAneis: { width: 132, height: 132, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  emptyAnel: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  emptyIcon: { width: 68, height: 68, borderRadius: radius.lg, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  carregandoCaixa: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  sheet: { backgroundColor: colors.surfaceSolid, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: 20, paddingTop: 10, borderWidth: 1, borderBottomWidth: 0, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.16)', maxHeight: '90%' },
  sheetTopo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  grabber: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 14 },
  // a rolagem corta o que passa dela: vai até as bordas da folha para o brilho dos botões caber
  sheetRolagem: { flexGrow: 0, flexShrink: 1, marginHorizontal: -20, marginTop: -8, marginBottom: -14 },
  sheetConteudo: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  fechar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border },
  step: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)' },
  chave: { width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  chaveOn: { backgroundColor: colors.primary, borderColor: 'rgba(255,255,255,0.18)' },
  chaveBola: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.textSecondary },
  chaveBolaOn: { backgroundColor: '#FFFFFF' },
  segTrilho: { flexDirection: 'row', padding: 4, borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.24)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', borderBottomColor: 'rgba(255,255,255,0.1)' },
  segInd: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.sm, backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderTopColor: 'rgba(255,255,255,0.2)' },
  seg: { flex: 1, height: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  segT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13.5 },
  segTOn: { color: colors.textPrimary, fontFamily: fonts.semi },
  otp: { width: 46, height: 58, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', ...poco },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
  tagBox: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, paddingHorizontal: 16, minHeight: 54, ...poco, backgroundColor: 'rgba(0,0,0,0.26)' },
  cb: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.22)', marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  rowIcon: { width: 32, height: 32, borderRadius: radius.sm - 2, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
});
