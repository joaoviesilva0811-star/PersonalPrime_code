import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { BrandCover } from '@/components/ui/BrandCover';
import { Reveal } from '@/components/ui/Motion';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Badge, Card, Empty, SectionTitle, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { MiniMap } from '@/components/mapa/MiniMap';
import { colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { brl, dataCurta } from '@/lib/format';
import type { Avaliacao, PersonalResumo } from '@/types';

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
  if (!p) return <Screen><Empty icon="user-x" title="Personal não encontrado" /></Screen>;

  return (
    <Screen padded={false} edges={[]} footer={
      <View style={{ padding: 16, paddingBottom: 28, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View><Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 }}>a partir de</Text><Text style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 20 }}>{brl(p.preco_hora)}<Text style={{ fontSize: 12, color: colors.textSecondary }}>/h</Text></Text></View>
        <Button title={p.disponivel ? 'Agendar' : 'Agendar (indisponível agora)'} icon="calendar" onPress={() => router.push(`/(aluno)/agendar/${p.id}`)} style={{ flex: 1 }} />
      </View>
    }>
      <View>
        <View style={{ width: '100%', height: 330 }}>
          <BrandCover />
          {(p.avatar_url || p.galeria_urls[0]) ? <Image source={{ uri: p.avatar_url || p.galeria_urls[0] }} style={{ width: '100%', height: 330 }} contentFit="cover" transition={400} /> : null}
        </View>
        <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(11,13,12,0.35)' } as any} />
        <Pressable onPress={() => router.back()} style={{ position: 'absolute', top: 54, left: 16, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(11,13,12,0.7)', alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Voltar">
          <Icon name="arrow-left" size={22} color="#fff" />
        </Pressable>
      </View>

      <View style={{ marginTop: -36, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: colors.background, padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 24 }}>{p.nome}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginVertical: 4 }}>CREF {p.cref}</Text>
            <StarRating value={p.rating} count={p.total_avaliacoes} size={15} />
          </View>
          <Badge label="CREF verificado" icon="check-circle" />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
          {p.sinal_verde_ativo && <Badge label="Sinal Verde ativo" icon="radio" />}
          {p.disponivel && <Badge label={p.mensagem_disponibilidade || 'Disponível agora'} color={colors.info} />}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {p.especialidades.map((e) => (
            <View key={e} style={{ backgroundColor: 'rgba(62,207,110,0.1)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={{ color: colors.primary, fontFamily: fonts.semi, fontSize: 12 }}>{e}</Text>
            </View>
          ))}
        </View>

        <SectionTitle>Sobre</SectionTitle>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22 }}>{p.bio}</Text>

        {p.galeria_urls.length > 0 && (<>
          <SectionTitle>Galeria</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {p.galeria_urls.map((u, i) => (
              <View key={i} style={{ width: 200, height: 140, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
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
        {avs.length === 0 ? <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular }}>Ainda sem avaliações.</Text> : avs.map((a, i) => (
          <Reveal key={a.id} i={i}><Card style={{ marginBottom: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Avatar nome={a.aluno_nome} size={36} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>{a.aluno_nome}</Text>
                <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11 }}>{dataCurta(a.created_at)}</Text>
              </View>
              <StarRating value={a.nota} size={12} />
            </View>
            {!!a.comentario && <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 20 }}>{a.comentario}</Text>}
          </Card></Reveal>
        ))}
      </View>
    </Screen>
  );
}
