import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Pulso, useRespiro, Varredura } from '@/components/ui/Motion';
import { Icon, type IconName } from '@/components/ui/Icon';
import { alpha, base3d, colors, fonts, gradients, radius, sobreSolido, sombra } from '@/theme/colors';

/**
 * Botões com volume: uma face com luz no alto, apoiada numa base mais escura. No toque, a face
 * afunda na base. A mesma laca dos objetos 3D do app.
 *
 * - primary: a ação principal da tela (esmeralda). Um por tela. Com `icon="arrow-right"`, a seta
 *   vai num disco escuro à direita.
 * - secondary: alternativa à principal (grafite, ícone menta).
 * - ghost: ação terciária, só texto (voltar, manter, desbloquear).
 * - danger: entrada para algo destrutivo ou urgente (grafite avermelhado).
 * - destructive: a confirmação final de algo destrutivo (vermelho sólido).
 *
 * `pulsar` chama para a ação que a pessoa deveria fazer agora: ondas saindo do botão, um respiro
 * leve e um brilho que passa. Só um por tela, e só enquanto a ação ainda não foi feita.
 */
interface Props {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'destructive';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: ViewStyle;
  small?: boolean;
  /** Cor própria: no primário vira um bloco dessa cor; no secundário, colore o texto e o ícone. */
  color?: string;
  pulsar?: boolean;
}

interface Pele { face: readonly [string, string, ...string[]]; base: string; topo: string; borda: string; texto: string; icone: string; luz: number }

const PELES = {
  primary: { face: gradients.botao, base: base3d.verde, topo: 'rgba(255,255,255,0.72)', borda: 'rgba(255,255,255,0.14)', texto: colors.onPrimary, icone: colors.onPrimary, luz: 0.26 },
  secondary: { face: ['#313B37', '#212926'], base: base3d.grafite, topo: 'rgba(255,255,255,0.26)', borda: 'rgba(255,255,255,0.1)', texto: colors.textPrimary, icone: colors.mint, luz: 0.05 },
  danger: { face: ['#43211F', '#2C1415'], base: base3d.perigoEscuro, topo: 'rgba(255,138,142,0.45)', borda: alpha(colors.error, 0.24), texto: '#FFA9AB', icone: '#FF8388', luz: 0.04 },
  destructive: { face: ['#FF6E72', '#E2454B', '#C9323A'], base: base3d.perigo, topo: 'rgba(255,255,255,0.55)', borda: 'rgba(255,255,255,0.14)', texto: colors.white, icone: colors.white, luz: 0.18 },
  claro: { face: ['#FFFFFF', '#EDF3F0', '#D9E2DD'], base: base3d.claro, topo: '#FFFFFF', borda: 'rgba(255,255,255,0.5)', texto: sobreSolido.forte, icone: sobreSolido.forte, luz: 0.3 },
  desligado: { face: ['#1C2220', '#181D1B'], base: base3d.grafite, topo: 'rgba(255,255,255,0.09)', borda: 'rgba(255,255,255,0.06)', texto: colors.textMuted, icone: colors.textMuted, luz: 0 },
} satisfies Record<string, Pele>;

/** Hex claro o bastante para pedir texto escuro por cima. */
function claro(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

function peleDe(v: NonNullable<Props['variant']>, color: string | undefined, desligado: boolean): Pele {
  if (desligado) return PELES.desligado;
  if (v === 'primary' && color && color !== colors.primary && color !== colors.mint) {
    if (claro(color)) return PELES.claro;
    return { ...PELES.destructive, face: [color, color], base: '#0A0E0C' };
  }
  if (v === 'secondary' && color && color !== colors.white && color !== colors.textPrimary) return { ...PELES.secondary, texto: color, icone: color };
  return PELES[v === 'ghost' ? 'secondary' : v];
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small, color, pulsar }: Props) {
  const off = disabled || loading;
  // o vermelho como cor própria do primário é uma confirmação destrutiva
  const v = variant === 'primary' && color === colors.error ? 'destructive' : variant;
  const desligado = !!disabled && !loading;
  const pele = peleDe(v, color, desligado && v !== 'ghost');
  const h = small ? 40 : 54;
  const base = small ? 3 : 4;
  const raio = radius.pill;
  const chama = !!pulsar && !off;

  const dedo = useSharedValue(0);
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: dedo.value * base }] }));
  const respiro = useRespiro(chama);
  const [toque, setToque] = useState(false);
  const desce = () => { dedo.value = withTiming(1, { duration: 70 }); if (v === 'ghost') setToque(true); };
  const sobe = () => { dedo.value = withSpring(0, { damping: 13, stiffness: 300 }); if (v === 'ghost') setToque(false); };
  const press = () => {
    if (off) return;
    Haptics.impactAsync(v === 'destructive' || chama ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };
  const toqueProps = {
    accessibilityRole: 'button' as const,
    accessibilityLabel: title,
    accessibilityState: { disabled: !!off, busy: !!loading },
    onPress: press,
    onPressIn: off ? undefined : desce,
    onPressOut: off ? undefined : sobe,
  };
  const letra = small ? styles.txtP : styles.txt;

  if (v === 'ghost') {
    const cor = desligado ? colors.textMuted : '#C9D3CE';
    return (
      <Pressable {...toqueProps} style={[styles.fantasma, { height: small ? 40 : 50, borderRadius: raio, opacity: desligado ? 0.6 : 1 }, toque && { backgroundColor: 'rgba(255,255,255,0.07)' }, style]}>
        {loading ? <ActivityIndicator color={cor} /> : (
          <>
            {icon && <Icon name={icon} size={small ? 15 : 17} color={cor} style={{ marginRight: 7 }} />}
            <Text style={[letra, { color: cor, fontFamily: fonts.semi, flexShrink: 1 }]} numberOfLines={1}>{title}</Text>
          </>
        )}
      </Pressable>
    );
  }

  // a seta vai num disco à direita; os outros ícones ficam ao lado do texto
  const disco = icon === 'arrow-right' && !loading;
  const dD = small ? 26 : 38;
  const longo = title.length > 19; // sem o espaço que centraliza: o texto usa toda a largura até o disco
  const conteudo = loading ? <ActivityIndicator color={pele.texto} /> : disco ? (
    <>
      {!longo && <View style={{ width: dD }} />}
      <Text style={[letra, styles.meio, { color: pele.texto }, title.length > 23 && !small && styles.txtLongo]} numberOfLines={1}>{title}</Text>
      <View style={[styles.disco, { width: dD, height: dD, borderRadius: dD / 2, backgroundColor: v === 'primary' && !desligado ? 'rgba(2,24,14,0.92)' : 'rgba(255,255,255,0.09)' }]}>
        <Icon name="arrow-right" size={small ? 14 : 19} color={desligado ? colors.textMuted : v === 'primary' ? '#7DF5BE' : pele.icone} strokeWidth={2.4} />
      </View>
    </>
  ) : (
    <>
      {icon && <Icon name={icon} size={small ? 16 : 19} color={pele.icone} strokeWidth={2.1} style={{ marginRight: small ? 7 : 9 }} />}
      <Text style={[letra, { color: pele.texto, flexShrink: 1 }]} numberOfLines={1}>{title}</Text>
    </>
  );

  const botao = (
    <Pressable {...toqueProps} style={[{ height: h + base, borderRadius: raio, backgroundColor: pele.base }, v === 'primary' && pele === PELES.primary && (Platform.OS === 'android' ? styles.luzAndroid : sombra.acao)]}>
      <Animated.View style={[{ height: h, borderRadius: raio, overflow: 'hidden' }, face]}>
        <LinearGradient colors={pele.face} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        {pele.luz > 0 && (
          <LinearGradient pointerEvents="none" colors={[`rgba(255,255,255,${pele.luz})`, 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[styles.luz, { height: h * 0.46, borderRadius: raio }]} />
        )}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: raio, borderWidth: 1, borderColor: pele.borda, borderTopColor: pele.topo }]} />
        {v === 'primary' && !off && !small && <Varredura raio={raio} repetir={chama} forca={pele === PELES.claro ? 0.7 : 0.42} />}
        <View style={[styles.linha, { paddingLeft: disco ? (small ? 7 : 8) : small ? 16 : 22, paddingRight: disco ? (small ? 7 : 8) : small ? 16 : 22 }]}>{conteudo}</View>
      </Animated.View>
    </Pressable>
  );

  return (
    <View style={style}>
      {chama ? (
        <Animated.View style={respiro}>
          <Pulso raio={raio} alcance={small ? 8 : 13}>{botao}</Pulso>
        </Animated.View>
      ) : botao}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  luz: { position: 'absolute', top: 2, left: 10, right: 10 },
  meio: { flex: 1, textAlign: 'center', marginHorizontal: 8 },
  disco: { alignItems: 'center', justifyContent: 'center' },
  fantasma: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  luzAndroid: { elevation: 7, shadowColor: '#2ED18A' },
  txt: { fontFamily: fonts.bold, fontSize: 16, letterSpacing: -0.2 },
  txtLongo: { fontSize: 15, letterSpacing: -0.3, marginHorizontal: 5 },
  txtP: { fontFamily: fonts.bold, fontSize: 13.5, letterSpacing: -0.1 },
});
