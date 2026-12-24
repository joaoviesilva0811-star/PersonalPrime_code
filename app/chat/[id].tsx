import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Avatar, BotaoVoltar, Empty } from '@/components/ui/Common';
import { Tap } from '@/components/ui/Motion';
import { semContorno } from '@/components/ui/Input';
import { GlowBackdrop } from '@/components/ui/Screen';
import { LinearGradient } from 'expo-linear-gradient';
import { accents, alpha, colors, fonts, glass, gradients, poco, radius, selecao } from '@/theme/colors';
import { api } from '@/lib/api';
import { diaRelativo, hhmm } from '@/lib/format';
import { useAuth } from '@/store/authStore';
import type { Agendamento, Mensagem } from '@/types';

/** Primeiras mensagens prontas: o toque só preenche o campo, quem envia é a pessoa. */
const DO_ALUNO = ['Oi! Onde a gente se encontra?', 'O que eu preciso levar?', 'Tenho uma dúvida sobre o treino'];
const DO_PERSONAL = ['Oi! Te espero na entrada.', 'Leve água e uma toalha.', 'Tem alguma dor ou limitação?'];

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuth((s) => s.user)!;
  const [a, setA] = useState<Agendamento | null>(null);
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const list = useRef<FlatList>(null);
  const campo = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => { api.getAgendamento(id).then(setA); api.listMensagens(id).then(setMsgs); }, [id]);
  useEffect(() => api.subscribeMensagens(id, setMsgs), [id]);
  useEffect(() => { setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80); }, [msgs.length]);
  useEffect(() => { if (!erro) return; const t = setTimeout(() => setErro(''), 6000); return () => clearTimeout(t); }, [erro]);

  // o chat abre depois do pagamento e segue aberto até o fim do treino (mesma regra do banco)
  const liberado = !!a && ['aguardando_grupo', 'confirmado', 'em_andamento', 'concluido', 'nao_compareceu'].includes(a.status);
  const souPersonal = user.role === 'personal';
  const grupo = !!a && a.participantes > 1;
  const nome = a ? (souPersonal ? (grupo ? `Turma de ${a.participantes}` : a.aluno_nome) : a.personal_nome) : '';

  const enviar = async () => {
    const t = txt.trim();
    if (!t) return;
    setTxt(''); setErro('');
    try { await api.enviarMensagem(id, t); } catch (e: any) { setErro(e.message); setTxt(t); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <GlowBackdrop />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <BotaoVoltar />
          <View style={{ marginLeft: 12 }}><Avatar uri={!souPersonal ? a?.personal_avatar : undefined} nome={nome || '?'} size={38} /></View>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, letterSpacing: -0.2 }} numberOfLines={1}>{nome}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }} numberOfLines={1}>{a ? `Treino ${diaRelativo(a.inicio).toLowerCase()} às ${hhmm(a.inicio)}` : 'Chat do treino'}{grupo && a ? ` · ${a.nomes.join(', ')}` : ''}</Text>
          </View>
          {a && (
            <Tap onPress={() => router.push(souPersonal ? `/(personal)/agendamento/${a.id}` : `/(aluno)/agendamento/${a.id}`)} hitSlop={10} scaleTo={0.9} accessibilityRole="button" accessibilityLabel="Ver treino" style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fillStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="calendar" size={17} color={colors.textPrimary} />
            </Tap>
          )}
        </View>
        {liberado && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, padding: 10, borderRadius: radius.md, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight }}>
            <Icon name="shield" size={16} color={colors.mint} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>Chat protegido. </Text>
              Telefones, links e pedidos de Pix por fora são bloqueados. Pagamento, só pelo app.
            </Text>
          </View>
        )}

        {!liberado ? (
          <Empty objeto="cadeado" title={a && ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado'].includes(a.status) ? 'Chat encerrado' : 'O chat abre depois do pagamento'} text={a && ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado'].includes(a.status) ? 'Este treino não aconteceu, então a conversa foi fechada.' : 'Assim que o Pix for confirmado, vocês podem combinar os detalhes por aqui, com segurança.'} />
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <FlatList
              ref={list}
              data={msgs}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 16, gap: 8 }}
              ListEmptyComponent={
                <Empty objeto="balao" title="Diga olá!" text="Combine o ponto de encontro, o que levar e o foco do treino.">
                  <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 18 }}>
                    {(souPersonal ? DO_PERSONAL : DO_ALUNO).map((t) => (
                      <Tap key={t} onPress={() => { setTxt(t); campo.current?.focus(); }} scaleTo={0.97} style={{ alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 11, borderRadius: radius.pill, backgroundColor: selecao.fundo, borderWidth: 1, borderColor: 'rgba(61,214,140,0.3)', borderTopColor: selecao.borda }} accessibilityRole="button" accessibilityLabel={`Usar a mensagem: ${t}`}>
                        <Text style={{ color: selecao.texto, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 }}>{t}</Text>
                      </Tap>
                    ))}
                  </View>
                </Empty>
              }
              renderItem={({ item }) => {
                const meu = item.autor_id === user.id;
                const doPersonal = !!a && item.autor_id === a.personal_profile_id;
                // a minha mensagem: esmeralda tingido com texto claro (o verde sólido fica para o botão de enviar)
                return (
                  <Animated.View entering={FadeIn.duration(220)} style={{ alignSelf: meu ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: meu ? 'rgba(61,214,140,0.16)' : glass.fill, borderRadius: radius.lg, borderBottomRightRadius: meu ? 6 : radius.lg, borderBottomLeftRadius: meu ? radius.lg : 6, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: meu ? 'rgba(61,214,140,0.3)' : glass.border, borderTopColor: meu ? 'rgba(151,239,197,0.45)' : glass.highlight }}>
                    {grupo && !meu && <Text style={{ color: doPersonal ? colors.mint : colors.textSecondary, fontFamily: fonts.semi, fontSize: 12, marginBottom: 3 }}>{doPersonal ? a!.personal_nome.split(' ')[0] : 'Turma'}</Text>}
                    <Text style={{ color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21 }}>{item.texto}</Text>
                    <Text style={{ color: meu ? 'rgba(151,239,197,0.75)' : colors.textMuted, fontFamily: fonts.regular, fontSize: 11, marginTop: 4, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{hhmm(item.criado_em)}</Text>
                  </Animated.View>
                );
              }}
            />
            {!!erro && (
              <Animated.View entering={FadeIn.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 8, padding: 10, borderRadius: radius.md, backgroundColor: alpha(accents.perigo, 0.1), borderWidth: 1, borderColor: alpha(accents.perigo, 0.35), borderLeftWidth: 3, borderLeftColor: colors.error }}>
                <Icon name="shield-off" size={15} color={colors.error} />
                <Text style={{ color: '#FFD2D3', fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, flex: 1 }}>{erro}</Text>
              </Animated.View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: glass.highlight, backgroundColor: colors.surfaceSolid }}>
              <TextInput ref={campo} value={txt} onChangeText={setTxt} placeholder="Mensagem" placeholderTextColor={colors.textMuted} multiline {...(Platform.OS === 'web' ? { rows: 1 } : null)} selectionColor={colors.primary} style={{ flex: 1, maxHeight: 110, minHeight: 46, ...poco, borderRadius: 23, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, color: colors.textPrimary, fontFamily: fonts.regular, fontSize: 14.5, ...semContorno }} accessibilityLabel="Escrever mensagem" />
              <Tap onPress={enviar} disabled={!txt.trim()} scaleTo={0.9} style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', backgroundColor: txt.trim() ? colors.primary : 'rgba(255,255,255,0.06)', borderWidth: txt.trim() ? 0 : 1, borderColor: glass.border, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel="Enviar" accessibilityState={{ disabled: !txt.trim() }}>
                {txt.trim() ? (
                  <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="send" size={20} color={colors.onPrimary} />
                  </LinearGradient>
                ) : <Icon name="send" size={20} color={colors.textDisabled} />}
              </Tap>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}
