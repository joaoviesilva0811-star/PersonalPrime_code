import React from 'react';
import { Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Title, Card, Empty } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { colors, fonts } from '@/theme/colors';
import { DOCS, VERSAO_DOCS, getDoc } from '@/lib/legal';
import { router } from 'expo-router';

export default function DocLegal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = getDoc(String(doc));
  if (!d) return <Screen><Empty icon="file-text" title="Documento não encontrado" /></Screen>;
  return (
    <Screen>
      <Stack.Screen options={{ title: d.titulo }} />
      <Title>{d.titulo}</Title>
      <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginBottom: 16 }}>Versão {VERSAO_DOCS}</Text>
      {d.blocos.map((b) => (
        <Card key={b.h} style={{ marginBottom: 12 }}>
          <Text style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 15, marginBottom: 8 }}>{b.h}</Text>
          {b.p.map((t, i) => <Text key={i} style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, marginBottom: 6 }}>{t}</Text>)}
        </Card>
      ))}
      <View style={{ gap: 8, marginTop: 8 }}>
        {DOCS.filter((x) => x.id !== d.id).map((x) => <Button key={x.id} title={x.titulo} variant="secondary" small onPress={() => router.replace({ pathname: '/legal/[doc]', params: { doc: x.id } })} />)}
      </View>
    </Screen>
  );
}
