import React, { useState } from 'react';
import { Alert, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ConsentLabel } from '@/components/legal/ConsentLabel';
import { Checkbox, InlineAlert, PasswordStrengthMeter, Title } from '@/components/ui/Common';
import { colors } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { formatarTelefone, senhaForte, validarEmail, validarTelefoneBR } from '@/lib/rules';

function formatarData(t: string) {
  const d = t.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}
export function dataParaISO(br: string): string | null {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  const idade = (Date.now() - dt.getTime()) / (365.25 * 86_400_000);
  if (idade < 16 || idade > 100) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export default function CadastroAluno() {
  const signUp = useAuth((s) => s.signUp);
  const [f, setF] = useState({ nome: '', email: '', senha: '', telefone: '', nasc: '', ne: '', te: '' });
  const [termos, setTermos] = useState(false);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  const enviar = async () => {
    setErro('');
    if (f.nome.trim().split(' ').length < 2) return setErro('Informe nome e sobrenome.');
    if (!validarEmail(f.email)) return setErro('E-mail inválido.');
    if (!senhaForte(f.senha).ok) return setErro('A senha precisa de 8+ caracteres, maiúscula, número e símbolo.');
    if (!validarTelefoneBR(f.telefone)) return setErro('Telefone inválido. Use DDD + 9 dígitos.');
    const iso = dataParaISO(f.nasc);
    if (!iso) return setErro('Data de nascimento inválida (DD/MM/AAAA).');
    if (f.te && !validarTelefoneBR(f.te)) return setErro('Telefone do contato de emergência inválido.');
    if (!termos) return setErro('Aceite os termos para continuar.');
    setBusy(true);
    try {
      const logado = await signUp({ role: 'aluno', nome: f.nome.trim(), email: f.email, senha: f.senha, telefone: f.telefone, data_nascimento: iso, nome_emergencia: f.ne, telefone_emergencia: f.te });
      if (!logado) { setErro(''); Alert.alert('Confirme seu e-mail', 'Enviamos um link de confirmação. Depois de confirmar, entre com sua senha para verificar o telefone.'); return router.replace('/(auth)/login'); }
      router.replace({ pathname: '/(auth)/verificar-telefone', params: { telefone: f.telefone } });
    } catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: 16 }}><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
      <Title sub="Leva menos de um minuto. Depois é só escolher seu personal.">Criar conta de aluno</Title>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Nome completo" icon="user" value={f.nome} onChangeText={up('nome')} autoCapitalize="words" />
      <Input label="E-mail" icon="mail" value={f.email} onChangeText={up('email')} autoCapitalize="none" keyboardType="email-address" />
      <Input label="Senha" icon="lock" value={f.senha} onChangeText={up('senha')} secureTextEntry />
      <PasswordStrengthMeter senha={f.senha} />
      <Input label="Telefone (WhatsApp)" icon="phone" value={f.telefone} onChangeText={(t) => up('telefone')(formatarTelefone(t))} keyboardType="phone-pad" placeholder="(11) 98765-4321" />
      <Input label="Data de nascimento" icon="calendar" value={f.nasc} onChangeText={(t) => up('nasc')(formatarData(t))} keyboardType="number-pad" placeholder="DD/MM/AAAA" />
      <Title sub="Será avisado por SMS caso você acione o SOS (opcional, mas recomendado).">Contato de emergência</Title>
      <Input label="Nome do contato" icon="heart" value={f.ne} onChangeText={up('ne')} />
      <Input label="Telefone do contato" icon="phone-call" value={f.te} onChangeText={(t) => up('te')(formatarTelefone(t))} keyboardType="phone-pad" />
      <Checkbox checked={termos} onChange={setTermos} label={<ConsentLabel extra="" />} />
      <Button title="Criar conta" onPress={enviar} loading={busy} />
    </Screen>
  );
}
