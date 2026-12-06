import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, InlineAlert, SectionTitle } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivacidadeDados } from '@/components/legal/PrivacidadeDados';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { formatarTelefone, validarTelefoneBR } from '@/lib/rules';
import { hasBackend } from '@/lib/backend';

export default function PerfilAluno() {
  const { user, updateProfile, signOut } = useAuth();
  const [ne, setNe] = useState(user?.nome_emergencia ?? '');
  const [te, setTe] = useState(user?.telefone_emergencia ?? '');
  const [msg, setMsg] = useState<{ k: 'success' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const salvar = async () => {
    if (te && !validarTelefoneBR(te)) return setMsg({ k: 'error', t: 'Telefone do contato inválido.' });
    setBusy(true);
    try { await updateProfile({ nome_emergencia: ne, telefone_emergencia: te }); setMsg({ k: 'success', t: 'Contato de emergência salvo.' }); }
    catch (e: any) { setMsg({ k: 'error', t: e.message }); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginVertical: 12 }}>
        <Avatar uri={user.avatar_url} nome={user.nome} size={96} />
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 22, marginTop: 12 }}>{user.nome}</Text>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginBottom: 8 }}>{user.email}</Text>
        {user.telefoneVerificado ? <Badge label="Telefone verificado" icon="check-circle" /> : <Badge label="Telefone não verificado" color={colors.warning} icon="alert-triangle" />}
      </View>
      {!user.telefoneVerificado && <Button title="Verificar telefone agora" variant="secondary" icon="smartphone" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } })} style={{ marginBottom: 8 }} />}

      <SectionTitle>Contato de emergência</SectionTitle>
      <Card>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginBottom: 14, lineHeight: 20 }}>Se você acionar o SOS, esta pessoa recebe um SMS com sua localização.</Text>
        {msg && <InlineAlert kind={msg.k}>{msg.t}</InlineAlert>}
        <Input label="Nome" icon="heart" value={ne} onChangeText={setNe} />
        <Input label="Telefone" icon="phone-call" value={te} onChangeText={(t) => setTe(formatarTelefone(t))} keyboardType="phone-pad" />
        <Button title="Salvar" onPress={salvar} loading={busy} small />
      </Card>

      <PrivacidadeDados />
      <SectionTitle>Conta</SectionTitle>
      <Card style={{ marginBottom: 14 }}>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Ambiente</Text>
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, marginTop: 2 }}>{hasBackend ? 'Conectado ao Supabase' : 'Modo demo (dados em memória)'}</Text>
      </Card>
      <Button title="Sair" variant="danger" icon="log-out" onPress={() => Alert.alert('Sair', 'Deseja sair da sua conta?', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Sair', style: 'destructive', onPress: async () => { await signOut(); router.replace('/(auth)/login'); } }])} />
    </Screen>
  );
}
