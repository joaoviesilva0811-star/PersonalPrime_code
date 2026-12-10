import React, { useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotaoVoltar, Empty } from '@/components/ui/Common';
import { colors, fonts, kicker, radius, tipo, vidro } from '@/theme/colors';
import { GlowBackdrop } from '@/components/ui/Screen';
import { CONTROLADOR, VERSAO_DOCS, getDoc } from '@/lib/legal';

export default function DocLegal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = getDoc(String(doc));
  const scroll = useRef<any>(null);
  const pos = useRef<number[]>([]);
  const voltar = () => (router.canGoBack() ? router.back() : router.replace('/legal'));
  if (!d) return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}><View style={{ padding: 20 }}><BotaoVoltar onPress={voltar} /></View><Empty icon="file-text" title="Documento não encontrado" /></SafeAreaView>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <GlowBackdrop />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <BotaoVoltar onPress={voltar} />
        <Text numberOfLines={1} style={{ flex: 1, color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, marginLeft: 12 }}>{d.titulo}</Text>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Text style={{ color: colors.textPrimary, ...tipo.h1 }}>{d.titulo}</Text>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.medium, fontSize: 12, marginTop: 8 }}>Vigente desde {VERSAO_DOCS.split('-').reverse().join('/')}</Text>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, marginTop: 14 }}>{d.resumo}</Text>

        {d.blocos.length > 4 && (
          <View style={{ marginTop: 22, padding: 16, borderRadius: radius.md, ...vidro }}>
            <Text style={{ ...kicker, color: colors.textMuted, marginBottom: 8 }}>Nesta página</Text>
            {d.blocos.map((b, i) => (
              <Pressable key={b.h} onPress={() => scroll.current?.scrollTo({ y: (pos.current[i] ?? 0) - 12, animated: true })} style={{ paddingVertical: 6 }}>
                <Text style={{ color: colors.mint, fontFamily: fonts.medium, fontSize: 14 }}>{b.h}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {d.blocos.map((b, i) => (
          <View key={b.h} onLayout={(e) => { pos.current[i] = e.nativeEvent.layout.y; }} style={{ marginTop: 28 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, letterSpacing: -0.3, marginBottom: 10 }}>{b.h}</Text>
            {b.p.map((t, j) => (
              <Text key={j} style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 15, lineHeight: 24, marginBottom: 10 }}>{t}</Text>
            ))}
          </View>
        ))}

        <View style={{ marginTop: 28, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 20 }}>
            Dúvidas sobre este documento: {CONTROLADOR.email_suporte}. Assuntos de dados pessoais: {CONTROLADOR.email_privacidade}.
          </Text>
          <Pressable onPress={() => router.push('/legal')} style={{ marginTop: 14 }} accessibilityRole="link">
            <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 14 }}>Ver todos os documentos</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
