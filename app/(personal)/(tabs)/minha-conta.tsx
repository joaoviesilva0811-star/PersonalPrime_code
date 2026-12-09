import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, InlineAlert, SectionTitle, TagInput } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivacidadeDados } from '@/components/legal/PrivacidadeDados';
import { BrandCover } from '@/components/ui/BrandCover';
import { alpha, colors, fonts, glass, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { brl } from '@/lib/format';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { ESPECIALIDADES } from '@/lib/modalidades';
import { formatarTelefone, validarTelefoneBR } from '@/lib/rules';
import { confirmar } from '@/components/ui/Dialogo';

export default function MinhaConta() {
  const { user, updateProfile, signOut } = useAuth();
  const { atualizar } = useLocalizacao(false);
  const [bio, setBio] = useState('');
  const [preco, setPreco] = useState('');
  const [extra, setExtra] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [galeria, setGaleria] = useState<string[]>([]);
  const [ne, setNe] = useState(user?.nome_emergencia ?? '');
  const [te, setTe] = useState(user?.telefone_emergencia ?? '');
  const [bairro, setBairro] = useState('');
  const [msg, setMsg] = useState<{ k: 'success' | 'error'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.meuPersonal().then((p) => { if (!p) return; setBio(p.bio); setPreco(String(p.preco_hora)); setExtra(String(p.preco_pessoa_extra ?? 0)); setTags(p.especialidades); setGaleria(p.galeria_urls); setBairro(p.bairro); }); }, []);
  if (!user) return null;

  const escolher = async (destino: 'avatar' | 'galeria') => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return setMsg({ k: 'error', t: 'Permita o acesso às fotos nas configurações do aparelho.' });
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: destino === 'avatar', aspect: destino === 'avatar' ? [1, 1] : undefined });
    if (r.canceled) return;
    try {
      const url = await api.uploadImagem(destino === 'avatar' ? 'avatars' : 'galeria', r.assets[0].uri);
      if (destino === 'avatar') await updateProfile({ avatar_url: url });
      else { const g = [...galeria, url]; setGaleria(g); await api.atualizarPersonal({ galeria_urls: g }); }
    } catch (e: any) { setMsg({ k: 'error', t: e.message }); }
  };

  const usarLocalAtual = async () => {
    const p = await atualizar();
    if (!p) return setMsg({ k: 'error', t: 'Não consegui sua localização. Verifique a permissão.' });
    await api.atualizarPersonal({ latitude: p.latitude, longitude: p.longitude });
    setMsg({ k: 'success', t: 'Localização habitual atualizada.' });
  };

  const salvar = async () => {
    const v = Number(preco.replace(',', '.'));
    if (!v || v < 30 || v > 1000) return setMsg({ k: 'error', t: 'Preço/hora deve ficar entre R$ 30 e R$ 1.000.' });
    const x = Number((extra || '0').replace(',', '.'));
    if (Number.isNaN(x) || x < 0 || x > v) return setMsg({ k: 'error', t: 'O valor por pessoa a mais vai de R$ 0 até o preço da sessão.' });
    if (te && !validarTelefoneBR(te)) return setMsg({ k: 'error', t: 'Telefone de emergência inválido.' });
    if (tags.length === 0) return setMsg({ k: 'error', t: 'Mantenha ao menos uma especialidade.' });
    setBusy(true);
    try {
      await api.atualizarPersonal({ bio: bio.trim(), preco_hora: v, preco_pessoa_extra: x, especialidades: tags, bairro: bairro.trim() });
      await updateProfile({ nome_emergencia: ne, telefone_emergencia: te });
      setMsg({ k: 'success', t: 'Perfil atualizado!' });
    } catch (e: any) { setMsg({ k: 'error', t: e.message }); } finally { setBusy(false); }
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', marginVertical: 8 }}>
        <Pressable onPress={() => escolher('avatar')} accessibilityLabel="Trocar foto de perfil">
          <Avatar uri={user.avatar_url} nome={user.nome} size={100} />
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.background }}><Icon name="camera" size={15} color={colors.onPrimary} /></View>
        </Pressable>
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.8, marginTop: 12 }}>{user.nome}</Text>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13 }}>{user.email}</Text>
      </View>

      {msg && <InlineAlert kind={msg.k}>{msg.t}</InlineAlert>}

      <SectionTitle>Galeria de treinos</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
        {galeria.map((u, i) => (
          <View key={u + i} style={{ width: 120, height: 120, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight }}>
            <BrandCover mark={false} />
            <Image source={{ uri: u }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={300} />
            <Pressable onPress={async () => { const g = galeria.filter((_, j) => j !== i); setGaleria(g); await api.atualizarPersonal({ galeria_urls: g }); }} style={{ position: 'absolute', top: 6, right: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(3,8,6,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Remover foto"><Icon name="trash-2" size={13} color={colors.error} /></Pressable>
          </View>
        ))}
        <Pressable onPress={() => escolher('galeria')} style={{ width: 120, height: 120, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: alpha(colors.mint, 0.45), backgroundColor: alpha(colors.primary, 0.05), alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Adicionar foto"><Icon name="plus" size={26} color={colors.mint} /></Pressable>
      </ScrollView>

      <SectionTitle>Perfil profissional</SectionTitle>
      <Input label="Bio / apresentação" icon="edit-3" value={bio} onChangeText={setBio} multiline />
      <TagInput tags={tags} onChange={setTags} sugestoes={ESPECIALIDADES} />
      <Input label="Sessão de 1 hora, para 1 pessoa (R$)" icon="dollar-sign" value={preco} onChangeText={setPreco} keyboardType="decimal-pad" />
      <Input label="Cada pessoa a mais no mesmo treino (R$)" icon="users" value={extra} onChangeText={setExtra} keyboardType="decimal-pad" placeholder="0" />
      {(() => {
        const v = Number(preco.replace(',', '.')) || 0;
        const x = Number((extra || '0').replace(',', '.')) || 0;
        if (!v) return null;
        return (
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, marginTop: -6, marginBottom: 14, marginLeft: 4 }}>
            Turma de 2: {brl(v + x)} · de 3: {brl(v + 2 * x)} · de 4: {brl(v + 3 * x)}. Você recebe 85% de cada valor.
          </Text>
        );
      })()}
      <Input label="Região de atuação (bairro)" icon="map-pin" value={bairro} onChangeText={setBairro} />
      <Button title="Usar minha localização atual como habitual" variant="secondary" icon="crosshair" small onPress={usarLocalAtual} style={{ marginBottom: 6 }} />

      <SectionTitle>Contato de emergência</SectionTitle>
      <Input label="Nome" icon="heart" value={ne} onChangeText={setNe} />
      <Input label="Telefone" icon="phone-call" value={te} onChangeText={(t) => setTe(formatarTelefone(t))} keyboardType="phone-pad" />

      <Button title="Salvar alterações" onPress={salvar} loading={busy} />
      <PrivacidadeDados />
      <Button title="Sair" variant="danger" icon="log-out" style={{ marginTop: 12 }} onPress={async () => { if (await confirmar({ titulo: 'Sair da conta?', texto: 'Você precisará entrar de novo com e-mail e senha.', icone: 'log-out', confirmar: 'Sair', perigo: true })) { await signOut(); router.replace('/(auth)/login'); } }} />
    </Screen>
  );
}
