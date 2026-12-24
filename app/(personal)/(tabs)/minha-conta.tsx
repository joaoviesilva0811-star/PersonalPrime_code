import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { InlineAlert, SectionTitle, TagInput } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PrivacidadeDados } from '@/components/legal/PrivacidadeDados';
import { BrandCover } from '@/components/ui/BrandCover';
import { Sheen } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { colors, fonts, glass, radius, vidro } from '@/theme/colors';
import { CabecalhoPerfil, SelosConta } from '@/components/ui/Perfil';
import { api } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { brl } from '@/lib/format';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import { ESPECIALIDADES } from '@/lib/modalidades';
import { formatarTelefone, validarTelefoneBR } from '@/lib/rules';
import { AjudaApp } from '@/components/ui/AjudaApp';
import { confirmar, toast } from '@/components/ui/Dialogo';
import { guardarY, registrarRolagem, rolarAte } from '@/lib/alvos';
import { regiaoMarcada } from '@/lib/jornada';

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
  const [noMapa, setNoMapa] = useState(true);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.meuPersonal().then((p) => { if (!p) return; setBio(p.bio); setPreco(String(p.preco_hora)); setExtra(String(p.preco_pessoa_extra ?? 0)); setTags(p.especialidades); setGaleria(p.galeria_urls); setBairro(p.bairro); setNoMapa(regiaoMarcada(p)); }); }, []);

  // vindo do painel, a tela rola até a parte que falta
  const { ir } = useLocalSearchParams<{ ir?: string }>();
  const rolagem = useRef<ScrollViewInstance>(null);
  useEffect(() => registrarRolagem('conta', (y) => rolagem.current?.scrollTo({ y, animated: true })), []);
  useEffect(() => {
    if (!ir) return;
    const t = setTimeout(() => { rolarAte('conta', ir === 'foto' ? undefined : `conta-${ir}`, 90); router.setParams({ ir: undefined }); }, 420);
    return () => clearTimeout(t);
  }, [ir]);
  if (!user) return null;

  const escolher = async (destino: 'avatar' | 'galeria') => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return toast('Permita o acesso às fotos nas configurações do aparelho.', 'alert-triangle');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: destino === 'avatar', aspect: destino === 'avatar' ? [1, 1] : undefined });
    if (r.canceled) return;
    try {
      const url = await api.uploadImagem(destino === 'avatar' ? 'avatars' : 'galeria', r.assets[0].uri);
      if (destino === 'avatar') await updateProfile({ avatar_url: url });
      else { const g = [...galeria, url]; setGaleria(g); await api.atualizarPersonal({ galeria_urls: g }); }
      toast(destino === 'avatar' ? 'Foto atualizada' : 'Foto adicionada à galeria');
    } catch (e: any) { toast(e.message, 'alert-triangle'); }
  };

  const usarLocalAtual = async () => {
    const p = await atualizar();
    if (!p) return toast('Não consegui a sua localização. Verifique a permissão.', 'alert-triangle');
    try {
      await api.atualizarPersonal({ latitude: p.latitude, longitude: p.longitude });
      setNoMapa(true);
      toast('Pronto. O seu pino está aqui no mapa.');
    } catch (e: any) { toast(e.message, 'alert-triangle'); }
  };

  const salvar = async () => {
    setErro('');
    const v = Number(preco.replace(',', '.'));
    if (!v || v < 30 || v > 1000) return setErro('Preço/hora deve ficar entre R$ 30 e R$ 1.000.');
    const x = Number((extra || '0').replace(',', '.'));
    if (Number.isNaN(x) || x < 0 || x > v) return setErro('O valor por pessoa a mais vai de R$ 0 até o preço da sessão.');
    if (te && !validarTelefoneBR(te)) return setErro('Telefone de emergência inválido.');
    if (tags.length === 0) return setErro('Mantenha ao menos uma especialidade.');
    setBusy(true);
    try {
      await api.atualizarPersonal({ bio: bio.trim(), preco_hora: v, preco_pessoa_extra: x, especialidades: tags, bairro: bairro.trim() });
      await updateProfile({ nome_emergencia: ne, telefone_emergencia: te });
      toast('Perfil atualizado');
    } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <Screen scrollRef={rolagem}>
      <CabecalhoPerfil nome={user.nome} email={user.email} avatar={user.avatar_url} papel="Personal trainer" onTrocarFoto={() => escolher('avatar')}>
        <SelosConta verificado={!!user.telefoneVerificado} emergencia={!!user.telefone_emergencia} />
      </CabecalhoPerfil>

      {!user.telefoneVerificado && <Button title="Confirmar telefone" variant="secondary" icon="smartphone" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } })} style={{ marginBottom: 8 }} />}

      <View onLayout={guardarY('conta-galeria')}><SectionTitle>Galeria de treinos</SectionTitle></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
        {galeria.map((u, i) => (
          <View key={u + i} style={{ width: 120, height: 120, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight }}>
            <BrandCover mark={false} />
            <Image source={{ uri: u }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={300} />
            <Pressable onPress={async () => { const g = galeria.filter((_, j) => j !== i); setGaleria(g); await api.atualizarPersonal({ galeria_urls: g }); }} hitSlop={6} style={{ position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(8,11,10,0.78)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel="Remover foto"><Icon name="trash-2" size={13} color="#FF8A8E" /></Pressable>
          </View>
        ))}
        <Pressable onPress={() => escolher('galeria')} style={({ pressed }) => ({ width: 120, height: 120, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: pressed ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.2)', backgroundColor: pressed ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.025)', alignItems: 'center', justifyContent: 'center', gap: 6 })} accessibilityRole="button" accessibilityLabel="Adicionar foto">
          <Icon name="plus" size={22} color={colors.textPrimary} />
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 }}>Adicionar</Text>
        </Pressable>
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
      <View onLayout={guardarY('conta-regiao')} style={st.regiao}>
        <Sheen radius={radius.lg - 1} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={st.regiaoT}>Onde você atende</Text>
            <Text style={st.regiaoS}>{noMapa ? 'O seu pino já está no mapa dos alunos. Mudou de região? Marque de novo quando estiver lá.' : 'O seu pino ainda está na Av. Paulista. Toque no botão quando estiver no lugar onde costuma dar aula.'}</Text>
          </View>
          <Objeto3D nome="pino" size={84} style={{ marginLeft: 4, marginRight: -6 }} />
        </View>
        <Input label="Bairro que aparece no perfil" icon="map-pin" value={bairro} onChangeText={setBairro} />
        <Button title="Marcar onde estou agora" variant={noMapa ? 'secondary' : 'primary'} icon="crosshair" onPress={usarLocalAtual} />
      </View>

      <SectionTitle>Contato de emergência</SectionTitle>
      <Input label="Nome" icon="heart" value={ne} onChangeText={setNe} />
      <Input label="Telefone" icon="phone-call" value={te} onChangeText={(t) => setTe(formatarTelefone(t))} keyboardType="phone-pad" />

      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Button title="Salvar alterações" icon="check" onPress={salvar} loading={busy} />
      <AjudaApp role="personal" />
      <PrivacidadeDados />
      <Button title="Sair" variant="danger" icon="log-out" style={{ marginTop: 12 }} onPress={async () => { if (await confirmar({ titulo: 'Sair da conta?', texto: 'Você precisará entrar de novo com e-mail e senha.', icone: 'log-out', confirmar: 'Sair', perigo: true })) { await signOut(); router.replace('/(auth)/login'); } }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  regiao: { ...vidro, borderRadius: radius.lg, padding: 16, marginTop: 6, marginBottom: 6 },
  regiaoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  regiaoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 4 },
});
