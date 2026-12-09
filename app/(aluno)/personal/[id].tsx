import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View, Share } from 'react-native';
import { Image } from 'expo-image';
import { BrandCover } from '@/components/ui/BrandCover';
import { BotaoFavorito } from '@/components/personal/BotaoFavorito';
import { Reveal } from '@/components/ui/Motion';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, Empty, SectionTitle, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { MiniMap } from '@/components/mapa/MiniMap';
import { accents, alpha, colors, fonts, glass, radius } from '@/theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { TagCor } from '@/components/brand/Tile';
import { modalidade } from '@/lib/modalidades';
import { api } from '@/lib/api';
import { brl, dataCurta } from '@/lib/format';
import type { Avaliacao, PersonalResumo } from '@/types';

const topo = { position: 'absolute' as const, top: 54, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(3,8,6,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderTopColor: 'rgba(255,255,255,0.3)', alignItems: 'center' as const, justifyContent: 'center' as const };

/** Compartilha o perfil com um link que abre direto no app. */
async function compartilhar(p: PersonalResumo) {
  const mods = p.especialidades.slice(0, 2).map((e) => modalidade(e).nome).join(' e ');
  const link = `personalprime://personal/${p.id}`;
  try {
    await Share.share({ title: `${p.nome} no Personal Prime`, message: `Treine com ${p.nome}${mods ? `, personal de ${mods}` : ''}, no Personal Prime (CREF ${p.cref}, nota ${p.rating.toFixed(1)}). ${brl(p.preco_hora)} a sessão. Abra no app: ${link}` });
  } catch { /* a pessoa fechou o compartilhamento */ }
}

export default function PersonalPerfil() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [p, setP] = useState<PersonalResumo | null>(null);
  const [avs, setAvs] = useState<Avaliacao[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setP(await api.getPersonal(id)); setAvs(await api.listAvaliacoes(id)); } finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <Screen><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></Screen>;
  if (!p) return <Screen><Empty icon="user-x" title="Personal não encontrado" text="Este perfil pode ter sido pausado. Volte e escolha outro profissional." /></Screen>;
  const mod = modalidade(p.especialidades[0] ?? '');

  return (
    <Screen padded={false} edges={[]} footer={
      <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View><Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 }}>sessão de 1 hora</Text><Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.6 }}>{brl(p.preco_hora)}</Text></View>
        <Button title={p.disponivel || p.sinal_verde_ativo ? 'Escolher horário' : 'Ver próximos horários'} icon="calendar" onPress={() => router.push(`/(aluno)/agendar/${p.id}`)} style={{ flex: 1 }} />
      </View>
    }>
      <View>
        <View style={{ width: '100%', height: 330 }}>
          <BrandCover />
          {(p.avatar_url || p.galeria_urls[0]) ? <Image source={{ uri: p.avatar_url || p.galeria_urls[0] }} style={{ width: '100%', height: 330 }} contentFit="cover" transition={400} /> : null}
        </View>
        <LinearGradient pointerEvents="none" colors={[alpha(accents[mod.cor], 0.2), 'rgba(3,8,6,0.05)', alpha(colors.background, 0.92)]} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <Pressable onPress={() => router.back()} style={[topo, { left: 16 }]} accessibilityLabel="Voltar">
          <Icon name="arrow-left" size={22} color={colors.textPrimary} />
        </Pressable>
        <View style={{ position: 'absolute', top: 54, right: 16, flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => compartilhar(p)} style={[topo, { position: 'relative', top: 0 }]} accessibilityRole="button" accessibilityLabel={`Compartilhar o perfil de ${p.nome}`}>
            <Icon name="share-2" size={20} color={colors.textPrimary} />
          </Pressable>
          <BotaoFavorito personalId={p.id} nome={p.nome} tamanho={42} />
        </View>
      </View>

      <View style={{ marginTop: -36, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.8 }}>{p.nome}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginVertical: 4 }}>CREF {p.cref}</Text>
            <StarRating value={p.rating} count={p.total_avaliacoes} size={15} />
          </View>
          <Badge label="CREF verificado" icon="award" color={accents.branco} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
          {p.sinal_verde_ativo && <Badge label={p.sinal_verde_local ? `Sinal Verde · ${p.sinal_verde_local}` : 'Sinal Verde ativo'} icon="radio" color={accents.verde} />}
          {p.disponivel && <Badge label={p.mensagem_disponibilidade || 'Aceitando alunos'} icon="calendar" color={accents.branco} />}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {p.especialidades.map((e) => { const m = modalidade(e); return <TagCor key={e} label={m.nome} cor={m.cor} icon={m.icon} />; })}
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          {[
            { v: p.total_avaliacoes ? p.rating.toFixed(1) : 'Novo', l: 'nota', icon: 'star' as const, cor: accents.branco },
            { v: String(p.total_avaliacoes), l: p.total_avaliacoes === 1 ? 'avaliação' : 'avaliações', icon: 'message-circle' as const, cor: accents.branco },
            { v: brl(p.preco_hora).replace(',00', ''), l: 'por hora', icon: 'wallet' as const, cor: accents.verde },
          ].map((x) => (
            <View key={x.l} style={{ flex: 1, padding: 12, borderRadius: radius.md, backgroundColor: alpha(x.cor, 0.05), borderWidth: 1, borderColor: alpha(x.cor, 0.15), borderTopColor: alpha(x.cor, 0.3) }}>
              <Icon name={x.icon} size={16} color={x.cor === accents.verde ? colors.mint : x.cor} />
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.5, marginTop: 8 }}>{x.v}</Text>
              <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 }}>{x.l}</Text>
            </View>
          ))}
        </View>

        <SectionTitle>Sobre</SectionTitle>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22 }}>{p.bio}</Text>

        {p.galeria_urls.length > 0 && (<>
          <SectionTitle>Galeria</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {p.galeria_urls.map((u, i) => (
              <View key={i} style={{ width: 200, height: 140, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight }}>
                <BrandCover mark={false} />
                <Image source={{ uri: u }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={300} />
              </View>
            ))}
          </ScrollView>
        </>)}

        <SectionTitle>Região de atuação</SectionTitle>
        <MiniMap latitude={p.latitude} longitude={p.longitude} />
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 8 }}>{p.bairro}{p.sinal_verde_local ? ` · agora em ${p.sinal_verde_local}` : ''}</Text>

        <SectionTitle>{`Avaliações (${p.total_avaliacoes})`}</SectionTitle>
        {avs.length > 0 && (
          <View style={{ marginBottom: 14, gap: 6 }}>
            {[5, 4, 3, 2, 1].map((n) => {
              const q = avs.filter((a) => a.nota === n).length;
              return (
                <View key={n} style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 12, width: 14 }}>{n}</Text>
                  <Icon name="star" size={11} color={accents.branco} fill strokeWidth={1.6} />
                  <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: 10, overflow: 'hidden' }}>
                    <View style={{ width: `${(q / avs.length) * 100}%`, height: 6, borderRadius: 3, backgroundColor: accents.branco }} />
                  </View>
                  <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11, width: 22, textAlign: 'right' }}>{q}</Text>
                </View>
              );
            })}
          </View>
        )}
        {avs.length === 0 ? <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular }}>Ainda sem avaliações.</Text> : avs.map((a, i) => (
          <Reveal key={a.id} i={i}><Card style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Avatar nome={a.aluno_nome} size={36} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>{a.aluno_nome}</Text>
                <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11 }}>{dataCurta(a.created_at)}</Text>
              </View>
              <StarRating value={a.nota} size={12} numero={false} />
            </View>
            {!!a.comentario && <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 20 }}>{a.comentario}</Text>}
          </Card></Reveal>
        ))}
      </View>
    </Screen>
  );
}
