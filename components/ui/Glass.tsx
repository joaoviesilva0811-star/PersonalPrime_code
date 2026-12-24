import React from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Tap } from '@/components/ui/Motion';
import { Brilho } from '@/components/brand/LogoAnimada';
import { alpha, colors, glass, gradients, radius as raios, sombra } from '@/theme/colors';

const absoluto = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

/**
 * Brilho diagonal do vidro: luz fraca no canto de cima, sumindo até o meio.
 * Vai como primeiro filho de uma superfície (fica por baixo do conteúdo).
 */
export function Sheen({ radius = raios.lg - 1, tint, forca = 1 }: { radius?: number; tint?: string; forca?: number }) {
  const cores = tint
    ? ([alpha(tint, 0.1 * forca), alpha(tint, 0.02 * forca), alpha(tint, 0)] as const)
    : (['rgba(255,255,255,' + (0.06 * forca).toFixed(3) + ')', 'rgba(255,255,255,0.01)', 'rgba(255,255,255,0)'] as const);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={cores}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
    />
  );
}

interface GlassProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Cor que tinge o vidro (borda e brilho). Sem ela, o vidro é grafite neutro. */
  tint?: string;
  /** Vidro opaco, para o que fica por cima do conteúdo. */
  solid?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  scaleTo?: number;
}

/**
 * Superfície de vidro grafite: fundo translúcido, borda fina com a luz batendo no alto e um
 * brilho diagonal suave. É a base de cartões, blocos e listas do app.
 */
export function Glass({ children, style, tint, solid, onPress, accessibilityLabel, scaleTo = 0.985 }: GlassProps) {
  const r = (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? raios.lg;
  const base: ViewStyle = {
    borderRadius: raios.lg,
    backgroundColor: solid ? colors.surfaceSolid : glass.fill,
    borderWidth: 1,
    borderColor: tint ? alpha(tint, 0.2) : glass.border,
    borderTopColor: tint ? alpha(tint, 0.34) : glass.highlight,
  };
  const corpo = (
    <>
      <Sheen radius={Math.max(0, r - 1)} tint={tint} />
      {children}
    </>
  );
  if (!onPress) return <View style={[base, style]}>{corpo}</View>;
  return (
    <Tap onPress={onPress} scaleTo={scaleTo} style={[base, style]} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      {corpo}
    </Tap>
  );
}

/** Ícone dentro de um quadrado grafite (ações, linhas de detalhe, cabeçalhos de bloco). */
export function GlassIcon({ children, size = 40, tint, style }: { children: React.ReactNode; size?: number; tint?: string; style?: StyleProp<ViewStyle> }) {
  const r = Math.round(size * 0.3);
  return (
    <View
      style={[
        {
          width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center',
          backgroundColor: tint ? alpha(tint, 0.1) : glass.fillStrong,
          borderWidth: 1, borderColor: tint ? alpha(tint, 0.24) : glass.border,
          borderTopColor: tint ? alpha(tint, 0.38) : glass.highlight,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Vidro fosco para o que fica por cima do conteúdo (barra de abas, rodapés fixos, folhas):
 * desfoque moderado no iOS e na web; no Android, grafite quase opaco, sem custo de desempenho.
 * O véu grafite garante leitura sobre qualquer coisa que passe por trás.
 */
export function Fosco({ children, style, intensidade = 24, veu = 0.8, pointerEvents }: {
  children?: React.ReactNode; style?: StyleProp<ViewStyle>; intensidade?: number; veu?: number; pointerEvents?: 'none' | 'auto' | 'box-none' | 'box-only';
}) {
  const cor = `rgba(15,19,18,${Platform.OS === 'android' ? Math.max(veu, 0.96) : veu})`;
  if (Platform.OS === 'ios') {
    return (
      <View pointerEvents={pointerEvents} style={[{ overflow: 'hidden' }, style]}>
        <BlurView intensity={intensidade} tint="dark" style={absoluto} />
        <View pointerEvents="none" style={[absoluto, { backgroundColor: cor }]} />
        {children}
      </View>
    );
  }
  if (Platform.OS === 'web') {
    const filtro = `blur(${Math.round(intensidade * 0.7)}px) saturate(112%)`;
    const web = { backgroundColor: cor, backdropFilter: filtro, WebkitBackdropFilter: filtro } as unknown as ViewStyle;
    return <View pointerEvents={pointerEvents} style={[web, style]}>{children}</View>;
  }
  return <View pointerEvents={pointerEvents} style={[{ backgroundColor: cor }, style]}>{children}</View>;
}

/** Botão redondo de vidro fosco, para ficar sobre fotos e mapas (voltar, compartilhar, centralizar). */
export function BotaoFosco({ children, onPress, tamanho = 42, style, accessibilityLabel, disabled }: {
  children: React.ReactNode; onPress: () => void; tamanho?: number; style?: StyleProp<ViewStyle>; accessibilityLabel: string; disabled?: boolean;
}) {
  const r = tamanho / 2;
  return (
    <Tap onPress={onPress} disabled={disabled} scaleTo={0.9} hitSlop={6} style={[{ width: tamanho, height: tamanho, borderRadius: r }, style]} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      <Fosco intensidade={20} veu={0.5} style={[estiloFosco, { borderRadius: r }]}>{children}</Fosco>
    </Tap>
  );
}
const estiloFosco: ViewStyle = {
  flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderTopColor: 'rgba(255,255,255,0.3)',
};

/**
 * Véu atrás de folhas e janelas: escurece e desfoca de leve o que ficou atrás (iOS e web).
 * Toque nele para fechar, quando `onPress` vem.
 */
export function Veu({ onPress, accessibilityLabel = 'Fechar' }: { onPress?: () => void; accessibilityLabel?: string }) {
  const toque = onPress ? { onPress, accessibilityRole: 'button' as const, accessibilityLabel } : {};
  if (Platform.OS === 'ios') {
    return (
      <Pressable style={absoluto} {...toque}>
        <BlurView intensity={12} tint="dark" style={absoluto} />
        <View pointerEvents="none" style={[absoluto, { backgroundColor: colors.overlay }]} />
      </Pressable>
    );
  }
  if (Platform.OS === 'web') {
    const web = { backgroundColor: colors.overlay, backdropFilter: 'blur(5px)', WebkitBackdropFilter: 'blur(5px)' } as unknown as ViewStyle;
    return <Pressable style={[absoluto, web]} {...toque} />;
  }
  return <Pressable style={[absoluto, { backgroundColor: 'rgba(2,4,3,0.74)' }]} {...toque} />;
}

/**
 * Cartão de destaque (saldo, resumo do mês): grafite com profundidade, uma luz esmeralda
 * discreta no canto e a borda de cima acesa. Texto claro por cima.
 */
export function CartaoDestaque({ children, style, onPress, accessibilityLabel }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string;
}) {
  const r = (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? raios.xl;
  const base: StyleProp<ViewStyle> = [
    {
      borderRadius: raios.xl, padding: 18, overflow: 'hidden', borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.09)', borderTopColor: alpha(colors.mint, 0.3),
      backgroundColor: gradients.deep[1],
    },
    Platform.OS === 'android' ? null : sombra.cartao,
    style,
  ];
  const corpo = (
    <>
      <View pointerEvents="none" style={[absoluto, { borderRadius: r - 1, overflow: 'hidden' }]}>
        <LinearGradient colors={gradients.deep} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={absoluto} />
        <View style={{ position: 'absolute', top: -150, right: -130 }}><Brilho tamanho={320} forca={0.2} /></View>
      </View>
      <Sheen radius={r - 1} forca={0.9} />
      {children}
    </>
  );
  if (!onPress) return <View style={base}>{corpo}</View>;
  return <Tap onPress={onPress} scaleTo={0.985} style={base} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>{corpo}</Tap>;
}

/**
 * Cartão esmeralda: o convite mais forte da tela (primeira aula, Sinal Verde). Verde fundo com a luz
 * vindo do canto do objeto e um corte diagonal, eco da logo. O conteúdo pode sair pela borda.
 */
export function CartaoEsmeralda({ children, style, onPress, accessibilityLabel }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string;
}) {
  const r = (StyleSheet.flatten(style)?.borderRadius as number | undefined) ?? raios.sheet;
  const base: StyleProp<ViewStyle> = [
    { borderRadius: raios.sheet, padding: 20, borderWidth: 1, borderColor: 'rgba(151,239,197,0.2)', borderTopColor: 'rgba(170,250,212,0.5)', backgroundColor: '#0B2A1E' },
    Platform.OS === 'android' ? null : sombra.cartao,
    style,
  ];
  const corpo = (
    <>
      <View pointerEvents="none" style={[absoluto, { borderRadius: r - 1, overflow: 'hidden' }]}>
        <LinearGradient colors={['#0D3325', '#0F4631', '#15694A']} locations={[0, 0.5, 1]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={absoluto} />
        <LinearGradient colors={['rgba(151,239,197,0)', 'rgba(151,239,197,0.13)', 'rgba(151,239,197,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', top: -350, right: -30, width: 90, height: 1040, transform: [{ rotate: '34deg' }] }} />
        <View style={{ position: 'absolute', top: -110, right: -110 }}><Brilho tamanho={360} cor="#5BE8A8" forca={0.34} /></View>
      </View>
      {children}
    </>
  );
  if (!onPress) return <View style={base}>{corpo}</View>;
  return <Tap onPress={onPress} scaleTo={0.985} style={base} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>{corpo}</Tap>;
}
