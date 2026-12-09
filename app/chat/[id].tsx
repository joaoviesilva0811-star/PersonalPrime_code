import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Avatar, Empty } from '@/components/ui/Common';
import { semContorno } from '@/components/ui/Input';
import { GlowBackdrop } from '@/components/ui/Screen';
import { accents, alpha, colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { diaRelativo, hhmm } from '@/lib/format';
import { useAuth } from '@/store/authStore';
import type { Agendamento, Mensagem } from '@/types';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuth((s) => s.user)!;
  const [a, setA] = useState<Agendamento | null>(null);
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [txt, setTxt] = useState('');
  const [erro, setErro] = useState('');
  const list = useRef<FlatList>(null);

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
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} accessibilityLabel="Voltar"><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
          <View style={{ marginLeft: 14 }}><Avatar uri={!souPersonal ? a?.personal_avatar : undefined} nome={nome || '?'} size={38} /></View>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 }} numberOfLines={1}>{nome}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 }} numberOfLines={1}>{a ? `Treino ${diaRelativo(a.inicio).toLowerCase()} às ${hhmm(a.inicio)}` : 'Chat do treino'}{grupo && a ? ` · ${a.nomes.join(', ')}` : ''}</Text>
          </View>
          {a && (
            <Pressable onPress={() => router.push(souPersonal ? `/(personal)/agendamento/${a.id}` : `/(aluno)/agendamento/${a.id}`)} hitSlop={10} accessibilityLabel="Ver treino" style={{ width: 38, height: 38, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="calendar" size={17} color={colors.textPrimary} />
            </Pressable>
          )}
        </View>
        {liberado && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, padding: 10, borderRadius: radius.md, backgroundColor: alpha(accents.verde, 0.07), borderWidth: 1, borderColor: alpha(accents.verde, 0.22) }}>
            <Icon name="shield" size={16} color={accents.verde} />
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>Chat protegido. </Text>
              Telefones, links e pedidos de Pix por fora são bloqueados. Pagamento, só pelo app.
            </Text>
          </View>
        )}

        {!liberado ? (
          <Empty icon="lock" title={a && ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado'].includes(a.status) ? 'Chat encerrado' : 'O chat abre depois do pagamento'} text={a && ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado'].includes(a.status) ? 'Este treino não aconteceu, então a conversa foi fechada.' : 'Assim que o Pix for confirmado, vocês podem combinar os detalhes por aqui, com segurança.'} />
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <FlatList
              ref={list}
              data={msgs}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 16, gap: 8 }}
              ListEmptyComponent={<Empty icon="message-circle" title="Diga olá!" text="Combine o ponto de encontro, o que levar e o foco do treino." />}
              renderItem={({ item }) => {
                const meu = item.autor_id === user.id;
                const doPersonal = !!a && item.autor_id === a.personal_profile_id;
                return (
                  <View style={{ alignSelf: meu ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: meu ? colors.primary : colors.surface, borderRadius: radius.lg, borderBottomRightRadius: meu ? 4 : radius.lg, borderBottomLeftRadius: meu ? radius.lg : 4, paddingHorizontal: 14, paddingVertical: 10, borderWidth: meu ? 0 : 1, borderColor: colors.border }}>
                    {grupo && !meu && <Text style={{ color: doPersonal ? accents.verde : colors.textSecondary, fontFamily: fonts.semi, fontSize: 11, marginBottom: 3 }}>{doPersonal ? a!.personal_nome.split(' ')[0] : 'Turma'}</Text>}
                    <Text style={{ color: meu ? '#04120A' : colors.textPrimary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 }}>{item.texto}</Text>
                    <Text style={{ color: meu ? 'rgba(6,19,11,0.6)' : colors.textMuted, fontFamily: fonts.regular, fontSize: 10, marginTop: 4, textAlign: 'right' }}>{hhmm(item.criado_em)}</Text>
                  </View>
                );
              }}
            />
            {!!erro && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginBottom: 8, padding: 10, borderRadius: radius.md, backgroundColor: alpha(accents.perigo, 0.1), borderWidth: 1, borderColor: alpha(accents.perigo, 0.35) }}>
                <Icon name="shield-off" size={15} color={colors.error} />
                <Text style={{ color: colors.error, fontFamily: fonts.medium, fontSize: 12, lineHeight: 17, flex: 1 }}>{erro}</Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', padding: 12, gap: 10, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
              <TextInput value={txt} onChangeText={setTxt} placeholder="Mensagem" placeholderTextColor={colors.textMuted} multiline style={{ flex: 1, maxHeight: 110, backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 10, color: colors.textPrimary, fontFamily: fonts.regular, ...semContorno }} accessibilityLabel="Escrever mensagem" />
              <Pressable onPress={enviar} disabled={!txt.trim()} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: txt.trim() ? colors.primary : colors.border, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Enviar"><Icon name="send" size={20} color="#04120A" /></Pressable>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </View>
  );
}
