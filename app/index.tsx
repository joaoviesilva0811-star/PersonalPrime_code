import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/store/authStore';
import { introVista } from '@/lib/intro';
import { conviteGuardado } from '@/lib/convitePendente';
import { colors } from '@/theme/colors';

export default function Index() {
  const user = useAuth((s) => s.user);
  const [intro, setIntro] = useState<boolean | null>(null);
  useEffect(() => { if (!user) introVista().then(setIntro); }, [user]);

  if (!user) {
    if (intro === null) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
    return <Redirect href={intro ? '/(auth)/login' : '/boas-vindas'} />;
  }
  if (!user.contratoAceitoEm) return <Redirect href="/contrato" />;
  const convite = user.role === 'aluno' ? conviteGuardado() : null;
  if (convite) return <Redirect href={`/convite/${convite}`} />;
  return <Redirect href={user.role === 'aluno' ? '/(aluno)/(tabs)/busca' : '/(personal)/(tabs)/dashboard'} />;
}
