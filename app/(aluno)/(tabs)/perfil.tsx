import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/api';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Card, InlineAlert, SectionTitle } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivacidadeDados } from '@/components/legal/PrivacidadeDados';
import { colors, fonts, radius, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { CabecalhoPerfil, SelosConta } from '@/components/ui/Perfil';
import { Tap } from '@/components/ui/Motion';
import { brl, dataCurta } from '@/lib/format';
import type { Bloqueado, Creditos, Parq } from '@/types';
import { useAuth } from '@/store/authStore';
import { formatarTelefone, validarTelefoneBR } from '@/lib/rules';
import { AjudaApp } from '@/components/ui/AjudaApp';
import { confirmar, toast } from '@/components/ui/Dialogo';

export default function PerfilAluno() {
  const { user, updateProfile, signOut } = useAuth();
  const [ne, setNe] = useState(user?.nome_emergencia ?? '');
  const [te, setTe] = useState(user?.telefone_emergencia ?? '');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const trocarFoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return toast('Permita o acesso às fotos nos ajustes do aparelho.', 'alert-triangle');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled) return;
    try { const url = await api.uploadImagem('avatars', r.assets[0].uri); await updateProfile({ avatar_url: url }); toast('Foto atualizada'); }
    catch (e: any) { toast(e.message, 'alert-triangle'); }
  };

  const salvar = async () => {
    if (te && !validarTelefoneBR(te)) return setErro('Telefone do contato inválido.');
    setErro(''); setBusy(true);
    try { await updateProfile({ nome_emergencia: ne, telefone_emergencia: te }); toast('Contato de emergência salvo'); }
    catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <CabecalhoPerfil nome={user.nome} email={user.email} avatar={user.avatar_url} papel="Aluno Prime" onTrocarFoto={trocarFoto}>
        <SelosConta verificado={!!user.telefoneVerificado} emergencia={!!user.telefone_emergencia} />
      </CabecalhoPerfil>
      {!user.telefoneVerificado && <Button title="Verificar telefone agora" variant="secondary" icon="smartphone" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } })} style={{ marginBottom: 8 }} />}

      <SaudeECreditos />

      <SectionTitle>Contato de emergência</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <Text style={{ flex: 1, color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20 }}>No SOS, o app abre um SMS para esta pessoa, já com a sua localização. É só tocar em enviar.</Text>
          <Objeto3D nome="sino" size={76} style={{ marginLeft: 6, marginRight: -4, marginVertical: -8 }} />
        </View>
        <Input label="Nome" icon="heart" value={ne} onChangeText={setNe} />
        <Input label="Telefone" icon="phone-call" value={te} onChangeText={(t) => setTe(formatarTelefone(t))} keyboardType="phone-pad" />
        {!!erro && <InlineAlert>{erro}</InlineAlert>}
        <Button title="Salvar contato" icon="check" onPress={salvar} loading={busy} variant="secondary" />
      </Card>

      <AjudaApp role="aluno" />

      <PrivacidadeDados />
      <SectionTitle>Conta</SectionTitle>
      <Button title="Sair" variant="danger" icon="log-out" onPress={async () => { if (await confirmar({ titulo: 'Sair da conta?', texto: 'Você precisará entrar de novo com e-mail e senha.', icone: 'log-out', confirmar: 'Sair', perigo: true })) { await signOut(); router.replace('/(auth)/login'); } }} />
    </Screen>
  );
}

/** PAR-Q, créditos e pessoas bloqueadas. */
function SaudeECreditos() {
  const [parq, setParq] = useState<Parq | null>(null);
  const [cred, setCred] = useState<Creditos | null>(null);
  const [bloq, setBloq] = useState<Bloqueado[]>([]);
  const carregar = useCallback(() => {
    api.parq().then(setParq).catch(() => undefined);
    api.creditos().then(setCred).catch(() => undefined);
    api.bloqueios().then(setBloq).catch(() => undefined);
  }, []);
  useFocusEffect(carregar);

  const proximo = cred?.itens.filter((i) => i.saldo > 0).sort((a, b) => a.expira_em.localeCompare(b.expira_em))[0];
  const parqTxt = !parq ? '…' : !parq.respondido ? 'Obrigatório antes do primeiro treino' : parq.valido ? `Válido até ${parq.valido_ate ? dataCurta(parq.valido_ate) : '—'}` : 'Precisa de atualização';
  return (
    <>
      <SectionTitle>Saúde e créditos</SectionTitle>
      <View style={{ ...vidro, borderRadius: radius.lg, overflow: 'hidden' }}>
        <Sheen radius={radius.lg - 1} />
        <Tap onPress={() => router.push('/(aluno)/parq')} scaleTo={0.99} style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }} accessibilityRole="button" accessibilityLabel="Questionário de saúde">
          <Objeto3D nome="prancheta" size={52} style={{ marginLeft: -4 }} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>Questionário de saúde (PAR-Q)</Text>
            <Text style={{ color: parq && !parq.valido ? '#FF8A8E' : colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2 }}>{parqTxt}</Text>
          </View>
          <Icon name="chevron-right" size={18} color={colors.textMuted} />
        </Tap>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
          <Objeto3D nome="moedas" size={52} style={{ marginLeft: -4 }} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>Crédito {cred ? brl(cred.saldo) : ''}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, marginTop: 2 }}>
              {cred && cred.saldo > 0 ? `Descontado no seu próximo Pix${proximo ? ` · ${brl(proximo.saldo)} vence em ${dataCurta(proximo.expira_em)}` : ''}` : 'Se um personal cancelar em cima da hora ou faltar, você ganha crédito aqui.'}
            </Text>
          </View>
        </View>
      </View>

      {bloq.length > 0 && (<>
        <SectionTitle>Bloqueados</SectionTitle>
        <View style={{ ...vidro, borderRadius: radius.lg, overflow: 'hidden' }}>
          <Sheen radius={radius.lg - 1} />
          {bloq.map((b, i) => (
            <View key={b.usuario_id} style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <Avatar uri={b.avatar_url} nome={b.nome} size={36} />
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, flex: 1, marginLeft: 12 }} numberOfLines={1}>{b.nome}</Text>
              <Button title="Desbloquear" small variant="ghost" onPress={async () => {
                if (!(await confirmar({ titulo: `Desbloquear ${b.nome.split(' ')[0]}?`, texto: 'Vocês voltam a se ver no app e podem agendar juntos.', icone: 'shield', confirmar: 'Desbloquear' }))) return;
                await api.desbloquear(b.usuario_id).catch(() => undefined); carregar();
              }} />
            </View>
          ))}
        </View>
      </>)}
    </>
  );
}
