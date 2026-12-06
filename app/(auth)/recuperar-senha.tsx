import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { InlineAlert, Title } from '@/components/ui/Common';
import { colors } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { validarEmail } from '@/lib/rules';

export default function RecuperarSenha() {
  const rec = useAuth((s) => s.recuperarSenha);
  const [email, setEmail] = useState('');
  const [ok, setOk] = useState(false);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const enviar = async () => {
    setErro('');
    if (!validarEmail(email)) return setErro('Digite um e-mail válido.');
    setBusy(true);
    try { await rec(email); setOk(true); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: 16 }}><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
      <Title sub="Enviaremos um link para você criar uma nova senha.">Recuperar senha</Title>
      {ok && <InlineAlert kind="success">Se o e-mail existir, o link já está a caminho. Confira também o spam.</InlineAlert>}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="E-mail" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Button title="Enviar link" onPress={enviar} loading={busy} />
    </Screen>
  );
}
