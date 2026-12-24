import React from 'react';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Pulso, useRespiro } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { alvo } from '@/lib/alvos';
import { alpha, base3d, colors, fonts, glass, gradients, selecao, sombra } from '@/theme/colors';

export interface TabDef { name: string; title: string; icon: IconName }

/**
 * Botão redondo no meio da barra, a ação principal de cada lado do app. Com `name`, abre uma aba;
 * com `onPress`, faz a ação ali mesmo. `aceso` pinta de esmeralda e `pulsar` solta as ondas.
 */
export interface Centro {
  title: string; icon: IconName; name?: string; onPress?: () => void; aceso: boolean; pulsar: boolean; rotulo?: string;
  /** Aba que já tem a sua própria chamada pulsando: nela o botão do meio fica quieto. */
  quietoEm?: string;
}

const RAIO = 24;
const ALTURA = 66;
/** Quanto o botão do meio passa da borda de cima da barra. */
const SALTO = 24;
const REDONDO = 58;

function TabIcon({ name, color, focused }: { name: IconName; color: string; focused: boolean }) {
  const a = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(focused ? 1.06 : 1, { damping: 12, stiffness: 220 }) }] }));
  const pill = useAnimatedStyle(() => ({ opacity: withSpring(focused ? 1 : 0), transform: [{ scaleX: withSpring(focused ? 1 : 0.5, { damping: 14 }) }] }));
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 52, height: 30 }}>
      <Animated.View style={[styles.pill, pill]}>
        <LinearGradient colors={['rgba(151,239,197,0.18)', 'rgba(61,214,140,0.08)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 15 }]} />
      </Animated.View>
      <Animated.View style={a}><Icon name={name} size={20} color={color} strokeWidth={focused ? 2.3 : 1.9} /></Animated.View>
    </View>
  );
}

function BotaoCentro({ c, focado, quieto, onPress }: { c: Centro; focado: boolean; quieto: boolean; onPress: () => void }) {
  const dedo = useSharedValue(0);
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: dedo.value * 4 }] }));
  const chama = c.pulsar && !focado && !quieto;
  const respiro = useRespiro(chama, 0.045);
  return (
    <Pressable
      ref={alvo('tab-centro')}
      onPress={onPress}
      onPressIn={() => { dedo.value = withTiming(1, { duration: 70 }); }}
      onPressOut={() => { dedo.value = withSpring(0, { damping: 13, stiffness: 300 }); }}
      style={styles.centro}
      accessibilityRole={c.name ? 'tab' : 'button'}
      accessibilityState={c.name ? { selected: focado } : undefined}
      accessibilityLabel={c.rotulo ?? c.title}
    >
      <Animated.View style={respiro}>
        {focado && <View pointerEvents="none" style={styles.redondoFoco} />}
        <Pulso raio={REDONDO} alcance={15} forca={0.5} ligado={chama} style={{ width: REDONDO, height: REDONDO + 4 }}>
          <View style={[styles.redondoBase, { backgroundColor: c.aceso ? base3d.verde : base3d.grafite }, Platform.OS === 'android' ? { elevation: 10, shadowColor: c.aceso ? '#2ED18A' : '#000000' } : c.aceso ? sombra.acao : sombra.cartao]}>
            <Animated.View style={[styles.redondo, face]}>
              <LinearGradient colors={c.aceso ? gradients.botao : ['#36413D', '#212926']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
              <LinearGradient pointerEvents="none" colors={[c.aceso ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.redondoLuz} />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.redondoBorda, c.aceso ? null : { borderColor: 'rgba(61,214,140,0.45)', borderTopColor: selecao.bordaTopo }]} />
              {/* a View mantém o ícone por cima das camadas de luz também na web */}
              <View><Icon name={c.icon} size={27} color={c.aceso ? colors.onPrimary : colors.mint} strokeWidth={2.4} /></View>
            </Animated.View>
          </View>
        </Pulso>
      </Animated.View>
      <Text style={[styles.rotulo, styles.rotuloCentro, { color: focado || c.aceso ? colors.mint : colors.textSecondary }]} numberOfLines={1}>{c.title}</Text>
    </Pressable>
  );
}

/** Barra própria: cápsula grafite flutuando sobre o fundo, com o botão da ação principal no meio. */
function Barra({ state, emitter, navigateToTab, insets, tabs, centro }: BottomTabBarProps & { tabs: TabDef[]; centro?: Centro }) {
  const atual = state.routes[state.index]?.name;
  const ir = (nome: string) => {
    const r = state.routes.find((x) => x.name === nome);
    if (!r) return;
    const ev = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
    if (atual !== nome && !ev.defaultPrevented) { Haptics.selectionAsync().catch(() => {}); navigateToTab(r.key); }
  };
  const meio = Math.ceil(tabs.length / 2);
  const aba = (t: TabDef) => {
    const on = atual === t.name;
    const cor = on ? colors.mint : colors.textSecondary;
    return (
      <Pressable key={t.name} ref={alvo(`tab-${t.name}`)} onPress={() => ir(t.name)} style={styles.aba} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.title}>
        <TabIcon name={t.icon} color={cor} focused={on} />
        <Text style={[styles.rotulo, { color: cor }]} numberOfLines={1}>{t.title}</Text>
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={{ marginTop: -SALTO, paddingTop: SALTO, paddingHorizontal: 14, paddingBottom: Math.max(insets.bottom, Platform.OS === 'web' ? 12 : 10) }}>
      {/* o conteúdo some aos poucos sob a barra, em vez de bater numa linha */}
      <LinearGradient pointerEvents="none" colors={[alpha(colors.background, 0), alpha(colors.background, 0.9), colors.background]} locations={[0, 0.7, 1]} style={styles.some} />
      <View style={styles.barra} accessibilityRole="tablist">
        <View pointerEvents="none" style={styles.fundo}><Sheen radius={RAIO - 1} forca={0.9} /></View>
        {tabs.slice(0, meio).map(aba)}
        {centro && (
          <BotaoCentro c={centro} focado={!!centro.name && atual === centro.name} quieto={!!centro.quietoEm && atual === centro.quietoEm} onPress={() => {
            if (centro.name) return ir(centro.name);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            centro.onPress?.();
          }} />
        )}
        {tabs.slice(meio).map(aba)}
      </View>
    </View>
  );
}

export function AppTabs({ tabs, centro }: { tabs: TabDef[]; centro?: Centro }) {
  const telas = centro?.name ? [...tabs.slice(0, Math.ceil(tabs.length / 2)), { name: centro.name, title: centro.title }, ...tabs.slice(Math.ceil(tabs.length / 2))] : tabs;
  return (
    <Tabs
      tabBar={(p) => <Barra {...p} tabs={tabs} centro={centro} />}
      screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: colors.background } }}
    >
      {telas.map((t) => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  barra: { height: ALTURA, flexDirection: 'row', alignItems: 'stretch', paddingHorizontal: 4 },
  aba: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  // altura de linha folgada: as pernas de "g" e "p" não são cortadas
  rotulo: { fontFamily: fonts.semi, fontSize: 11, lineHeight: 16, letterSpacing: 0.1, textAlign: 'center' },
  centro: { width: 82, marginTop: -SALTO, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 9 },
  rotuloCentro: { marginTop: 5 },
  redondoFoco: { position: 'absolute', top: -5, left: -5, right: -5, bottom: -5, borderRadius: REDONDO, borderWidth: 2, borderColor: 'rgba(61,214,140,0.45)' },
  some: { position: 'absolute', left: 0, right: 0, top: 0, height: SALTO + 14 },
  redondoBase: { width: REDONDO, height: REDONDO + 4, borderRadius: REDONDO },
  redondo: { width: REDONDO, height: REDONDO, borderRadius: REDONDO / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  redondoLuz: { position: 'absolute', top: 2, left: 8, right: 8, height: 26, borderRadius: 26 },
  redondoBorda: { borderRadius: REDONDO / 2, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.16)', borderTopColor: 'rgba(255,255,255,0.75)' },
  pill: { position: 'absolute', width: 52, height: 30, borderRadius: 15, borderWidth: 1, borderColor: 'rgba(61,214,140,0.34)', borderTopColor: selecao.bordaTopo, overflow: 'hidden' },
  fundo: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: RAIO,
    backgroundColor: 'rgba(17,22,20,0.98)',
    borderWidth: 1,
    borderColor: glass.border,
    borderTopColor: 'rgba(255,255,255,0.18)',
    ...(Platform.OS === 'android' ? { elevation: 8 } : sombra.flutuante),
  },
});
