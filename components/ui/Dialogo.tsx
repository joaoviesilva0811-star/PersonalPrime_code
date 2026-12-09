import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { create } from 'zustand';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Sheen } from '@/components/ui/Glass';
import { alpha, colors, fonts, glass, radius } from '@/theme/colors';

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
      <Animated.View entering={FadeIn.duration(160)} style={styles.fundo}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => pedido.cancelar && fechar(false)} accessibilityLabel="Fechar" />
        <Animated.View entering={ZoomIn.springify().damping(18).stiffness(260)} style={styles.caixa} accessibilityViewIsModal accessibilityRole="alert">
          <Sheen radius={radius.xl - 1} />
          <View style={[styles.icone, { backgroundColor: alpha(cor, 0.1), borderColor: alpha(cor, 0.3), borderTopColor: alpha(cor, 0.5) }]}>
            <Sheen radius={18} tint={cor} />
            <Icon name={icone} size={26} color={cor} />
          </View>
          <Text style={styles.titulo}>{pedido.titulo}</Text>
          {pedido.texto ? <Text style={styles.texto}>{pedido.texto}</Text> : null}
          <View style={{ gap: 10, marginTop: 22, alignSelf: 'stretch' }}>
            <Button title={pedido.confirmar} onPress={() => fechar(true)} color={pedido.perigo ? colors.error : undefined} />
            {pedido.cancelar ? <Button title={pedido.cancelar} variant="ghost" onPress={() => fechar(false)} /> : null}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: 'rgba(0,3,2,0.74)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  caixa: { width: '100%', maxWidth: 360, backgroundColor: colors.surfaceSolid, borderRadius: radius.xl, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, padding: 24, alignItems: 'center' },
  icone: { width: 60, height: 60, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.5, textAlign: 'center' },
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
});
