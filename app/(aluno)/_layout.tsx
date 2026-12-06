import { Redirect, Stack } from 'expo-router';
import { colors } from '@/theme/colors';
import { useAuth } from '@/store/authStore';

export default function AlunoLayout() {
  const user = useAuth((s) => s.user);
  if (!user) return <Redirect href="/(auth)/login" />;
  if (!user.contratoAceitoEm) return <Redirect href="/contrato" />;
  if (user.role !== 'aluno') return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, animation: 'slide_from_right', animationDuration: 300, gestureEnabled: true, fullScreenGestureEnabled: true }} />;
}
