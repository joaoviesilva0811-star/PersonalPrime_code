import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Icon } from '@/components/ui/Icon';
import { api } from '@/lib/api';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, InlineAlert, SectionTitle } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivacidadeDados } from '@/components/legal/PrivacidadeDados';
import { colors, fonts, radius, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
import { AccentIcon, Pilar, Tile } from '@/components/brand/Tile';
import { Tap } from '@/components/ui/Motion';
import { brl, dataCurta } from '@/lib/format';
import type { Bloqueado, Creditos, Parq } from '@/types';
import { useAuth } from '@/store/authStore';
import { formatarTelefone, validarTelefoneBR } from '@/lib/rules';
import { confirmar } from '@/components/ui/Dialogo';

export default function PerfilAluno() {
  const { user, updateProfile, signOut } = useAuth();
  const [ne, setNe] = useState(user?.nome_emergencia ?? '');
  const [te, setTe] = useState(user?.telefone_emergencia ?? '');
  const [msg, setMsg] = useState<{ k: 'success' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  const trocarFoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setMsg({ k: 'error', t: 'Permita o acesso às fotos nos ajustes do aparelho.' });
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled) return;
    try { const url = await api.uploadImagem('avatars', r.assets[0].uri); await updateProfile({ avatar_url: url }); setMsg({ k: 'success', t: 'Foto atualizada.' }); }
    catch (e: any) { setMsg({ k: 'error', t: e.message }); }
  };

  const salvar = async () => {
    if (te && !validarTelefoneBR(te)) return setMsg({ k: 'error', t: 'Telefone do contato inválido.' });
    setBusy(true);
    try { await updateProfile({ nome_emergencia: ne, telefone_emergencia: te }); setMsg({ k: 'success', t: 'Contato de emergência salvo.' }); }
    catch (e: any) { setMsg({ k: 'error', t: e.message }); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <Tile cor="verde" style={{ marginTop: 4, marginBottom: 14, padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={trocarFoto} accessibilityLabel="Trocar foto de perfil">
            <Avatar uri={user.avatar_url} nome={user.nome} size={76} />
            <View style={{ position: 'absolute', right: -6, bottom: -6, width: 30, height: 30, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.background }}><Icon name="camera" size={14} color={colors.onPrimary} /></View>
          </Pressable>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.8 }}>ALUNO PRIME</Text>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.7, marginTop: 2 }} numberOfLines={1}>{user.nome}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{user.email}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          {user.telefoneVerificado ? <Pilar icon="check-circle" cor="verde" label="Telefone verificado" /> : <Pilar icon="alert-triangle" cor="branco" label="Telefone não verificado" />}
          {user.telefone_emergencia ? <Pilar icon="heart" cor="branco" label="Contato de emergência" /> : <Pilar icon="heart" cor="perigo" label="Sem contato de emergência" />}
        </View>
      </Tile>
      {!user.telefoneVerificado && <Button title="Verificar telefone agora" variant="secondary" icon="smartphone" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } })} style={{ marginBottom: 8 }} />}

      <SaudeECreditos />

      <SectionTitle>Contato de emergência</SectionTitle>
      <Card>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginBottom: 14, lineHeight: 20 }}>Se você acionar o SOS, esta pessoa recebe um SMS com sua localização.</Text>
        {msg && <InlineAlert kind={msg.k}>{msg.t}</InlineAlert>}
        <Input label="Nome" icon="heart" value={ne} onChangeText={setNe} />
        <Input label="Telefone" icon="phone-call" value={te} onChangeText={(t) => setTe(formatarTelefone(t))} keyboardType="phone-pad" />
        <Button title="Salvar" onPress={salvar} loading={busy} small />
      </Card>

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
          <AccentIcon name="activity" cor={parq?.valido ? 'verde' : 'branco'} size={38} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>Questionário de saúde (PAR-Q)</Text>
            <Text style={{ color: parq && !parq.valido ? colors.error : colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 }}>{parqTxt}</Text>
          </View>
          <Icon name="chevron-right" size={18} color={colors.textMuted} />
        </Tap>
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 14 }}>
          <AccentIcon name="tag" cor="verde" size={38} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>Crédito {cred ? brl(cred.saldo) : ''}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 }}>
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
