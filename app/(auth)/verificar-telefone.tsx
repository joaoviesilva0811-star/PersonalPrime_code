import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { InlineAlert, OtpInput, Title, TopoTela } from '@/components/ui/Common';
import { toast } from '@/components/ui/Dialogo';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';

export default function VerificarTelefone() {
  const { telefone } = useLocalSearchParams<{ telefone?: string }>();
  const { user, enviarOtp, verificarOtp } = useAuth();
  const tel = telefone || user?.telefone || '';
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [seg, setSeg] = useState(30);
  const enviado = useRef('');

  // volta para onde a pessoa estava: quem ia marcar um treino não perde o personal nem o horário
  const sair = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), []);

  useEffect(() => { enviarOtp(tel).catch((e) => setErro(e.message)); }, [tel, enviarOtp]);
  useEffect(() => { if (seg <= 0) return; const t = setTimeout(() => setSeg(seg - 1), 1000); return () => clearTimeout(t); }, [seg]);

  const confirmar = useCallback(async (c: string) => {
    enviado.current = c;
    setErro(''); setBusy(true);
    try { await verificarOtp(tel, c); toast('Telefone confirmado'); sair(); }
    catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  }, [tel, verificarOtp, sair]);
  // digitou (ou o celular preencheu) os 6 números: confere sozinho, uma vez por código
  useEffect(() => { if (codigo.length === 6 && !busy && enviado.current !== codigo) confirmar(codigo); }, [codigo, busy, confirmar]);

  return (
    <Screen>
      <TopoTela onVoltar={sair} />
      <Title objeto="balao" sub={`Enviamos 6 números por SMS para ${tel}.`}>Confirme o seu telefone</Title>
      <OtpInput value={codigo} onChange={setCodigo} />
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Button title="Confirmar" icon="check" onPress={() => confirmar(codigo)} loading={busy} disabled={codigo.length < 6} />
      <Button title={seg > 0 ? `Reenviar código em ${seg}s` : 'Reenviar código'} variant="ghost" disabled={seg > 0} onPress={() => { setSeg(30); setCodigo(''); enviado.current = ''; enviarOtp(tel).catch((e) => setErro(e.message)); }} style={{ marginTop: 8 }} />
      <Button title="Agora não" variant="ghost" onPress={sair} />
      <Text style={st.nota}>{user?.role === 'personal' ? 'O telefone confirmado mostra aos alunos que o seu contato é de verdade.' : 'Só quem confirma o telefone pode marcar treinos. É mais segurança para todos.'}</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  nota: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 12, paddingHorizontal: 12 },
});
