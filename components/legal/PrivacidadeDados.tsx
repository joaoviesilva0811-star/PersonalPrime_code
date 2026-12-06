import React, { useState } from 'react';
import { Alert, Platform, Share, Text } from 'react-native';
import { router } from 'expo-router';
import { Card, InlineAlert, SectionTitle } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts } from '@/theme/colors';
import { DOCS } from '@/lib/legal';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';

export function PrivacidadeDados() {
  const { signOut } = useAuth();
  const [msg, setMsg] = useState<{ k: 'success' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  const [conf, setConf] = useState('');

  const exportar = async () => {
    setBusy(true); setMsg(null);
    try {
      const json = await api.exportarMeusDados();
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = 'meus-dados-personal-prime.json'; a.click(); URL.revokeObjectURL(url);
      } else await Share.share({ title: 'Meus dados – Personal Prime', message: json });
      setMsg({ k: 'success', t: 'Exportação pronta.' });
    } catch (e: any) { setMsg({ k: 'error', t: e.message }); } finally { setBusy(false); }
  };

  const excluir = async () => {
    setBusy(true); setMsg(null);
    try { await api.excluirMinhaConta(); await signOut(); router.replace('/(auth)/login'); }
    catch (e: any) { setMsg({ k: 'error', t: e.message }); } finally { setBusy(false); }
  };

  return (
    <>
      <SectionTitle>Privacidade e dados</SectionTitle>
      <Card style={{ marginBottom: 14 }}>
        {DOCS.map((d) => (
          <Button key={d.id} title={d.titulo} variant="secondary" small icon="file-text" style={{ marginBottom: 8 }} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: d.id } })} />
        ))}
        {msg && <InlineAlert kind={msg.k}>{msg.t}</InlineAlert>}
        <Button title="Exportar meus dados" icon="download" small onPress={exportar} loading={busy} style={{ marginBottom: 8 }} />
        {!del ? (
          <Button title="Excluir minha conta" variant="danger" icon="trash-2" small onPress={() => setDel(true)} />
        ) : (
          <>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginVertical: 8 }}>
              Seus dados pessoais serão anonimizados e você perderá o acesso. Registros financeiros são mantidos anonimizados por exigência legal. Digite EXCLUIR para confirmar.
            </Text>
            <Input label="Confirmação" value={conf} onChangeText={setConf} autoCapitalize="characters" />
            <Button title="Excluir definitivamente" variant="danger" small disabled={conf.trim().toUpperCase() !== 'EXCLUIR'} loading={busy}
              onPress={() => Alert.alert('Excluir conta', 'Esta ação não pode ser desfeita.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Excluir', style: 'destructive', onPress: excluir }])} />
          </>
        )}
      </Card>
    </>
  );
}
