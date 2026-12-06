import { Redirect } from 'expo-router';
import { useAuth } from '@/store/authStore';

export default function Index() {
  const user = useAuth((s) => s.user);
  if (!user) return <Redirect href="/(auth)/login" />;
  if (!user.contratoAceitoEm) return <Redirect href="/contrato" />;
  return <Redirect href={user.role === 'aluno' ? '/(aluno)/(tabs)/busca' : '/(personal)/(tabs)/dashboard'} />;
}
