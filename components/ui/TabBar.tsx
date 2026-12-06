import React from 'react';
import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { colors, fonts } from '@/theme/colors';

export interface TabDef { name: string; title: string; icon: keyof typeof Feather.glyphMap }

function TabIcon({ name, color, focused }: { name: keyof typeof Feather.glyphMap; color: import("react-native").ColorValue; focused: boolean }) {
  const a = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(focused ? 1.18 : 1, { damping: 9, stiffness: 220 }) }, { translateY: withSpring(focused ? -2 : 0) }] }));
  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View style={a}><Feather name={name} size={22} color={color as string} /></Animated.View>
      <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: focused ? colors.primary : 'transparent' }} />
    </View>
  );
}

export function AppTabs({ tabs }: { tabs: TabDef[] }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: Platform.OS === 'ios' ? 88 : 66, paddingTop: 6, paddingBottom: Platform.OS === 'ios' ? 28 : 8 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, focused }) => <TabIcon name={t.icon} color={color} focused={focused} /> }} />
      ))}
    </Tabs>
  );
}
