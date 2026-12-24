import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_500Medium, Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora';
import { Montserrat_800ExtraBold, Montserrat_800ExtraBold_Italic } from '@expo-google-fonts/montserrat';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { DialogoHost, ToastHost } from '@/components/ui/Dialogo';
import { TutorialHost } from '@/components/tutorial/TutorialHost';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({ Sora_300Light, Sora_400Regular, Sora_500Medium, Sora_600SemiBold, Sora_700Bold, Montserrat_800ExtraBold, Montserrat_800ExtraBold_Italic });
  const init = useAuth((s) => s.init);
  const loading = useAuth((s) => s.loading);
  const recuperando = useAuth((s) => s.recuperando);
  const user = useAuth((s) => s.user);
  const segs = useSegments();
  // guarda global: sem contrato aceito, só login, contrato e documentos legais
  useEffect(() => {
    if (!user || user.contratoAceitoEm) return;
    const livre = ['contrato', 'legal', '(auth)'].includes(String(segs[0] ?? ''));
    if (!livre) router.replace('/contrato');
  }, [user, segs]);

  useEffect(() => { init(); }, [init]);
  useEffect(() => { if (loaded && !loading) SplashScreen.hideAsync().catch(() => {}); }, [loaded, loading]);

  useEffect(() => { if (recuperando) router.replace('/(auth)/nova-senha'); }, [recuperando]);

  if (!loaded || loading) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'fade', animationDuration: 260, gestureEnabled: true }}>
          <Stack.Screen name="boas-vindas" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="contrato" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="guia" options={{ animation: 'slide_from_bottom', animationDuration: 320 }} />
          <Stack.Screen name="legal/index" options={{ animation: 'slide_from_bottom', animationDuration: 320 }} />
          <Stack.Screen name="legal/[doc]" options={{ animation: 'slide_from_bottom', animationDuration: 320, presentation: 'card' }} />
          <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right', animationDuration: 300 }} />
          <Stack.Screen name="treino/[id]" options={{ animation: 'slide_from_bottom', animationDuration: 340 }} />
        </Stack>
        <TutorialHost />
        <ToastHost />
        <DialogoHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
