import React from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheen } from '@/components/ui/Glass';
import { alpha, colors, fonts, glass } from '@/theme/colors';

export interface TabDef { name: string; title: string; icon: IconName }

const RAIO = 24;

function TabIcon({ name, color, focused }: { name: IconName; color: import("react-native").ColorValue; focused: boolean }) {
  const a = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(focused ? 1.06 : 1, { damping: 12, stiffness: 220 }) }] }));
  const pill = useAnimatedStyle(() => ({ opacity: withSpring(focused ? 1 : 0), transform: [{ scaleX: withSpring(focused ? 1 : 0.5, { damping: 14 }) }] }));
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 54, height: 32 }}>
      <Animated.View style={[styles.pill, pill]}>
        <LinearGradient colors={[alpha(colors.primary, 0.3), alpha(colors.aqua, 0.16)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 16 }]} />
      </Animated.View>
      <Animated.View style={a}><Icon name={name} size={20} color={color as string} strokeWidth={focused ? 2.2 : 1.9} /></Animated.View>
    </View>
  );
}

/** Fundo da barra: uma cápsula de vidro flutuando sobre o fundo. */
function FundoBarra() {
  return (
    <View pointerEvents="none" style={styles.fundo}>
      <Sheen radius={RAIO - 1} forca={0.9} />
    </View>
  );
}

export function AppTabs({ tabs }: { tabs: TabDef[] }) {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        tabBarActiveTintColor: colors.mint,
        tabBarInactiveTintColor: '#66756D',
        tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 10.5, marginTop: 1, letterSpacing: 0.1 },
        tabBarStyle: {
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
          height: 66,
          paddingTop: 7,
          paddingBottom: 8,
          marginHorizontal: 14,
          marginBottom: Math.max(insets.bottom, Platform.OS === 'web' ? 12 : 10),
          borderRadius: RAIO,
        },
        tabBarBackground: () => <FundoBarra />,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, focused }) => <TabIcon name={t.icon} color={color} focused={focused} /> }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: { position: 'absolute', width: 54, height: 32, borderRadius: 16, borderWidth: 1, borderColor: alpha(colors.primary, 0.32), borderTopColor: alpha(colors.mint, 0.45), overflow: 'hidden' },
  fundo: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: RAIO,
    backgroundColor: 'rgba(14,22,18,0.97)',
    borderWidth: 1,
    borderColor: glass.border,
    borderTopColor: glass.highlight,
    ...(Platform.OS === 'android' ? {} : { shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } }),
  },
});
