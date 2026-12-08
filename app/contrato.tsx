import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { Checkbox, InlineAlert } from '@/components/ui/Common';
import { GlowBackdrop } from '@/components/ui/Screen';
import { Marca } from '@/components/brand/Marca';
import { colors, fonts, radius } from '@/theme/colors';
import { useAuth } from '@/store/authStore';
import { CONTROLADOR, VERSAO_DOCS, contratoDe, docsDoAceite, getDoc } from '@/lib/legal';

/** Contrato obrigatório: exibido depois do cadastro/login e antes de qualquer tela do app. */
export default function Contrato() {
  const { user, aceitarContrato, signOut } = useAuth();
  const [leu, setLeu] = useState(false);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const progresso = useSharedValue(0);
  const barra = useAnimatedStyle(() => ({ width: `${progresso.value * 100}%` }));
  const scroll = useRef<any>(null);

  const role = user?.role ?? 'aluno';
  const contrato = getDoc(contratoDe(role))!;
  const anexos = useMemo(() => docsDoAceite(role).filter((d) => d !== contrato.id).map((d) => getDoc(d)!), [role, contrato.id]);

  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.contratoAceitoEm) return <Redirect href="/" />;

  const aceitar = async () => {
    setErro('');
    setBusy(true);
    try { await aceitarContrato(); router.replace('/'); }
    catch (e: any) { setErro(e.message); }
    finally { setBusy(false); }
  };
  const recusar = async () => { await signOut(); router.replace('/(auth)/login'); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <GlowBackdrop />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <View style={s.top}>
          <View style={s.mark}><Marca altura={30} /></View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.kicker}>Antes de começar, {user.nome.split(' ')[0]}</Text>
            <Text style={s.titulo} numberOfLines={2}>{contrato.titulo}</Text>
          </View>
        </View>
        <View style={s.track}><Animated.View style={[s.fill, barra]} /></View>

        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: 20, paddingBottom: 28 }}
          scrollEventThrottle={32}
          onScroll={({ nativeEvent: n }) => {
            const max = Math.max(1, n.contentSize.height - n.layoutMeasurement.height);
            const v = Math.min(1, n.contentOffset.y / max);
            progresso.value = withTiming(v, { duration: 120 });
            if (v > 0.97 && !leu) setLeu(true);
          }}
          onContentSizeChange={(_w, h) => { if (h < 700) setLeu(true); }}
        >
          <Text style={s.resumo}>{contrato.resumo} Leia até o fim para aceitar. Versão de {VERSAO_DOCS.split('-').reverse().join('/')}.</Text>
          {contrato.blocos.map((b) => (
            <View key={b.h} style={{ marginTop: 22 }}>
              <Text style={s.h}>{b.h}</Text>
              {b.p.map((t, i) => <Text key={i} style={s.p}>{t}</Text>)}
            </View>
          ))}

          <Text style={[s.h, { marginTop: 30 }]}>Documentos que fazem parte deste contrato</Text>
          <View style={s.anexos}>
            {anexos.map((d, i) => (
              <Pressable key={d.id} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: d.id } })} accessibilityRole="link"
                style={({ pressed }) => [s.anexo, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }, pressed && { opacity: 0.6 }]}>
                <Icon name="file-text" size={18} color={colors.primary} />
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <Text style={s.anexoT}>{d.titulo}</Text>
                  <Text style={s.anexoR} numberOfLines={2}>{d.resumo}</Text>
                </View>
                <Icon name="chevron-right" size={16} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
          <Text style={[s.p, { fontSize: 12, marginTop: 14 }]}>Dúvidas antes de aceitar: {CONTROLADOR.email_suporte}</Text>
        </ScrollView>

        <View style={s.footer}>
          {!!erro && <InlineAlert>{erro}</InlineAlert>}
          {leu ? (
            <Checkbox checked={ok} onChange={setOk} label={`Li e aceito o ${contrato.titulo} e os documentos listados. Declaro ter 18 anos ou mais.`} />
          ) : (
            <Pressable onPress={() => scroll.current?.scrollToEnd({ animated: true })} style={s.hint} accessibilityRole="button">
              <Icon name="chevron-down" size={16} color={colors.textSecondary} />
              <Text style={s.hintT}>Role até o fim para liberar o aceite</Text>
            </Pressable>
          )}
          <Button title="Aceitar e continuar" icon="check" onPress={aceitar} disabled={!leu || !ok} loading={busy} />
          <Pressable onPress={recusar} style={{ alignSelf: 'center', paddingVertical: 12, marginTop: 4 }} accessibilityRole="button">
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13 }}>Não aceito, sair</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  mark: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(58,180,108,0.45)', backgroundColor: '#050806', alignItems: 'center', justifyContent: 'center' },
  kicker: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 21, letterSpacing: -0.4, marginTop: 2 },
  track: { height: 2, backgroundColor: colors.border },
  fill: { height: 2, backgroundColor: colors.primary },
  resumo: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  h: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16, marginBottom: 8 },
  p: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, marginBottom: 8 },
  anexos: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  anexo: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 14 },
  anexoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  anexoR: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, marginTop: 2 },
  footer: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12, paddingVertical: 6 },
  hintT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13, marginLeft: 6 },
});
