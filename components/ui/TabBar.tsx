import React from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { colors, fonts } from '@/theme/colors';

export interface TabDef { name: string; title: string; icon: IconName }

function TabIcon({ name, color, focused }: { name: IconName; color: import("react-native").ColorValue; focused: boolean }) {
  const a = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(focused ? 1.08 : 1, { damping: 12, stiffness: 220 }) }] }));
  const pill = useAnimatedStyle(() => ({ opacity: withSpring(focused ? 1 : 0), transform: [{ scaleX: withSpring(focused ? 1 : 0.4, { damping: 14 }) }] }));
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: 56, height: 32 }}>
      <Animated.View style={[{ position: 'absolute', width: 56, height: 32, borderRadius: 16, backgroundColor: 'rgba(62,207,110,0.14)' }, pill]} />
      <Animated.View style={a}><Icon name={name} size={21} color={color as string} strokeWidth={focused ? 2.2 : 1.9} /></Animated.View>
    </View>
  );
}

export function AppTabs({ tabs }: { tabs: TabDef[] }) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade', tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 11, marginTop: 2 },
        tabBarStyle: { backgroundColor: '#050806', borderTopColor: colors.border, height: Platform.OS === 'ios' ? 92 : 76, paddingTop: 8, paddingBottom: Platform.OS === 'ios' ? 28 : 12 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, focused }) => <TabIcon name={t.icon} color={color} focused={focused} /> }} />
      ))}
    </Tabs>
  );
}
