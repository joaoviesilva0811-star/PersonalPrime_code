import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { InlineAlert, OtpInput, Title } from '@/components/ui/Common';
import { colors, fonts } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { hasBackend } from '@/lib/backend';

export default function VerificarTelefone() {
  const { telefone } = useLocalSearchParams<{ telefone?: string }>();
  const { user, enviarOtp, verificarOtp } = useAuth();
  const tel = telefone ?? user?.telefone ?? '';
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const [seg, setSeg] = useState(30);

  useEffect(() => { enviarOtp(tel).catch((e) => setErro(e.message)); }, [tel, enviarOtp]);
  useEffect(() => { if (seg <= 0) return; const t = setTimeout(() => setSeg(seg - 1), 1000); return () => clearTimeout(t); }, [seg]);

  const confirmar = async () => {
    setErro(''); setBusy(true);
    try { await verificarOtp(tel, codigo); router.replace('/'); }
    catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Screen>
      <Title sub={`Enviamos um código de 6 dígitos por SMS para ${tel}.`}>Verifique seu telefone</Title>
      {!hasBackend && <InlineAlert kind="info">Modo demo: use o código 123456.</InlineAlert>}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <OtpInput value={codigo} onChange={setCodigo} />
      <Button title="Confirmar" onPress={confirmar} loading={busy} disabled={codigo.length < 6} />
      <Button title={seg > 0 ? `Reenviar código em ${seg}s` : 'Reenviar código'} variant="ghost" disabled={seg > 0} onPress={() => { setSeg(30); enviarOtp(tel).catch((e) => setErro(e.message)); }} style={{ marginTop: 8 }} />
      <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, textAlign: 'center', marginTop: 14 }}>Verificar o telefone é obrigatório para agendar treinos (segurança de todos).</Text>
      <Button title="Pular por agora" variant="ghost" onPress={() => router.replace('/')} />
    </Screen>
  );
}
