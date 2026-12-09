import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Reveal } from '@/components/ui/Motion';
import { InlineAlert } from '@/components/ui/Common';
import { LogoAnimada } from '@/components/brand/LogoAnimada';
import { Icon } from '@/components/ui/Icon';
import { alpha, colors, fonts, glass, radius, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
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
      <View style={styles.marca}>
        <LogoAnimada largura={128} />
      </View>

      <Reveal i={1}>
        <Text style={styles.titulo}>Seu próximo treino{'\n'}começa aqui.</Text>
        <View style={styles.pilares}>
          {([['award', 'CREF', 'validado'], ['qr', 'Pix', 'guardado'], ['lock', 'Código', 'no local']] as const).map(([icon, a, b]) => (
            <View key={icon} style={styles.pilar}>
              <Sheen radius={radius.lg - 1} />
              <View style={styles.pilarIcone}><Icon name={icon} size={18} color={colors.mint} /></View>
              <Text style={styles.pilarT}>{a}</Text>
              <Text style={styles.pilarS}>{b}</Text>
            </View>
          ))}
        </View>
      </Reveal>

      <Reveal i={2} style={styles.form}>
        <Sheen radius={radius.xl - 1} />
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
            <Text style={styles.link}>Criar conta</Text>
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
  marca: { alignItems: 'center', marginTop: 10, marginBottom: 26 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 27, lineHeight: 33, letterSpacing: -1, textAlign: 'center' },
  pilares: { flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 22 },
  pilar: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.lg, ...vidro },
  pilarIcone: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(colors.primary, 0.1), borderWidth: 1, borderColor: alpha(colors.primary, 0.22), borderTopColor: alpha(colors.primary, 0.4), marginBottom: 8 },
  pilarT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 13 },
  pilarS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11, marginTop: 1 },
  form: { ...vidro, borderRadius: radius.xl, padding: 18, paddingTop: 20 },
  link: { color: colors.mint, fontFamily: fonts.semi, fontSize: 13 },
  criar: { flexDirection: 'row', alignItems: 'center', marginTop: 16, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: 'rgba(255,255,255,0.025)' },
  criarT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  criarS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
});
