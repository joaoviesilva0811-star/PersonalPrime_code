import React, { useState } from 'react';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { InlineAlert, PasswordStrengthMeter, Title } from '@/components/ui/Common';
import { useAuth } from '@/store/authStore';
import { senhaForte } from '@/lib/rules';

export default function NovaSenha() {
  const atualizar = useAuth((s) => s.atualizarSenha);
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const salvar = async () => {
    setErro('');
    if (!senhaForte(s1).ok) return setErro('A senha precisa ter 8+ caracteres, letra maiúscula, número e símbolo.');
    if (s1 !== s2) return setErro('As senhas não conferem.');
    setBusy(true);
    try { await atualizar(s1); router.replace('/'); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Screen>
      <Title objeto="escudo" sub="Escolha uma senha forte para a sua conta.">Crie a nova senha</Title>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Nova senha" icon="lock" value={s1} onChangeText={setS1} secureTextEntry />
      <PasswordStrengthMeter senha={s1} />
      <Input label="Confirmar senha" icon="lock" value={s2} onChangeText={setS2} secureTextEntry />
      <Button title="Salvar nova senha" icon="check" onPress={salvar} loading={busy} />
    </Screen>
  );
}
