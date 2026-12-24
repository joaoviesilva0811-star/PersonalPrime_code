import React, { useState } from 'react';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { BotaoVoltar, InlineAlert, Title } from '@/components/ui/Common';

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
      <BotaoVoltar onPress={() => router.back()} style={{ marginBottom: 16 }} />
      <Title objeto="escudo" sub="Enviamos um link para você criar uma nova senha.">Esqueceu a senha?</Title>
      {ok && <InlineAlert kind="success">Se o e-mail existir, o link já está a caminho. Confira também o spam.</InlineAlert>}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="E-mail" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@email.com" />
      <Button title="Enviar link" icon="arrow-right" onPress={enviar} loading={busy} />
    </Screen>
  );
}
