import React from 'react';
import { Modal, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { create } from 'zustand';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Sheen, Veu } from '@/components/ui/Glass';
import { alpha, colors, fonts, glass, radius, sombra, tipo } from '@/theme/colors';

interface Pedido {
  titulo: string;
  texto?: string;
  icone?: IconName;
  /** Texto do botão principal. */
  confirmar: string;
  /** Texto do botão secundário; sem ele, a janela só informa. */
  cancelar?: string;
  perigo?: boolean;
  resolver: (ok: boolean) => void;
}

const useDialogo = create<{ pedido: Pedido | null }>(() => ({ pedido: null }));

/**
 * Janela de confirmação com o visual do app (no lugar do alerta do sistema, que não aparece na
 * web). Resolve `true` quando a pessoa confirma.
 */
export function confirmar(o: { titulo: string; texto?: string; icone?: IconName; confirmar?: string; cancelar?: string; perigo?: boolean }): Promise<boolean> {
  return new Promise((resolver) => {
    useDialogo.getState().pedido?.resolver(false);
    useDialogo.setState({ pedido: { confirmar: 'Confirmar', cancelar: 'Cancelar', ...o, resolver } });
  });
}

/** Aviso com um botão só. */
export function avisar(titulo: string, texto?: string, icone: IconName = 'info'): Promise<void> {
  return confirmar({ titulo, texto, icone, confirmar: 'Entendi', cancelar: undefined }).then(() => undefined);
}

/** Fica uma vez na raiz do app e mostra o pedido da vez. */
export function DialogoHost() {
  const pedido = useDialogo((s) => s.pedido);
  if (!pedido) return null;
  const fechar = (ok: boolean) => { useDialogo.setState({ pedido: null }); pedido.resolver(ok); };
  const cor = pedido.perigo ? colors.error : colors.primary;
  const icone = pedido.icone ?? (pedido.perigo ? 'alert-triangle' : 'check-circle');
  return (
    <Modal visible transparent animationType="none" onRequestClose={() => fechar(false)} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(180)} style={styles.fundo}>
        <Veu onPress={pedido.cancelar ? () => fechar(false) : undefined} />
        <Animated.View entering={ZoomIn.springify().damping(20).stiffness(260)} style={[styles.caixa, Platform.OS !== 'android' && sombra.flutuante]} accessibilityViewIsModal accessibilityRole="alert">
          <Sheen radius={radius.xl - 1} forca={0.8} />
          <View style={[styles.icone, { backgroundColor: alpha(cor, 0.1), borderColor: alpha(cor, 0.26), borderTopColor: alpha(cor, 0.42) }]}>
            <Icon name={icone} size={26} color={pedido.perigo ? cor : colors.mint} />
          </View>
          <Text style={styles.titulo}>{pedido.titulo}</Text>
          {pedido.texto ? <Text style={styles.texto}>{pedido.texto}</Text> : null}
          <View style={{ gap: 8, marginTop: 24, alignSelf: 'stretch' }}>
            <Button title={pedido.confirmar} onPress={() => fechar(true)} variant={pedido.perigo ? 'destructive' : 'primary'} />
            {pedido.cancelar ? <Button title={pedido.cancelar} variant="ghost" onPress={() => fechar(false)} /> : null}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// ── aviso rápido ──
const useToast = create<{ t: { id: number; texto: string; icone: IconName } | null }>(() => ({ t: null }));
let conta = 0;
let relogio: ReturnType<typeof setTimeout> | undefined;

/** Confirmação curta no alto da tela, onde quer que a rolagem esteja. Some sozinha e não pede toque. */
export function toast(texto: string, icone: IconName = 'check-circle') {
  clearTimeout(relogio);
  if (icone === 'check-circle') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  useToast.setState({ t: { id: ++conta, texto, icone } });
  relogio = setTimeout(() => useToast.setState({ t: null }), 2200 + texto.length * 35);
}

export function ToastHost() {
  const t = useToast((s) => s.t);
  const insets = useSafeAreaInsets();
  if (!t) return null;
  return (
    <Animated.View key={t.id} pointerEvents="none" entering={FadeInUp.duration(260)} exiting={FadeOut.duration(200)} style={[styles.toast, Platform.OS !== 'android' && sombra.flutuante, { top: insets.top + 14 }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Icon name={t.icone} size={18} color={t.icone === 'alert-triangle' ? '#FF8388' : colors.mint} />
      <Text style={styles.toastT}>{t.texto}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', alignSelf: 'center', zIndex: 60, maxWidth: '90%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 13, borderRadius: 24, backgroundColor: '#1F2926', borderWidth: 1, borderColor: alpha(colors.primary, 0.34), borderTopColor: alpha(colors.mint, 0.5) },
  toastT: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, flexShrink: 1 },
  fundo: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  caixa: { width: '100%', maxWidth: 360, backgroundColor: colors.surfaceSolid, borderRadius: radius.xl, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.16)', padding: 24, paddingBottom: 16, alignItems: 'center' },
  icone: { width: 56, height: 56, borderRadius: radius.lg - 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  titulo: { color: colors.textPrimary, ...tipo.h2, textAlign: 'center' },
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
});
