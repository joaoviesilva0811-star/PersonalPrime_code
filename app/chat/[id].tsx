import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Avatar, Empty } from '@/components/ui/Common';
import { semContorno } from '@/components/ui/Input';
import { GlowBackdrop } from '@/components/ui/Screen';
import { colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { hhmm } from '@/lib/format';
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

  const liberado = !!a && ['confirmado', 'em_andamento', 'concluido'].includes(a.status); // RN10
  const nome = a ? (user.role === 'aluno' ? a.personal_nome : a.aluno_nome) : '';

  const enviar = async () => {
    const t = txt; setTxt('');
    try { await api.enviarMensagem(id, t); } catch (e: any) { setErro(e.message); setTxt(t); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <GlowBackdrop />
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border }}>
          <Pressable onPress={() => router.back()} hitSlop={12}><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
          <View style={{ marginLeft: 14 }}><Avatar uri={user.role === 'aluno' ? a?.personal_avatar : undefined} nome={nome || '?'} size={38} /></View>
          <View style={{ marginLeft: 10 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 }}>{nome}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11 }}>Chat da sessão</Text>
          </View>
        </View>

        {!liberado ? (
          <Empty icon="lock" title="Chat bloqueado" text="O chat é liberado somente após a confirmação do pagamento — para a segurança de todos." />
        ) : (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <FlatList
              ref={list}
              data={msgs}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ padding: 16, gap: 8 }}
              ListEmptyComponent={<Empty icon="message-circle" title="Diga olá!" text="Combine detalhes do treino, local e o que levar." />}
              renderItem={({ item }) => {
                const meu = item.autor_id === user.id;
                return (
                  <View style={{ alignSelf: meu ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: meu ? colors.primary : colors.surface, borderRadius: radius.lg, borderBottomRightRadius: meu ? 4 : radius.lg, borderBottomLeftRadius: meu ? radius.lg : 4, paddingHorizontal: 14, paddingVertical: 10, borderWidth: meu ? 0 : 1, borderColor: colors.border }}>
                    <Text style={{ color: meu ? '#04120A' : colors.textPrimary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 }}>{item.texto}</Text>
                    <Text style={{ color: meu ? 'rgba(6,19,11,0.6)' : colors.textMuted, fontFamily: fonts.regular, fontSize: 10, marginTop: 4, textAlign: 'right' }}>{hhmm(item.criado_em)}</Text>
                  </View>
                );
              }}
            />
            {!!erro && <Text style={{ color: colors.error, textAlign: 'center', fontFamily: fonts.regular, fontSize: 12 }}>{erro}</Text>}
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
