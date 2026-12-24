import React, { useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SectionTitle } from '@/components/ui/Common';
import { LinhaAjuste, ListaAjustes } from '@/components/ui/Ajustes';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts } from '@/theme/colors';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { confirmar, toast } from '@/components/ui/Dialogo';

/** Fim do Perfil e da Conta: documentos, cópia dos dados, sair e excluir a conta. */
export function PrivacidadeDados() {
  const { signOut } = useAuth();
  const [exportando, setExportando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [del, setDel] = useState(false);
  const [conf, setConf] = useState('');

  const exportar = async () => {
    setExportando(true);
    try {
      const json = await api.exportarMeusDados();
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const a = document.createElement('a'); a.href = url; a.download = 'meus-dados-personal-prime.json'; a.click(); URL.revokeObjectURL(url);
      } else await Share.share({ title: 'Meus dados – Personal Prime', message: json });
      toast('Exportação pronta');
    } catch (e: any) { toast(e.message, 'alert-triangle'); } finally { setExportando(false); }
  };

  const sair = async () => {
    if (!(await confirmar({ titulo: 'Sair da conta?', texto: 'Para voltar, entre de novo com e-mail e senha.', icone: 'log-out', confirmar: 'Sair' }))) return;
    await signOut(); router.replace('/(auth)/login');
  };

  const excluir = async () => {
    if (!(await confirmar({ titulo: 'Excluir sua conta?', texto: 'Seus dados pessoais serão apagados ou anonimizados. Esta ação não pode ser desfeita.', icone: 'trash-2', confirmar: 'Excluir conta', perigo: true }))) return;
    setExcluindo(true);
    try { await api.excluirMinhaConta(); await signOut(); router.replace('/(auth)/login'); }
    catch (e: any) { toast(e.message, 'alert-triangle'); } finally { setExcluindo(false); }
  };

  return (
    <>
      <SectionTitle>Conta e privacidade</SectionTitle>
      <ListaAjustes>
        <LinhaAjuste icon="file-text" titulo="Termos e políticas" onPress={() => router.push('/legal')} />
        <LinhaAjuste icon="download" titulo="Exportar meus dados" sub="Um arquivo com o que guardamos sobre você" onPress={exportar} ocupado={exportando} />
        <LinhaAjuste icon="log-out" titulo="Sair da conta" onPress={sair} />
        <View>
          <LinhaAjuste icon="trash-2" titulo="Excluir minha conta" perigo aberta={del} onPress={() => { setDel(!del); setConf(''); }} />
          {del && (
            <View style={{ paddingHorizontal: 14, paddingBottom: 16 }}>
              <Text style={st.texto}>
                Seus dados pessoais serão anonimizados e você perderá o acesso. Registros financeiros são mantidos anonimizados por exigência legal. Digite EXCLUIR para confirmar.
              </Text>
              <Input label="Confirmação" value={conf} onChangeText={setConf} autoCapitalize="characters" />
              <Button title="Excluir definitivamente" variant="destructive" small disabled={conf.trim().toUpperCase() !== 'EXCLUIR'} loading={excluindo} onPress={excluir} />
            </View>
          )}
        </View>
      </ListaAjustes>
    </>
  );
}

const st = StyleSheet.create({
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19.5, marginBottom: 12 },
});
