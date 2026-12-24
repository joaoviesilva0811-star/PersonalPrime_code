import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View, Share } from 'react-native';
import { Image } from 'expo-image';
import { BrandCover } from '@/components/ui/BrandCover';
import { BotaoFavorito } from '@/components/personal/BotaoFavorito';
import { PulseDot, Reveal, Skeleton } from '@/components/ui/Motion';
import { BotaoFosco } from '@/components/ui/Glass';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, Empty, SectionTitle, StarRating, TopoTela } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { MiniMap } from '@/components/mapa/MiniMap';
import { accents, alpha, colors, fonts, glass, radius, selecao, tipo } from '@/theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { TagCor } from '@/components/brand/Tile';
import { modalidade } from '@/lib/modalidades';
import { api } from '@/lib/api';
import { brl, dataCurta, nota1, quando } from '@/lib/format';
import { usePrimeiroHorario } from '@/hooks/usePrimeiroHorario';
import { useJornada } from '@/store/jornadaStore';
import { Objeto3D } from '@/components/brand/Objeto3D';
import type { Avaliacao, PersonalResumo } from '@/types';

/** Compartilha o perfil com um link que abre direto no app. */
async function compartilhar(p: PersonalResumo) {
  const mods = p.especialidades.slice(0, 2).map((e) => modalidade(e).nome).join(' e ');
  const link = `personalprime://personal/${p.id}`;
  try {
    await Share.share({ title: `${p.nome} no Personal Prime`, message: `Treine com ${p.nome}${mods ? `, personal de ${mods}` : ''}, no Personal Prime (CREF ${p.cref}, nota ${nota1(p.rating)}). ${brl(p.preco_hora)} a sessão. Abra no app: ${link}` });
  } catch { /* a pessoa fechou o compartilhamento */ }
}

export default function PersonalPerfil() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [p, setP] = useState<PersonalResumo | null>(null);
  const [avs, setAvs] = useState<Avaliacao[]>([]);
  const [loading, setLoading] = useState(true);
  const livre = usePrimeiroHorario(id);
  const etapa = useJornada((s) => s.etapa);

  useEffect(() => {
    (async () => {
      try { setP(await api.getPersonal(id)); setAvs(await api.listAvaliacoes(id)); } finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <PerfilCarregando />;
  if (!p) return <Screen><TopoTela /><Empty objeto="lupa" title="Personal não encontrado" text="Este perfil pode ter sido pausado. Volte e escolha outro profissional." /></Screen>;
  const mod = modalidade(p.especialidades[0] ?? '');

  return (
    <Screen padded={false} edges={[]} footer={
      <View style={{ paddingHorizontal: 20, paddingTop: 13, paddingBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 }}>
          <View>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17 }}>Sessão de 1 hora</Text>
            <Text style={{ color: colors.textPrimary, ...tipo.numero, fontSize: 22, lineHeight: 28, letterSpacing: -0.7 }}>{brl(p.preco_hora)}</Text>
          </View>
          {livre && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, height: 30, borderRadius: 15, backgroundColor: selecao.fundo, borderWidth: 1, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo }}>
              <PulseDot size={6} />
              <Text style={{ color: selecao.texto, fontFamily: fonts.semi, fontSize: 12.5, lineHeight: 17 }} numberOfLines={1}>Livre {quando(livre)}</Text>
            </View>
          )}
        </View>
        <Button title="Escolher horário" icon="arrow-right" pulsar={etapa === 'nenhuma'} onPress={() => router.push({ pathname: '/(aluno)/agendar/[id]', params: livre ? { id: p.id, inicio: livre.toISOString() } : { id: p.id } })} />
      </View>
    }>
      <View>
        <View style={{ width: '100%', height: 330 }}>
          <BrandCover />
          {(p.avatar_url || p.galeria_urls[0]) ? <Image source={{ uri: p.avatar_url || p.galeria_urls[0] }} style={{ width: '100%', height: 330 }} contentFit="cover" transition={400} /> : null}
        </View>
        <LinearGradient pointerEvents="none" colors={[alpha(accents[mod.cor], 0.2), 'rgba(3,8,6,0.05)', alpha(colors.background, 0.92)]} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
        <BotaoFosco onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ position: 'absolute', top: 54, left: 16 }} accessibilityLabel="Voltar">
          <Icon name="arrow-left" size={20} color={colors.textPrimary} />
        </BotaoFosco>
        <View style={{ position: 'absolute', top: 54, right: 16, flexDirection: 'row', gap: 10 }}>
          <BotaoFosco onPress={() => compartilhar(p)} accessibilityLabel={`Compartilhar o perfil de ${p.nome}`}>
            <Icon name="share-2" size={19} color={colors.textPrimary} />
          </BotaoFosco>
          <BotaoFavorito personalId={p.id} nome={p.nome} tamanho={42} />
        </View>
      </View>

      <View style={{ marginTop: -36, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, ...tipo.h1, fontSize: 26, lineHeight: 32 }}>{p.nome}</Text>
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
            { v: p.total_avaliacoes ? nota1(p.rating) : 'Novo', l: 'nota', objeto: 'estrela' as const },
            { v: String(p.total_avaliacoes), l: p.total_avaliacoes === 1 ? 'avaliação' : 'avaliações', objeto: 'balao' as const },
            { v: brl(p.preco_hora).replace(',00', ''), l: 'por hora', objeto: 'moedas' as const },
          ].map((x) => (
            <View key={x.l} style={{ flex: 1, alignItems: 'center', paddingTop: 6, paddingBottom: 12, paddingHorizontal: 6, borderRadius: radius.lg, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight }}>
              <Objeto3D nome={x.objeto} size={52} />
              <Text style={{ color: colors.textPrimary, ...tipo.numero, fontSize: 19, letterSpacing: -0.5, marginTop: 2 }}>{x.v}</Text>
              <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{x.l}</Text>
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
                  <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: 10, overflow: 'hidden' }}>
                    <View style={{ width: `${(q / avs.length) * 100}%`, height: 5, borderRadius: 3, backgroundColor: 'rgba(242,245,243,0.82)' }} />
                  </View>
                  <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, width: 22, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{q}</Text>
                </View>
              );
            })}
          </View>
        )}
        {avs.length === 0 ? <Empty objeto="estrela" title="Ainda sem avaliações" text="Depois do primeiro treino, as notas dos alunos aparecem aqui." /> : avs.map((a, i) => (
          <Reveal key={a.id} i={i}><Card style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Avatar nome={a.aluno_nome} size={36} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>{a.aluno_nome}</Text>
                <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12 }}>{dataCurta(a.created_at)}</Text>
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

/** Esqueleto do perfil: a capa, o nome, os selos e os três números. */
function PerfilCarregando() {
  return (
    <Screen padded={false} edges={[]}>
      <Skeleton height={330} radiusPx={0} />
      <BotaoFosco onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ position: 'absolute', top: 54, left: 16 }} accessibilityLabel="Voltar">
        <Icon name="arrow-left" size={20} color={colors.textPrimary} />
      </BotaoFosco>
      <View style={{ marginTop: -36, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', padding: 20 }} accessibilityRole="progressbar" accessibilityLabel="Carregando o perfil">
        <Skeleton height={26} width="58%" radiusPx={8} />
        <Skeleton height={12} width="32%" radiusPx={6} style={{ marginTop: 10 }} />
        <Skeleton height={14} width="40%" radiusPx={6} style={{ marginTop: 10 }} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 18 }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} height={30} width={92} radiusPx={15} />)}
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
          {[0, 1, 2].map((i) => <View key={i} style={{ flex: 1 }}><Skeleton height={84} radiusPx={radius.md} /></View>)}
        </View>
      </View>
    </Screen>
  );
}
