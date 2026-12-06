import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/ui/Logo';
import { InlineAlert } from '@/components/ui/Common';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { hasBackend } from '@/lib/backend';
import { validarEmail } from '@/lib/rules';

export default function Login() {
  const { signIn, signInDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const entrar = async () => {
    setErro('');
    if (!validarEmail(email)) return setErro('Digite um e-mail válido.');
    if (!senha) return setErro('Digite sua senha.');
    setBusy(true);
    try { await signIn(email, senha); router.replace('/'); }
    catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };
  const demo = (r: 'aluno' | 'personal') => { signInDemo(r); router.replace('/'); };

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginTop: 28, marginBottom: 30 }}>
        <Logo />
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, marginTop: 10, textAlign: 'center' }}>
          Seu treino, do seu jeito.{'\n'}Com personal de confiança e segurança de verdade.
        </Text>
      </View>

      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="E-mail" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="voce@email.com" />
      <Input label="Senha" icon="lock" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="password" placeholder="Sua senha" />
      <Link href="/(auth)/recuperar-senha" asChild>
        <Pressable style={{ alignSelf: 'flex-end', marginBottom: 18 }}><Text style={{ color: colors.primary, fontFamily: fonts.medium, fontSize: 13 }}>Esqueci minha senha</Text></Pressable>
      </Link>
      <Button title="Entrar" onPress={entrar} loading={busy} disabled={!hasBackend} />
      {!hasBackend && <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, textAlign: 'center', marginTop: 8 }}>Backend não configurado — use o modo demo abaixo.</Text>}

      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 20 }}>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular }}>Novo por aqui? </Text>
        <Link href="/(auth)/cadastro"><Text style={{ color: colors.primary, fontFamily: fonts.bold }}>Criar conta</Text></Link>
      </View>

      <View style={{ marginTop: 30, paddingTop: 22, borderTopWidth: 1, borderTopColor: colors.border }}>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 12, textAlign: 'center', marginBottom: 12, letterSpacing: 1 }}>EXPLORAR SEM CADASTRO</Text>
        <Button title="Entrar como Aluno (Demo)" variant="secondary" icon="user" onPress={() => demo('aluno')} style={{ marginBottom: 10 }} />
        <Button title="Entrar como Personal (Demo)" variant="secondary" icon="award" onPress={() => demo('personal')} />
      </View>
    </Screen>
  );
}
