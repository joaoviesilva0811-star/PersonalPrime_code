import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Float, Reveal } from '@/components/ui/Motion';
import { InlineAlert } from '@/components/ui/Common';
import { Wordmark } from '@/components/brand/Wordmark';
import { Pilar } from '@/components/brand/Tile';
import { colors, fonts, radius } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { isPreview } from '@/lib/backend';
import { validarEmail } from '@/lib/rules';

export default function Login() {
  const { signIn, signInDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const entrar = async () => {
    setErro('');
    if (!validarEmail(email.trim())) return setErro('Digite um e-mail válido.');
    if (!senha) return setErro('Digite sua senha.');
    setBusy(true);
    try { await signIn(email.trim(), senha); router.replace('/'); }
    catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };
  const previa = (r: 'aluno' | 'personal') => { signInDemo(r); router.replace('/'); };

  return (
    <Screen>
      <Reveal i={0} style={styles.marca}>
        <Float amp={3}><Image source={require('../../assets/logo.png')} style={styles.logo} contentFit="cover" accessibilityLabel="Logo Personal Prime" /></Float>
        <View style={{ marginLeft: 14 }}><Wordmark size={24} /></View>
      </Reveal>

      <Reveal i={1}>
        <Text style={styles.titulo}>Seu próximo treino{'\n'}começa aqui.</Text>
        <View style={styles.pilares}>
          <Pilar icon="award" cor="branco" label="CREF validado" />
          <Pilar icon="qr" cor="verde" label="Pix na hora" />
          <Pilar icon="shield" cor="branco" label="Check-in seguro" />
        </View>
      </Reveal>

      <Reveal i={2} style={styles.form}>
        {!!erro && <InlineAlert>{erro}</InlineAlert>}
        <Input label="E-mail" icon="mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" placeholder="voce@email.com" />
        <Input label="Senha" icon="lock" value={senha} onChangeText={setSenha} secureTextEntry autoComplete="password" textContentType="password" placeholder="Sua senha" onSubmitEditing={entrar} returnKeyType="go" />
        <Link href="/(auth)/recuperar-senha" asChild>
          <Pressable style={{ alignSelf: 'flex-end', marginBottom: 16 }} hitSlop={8}><Text style={styles.link}>Esqueci minha senha</Text></Pressable>
        </Link>
        <Button title="Entrar" icon="arrow-right" onPress={entrar} loading={busy} />
      </Reveal>

      <Reveal i={3}>
        <Link href="/(auth)/cadastro" asChild>
          <Pressable style={styles.criar} accessibilityRole="button">
            <View style={{ flex: 1 }}>
              <Text style={styles.criarT}>Ainda não tem conta?</Text>
              <Text style={styles.criarS}>Cadastre-se como aluno ou personal trainer.</Text>
            </View>
            <Text style={[styles.link, { fontFamily: fonts.bold }]}>Criar conta</Text>
          </Pressable>
        </Link>
      </Reveal>

      {isPreview && (
        <View style={{ marginTop: 22, gap: 10 }}>
          <Button title="Entrar como aluno" variant="secondary" icon="user" onPress={() => previa('aluno')} />
          <Button title="Entrar como personal" variant="secondary" color={colors.white} icon="award" onPress={() => previa('personal')} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  marca: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 34 },
  logo: { width: 60, height: 60 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.9 },
  pilares: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18, marginBottom: 26 },
  form: { backgroundColor: colors.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 18, paddingTop: 20 },
  link: { color: colors.primary, fontFamily: fonts.semi, fontSize: 13 },
  criar: { flexDirection: 'row', alignItems: 'center', marginTop: 16, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  criarT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  criarS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
});
