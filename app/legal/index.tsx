import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Motion';
import { colors, fonts, radius, selecao, tipo, vidro } from '@/theme/colors';
import { BotaoVoltar } from '@/components/ui/Common';
import { VERSAO_DOCS, docsDoPublico, type Publico } from '@/lib/legal';
import { useAuth } from '@/store/authStore';

const GRUPOS: Record<Publico, { titulo: string; sub: string; icon: IconName }> = {
  aluno: { titulo: 'Para alunos', sub: 'Quem contrata treinos pelo app.', icon: 'user' },
  personal: { titulo: 'Para personal trainers', sub: 'Profissionais que divulgam seu trabalho e atendem pelo app.', icon: 'award' },
  todos: { titulo: 'Para todos', sub: 'Regras gerais, dados pessoais e segurança.', icon: 'shield' },
};
const dataBR = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');

export default function CentralLegal() {
  const user = useAuth((s) => s.user);
  const ordem: Publico[] = user?.role === 'personal' ? ['personal', 'todos', 'aluno'] : ['aluno', 'todos', 'personal'];
  let i = 0;

  return (
    <Screen>
      <BotaoVoltar onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ marginBottom: 20 }} />
      <Text style={{ color: colors.textPrimary, ...tipo.h1 }}>Termos e políticas</Text>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 8 }}>
        Versão de {VERSAO_DOCS.split('-').reverse().join('/')}.
      </Text>
      {user?.contratoAceitoEm && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, backgroundColor: selecao.fundo }}>
          <Icon name="check-circle" size={18} color={selecao.texto} />
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 13, marginLeft: 10, flex: 1 }}>
            Você aceitou o {user.role === 'aluno' ? 'Contrato de Uso do Aluno' : 'Contrato de Parceria do Personal'} em {dataBR(user.contratoAceitoEm)}.
          </Text>
        </View>
      )}

      {ordem.map((pub, gi) => {
        const g = GRUPOS[pub];
        const meu = pub === user?.role;
        return (
          <View key={pub} style={{ marginTop: 30 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name={g.icon} size={18} color={meu ? colors.mint : colors.textSecondary} />
              <Text style={{ color: colors.textPrimary, ...tipo.h3, fontSize: 18, marginLeft: 10 }}>{g.titulo}</Text>
              {meu && <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 12, marginLeft: 10 }}>seu perfil</Text>}
            </View>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginTop: 4, marginBottom: 12 }}>{g.sub}</Text>
            <View style={{ ...vidro, borderRadius: radius.lg, paddingHorizontal: 16, overflow: 'hidden' }}>
            {docsDoPublico(pub).map((d, di) => (
              <Reveal key={d.id} i={i++ + gi}>
                <Pressable
                  onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: d.id } })}
                  accessibilityRole="link"
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderTopWidth: di ? 1 : 0, borderTopColor: colors.border, opacity: pressed ? 0.6 : 1 })}
                >
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 }}>{d.titulo}</Text>
                    <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 3 }}>{d.resumo}</Text>
                  </View>
                  <Icon name="chevron-right" size={18} color={colors.textMuted} />
                </Pressable>
              </Reveal>
            ))}
            </View>
          </View>
        );
      })}
    </Screen>
  );
}
