import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Reveal } from '@/components/ui/Motion';
import { alpha, colors, fonts, radius } from '@/theme/colors';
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
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12} accessibilityLabel="Voltar" style={{ marginBottom: 20 }}>
        <Icon name="arrow-left" size={24} />
      </Pressable>
      <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 27, letterSpacing: -0.9 }}>Termos e políticas</Text>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 8 }}>
        Versão de {VERSAO_DOCS.split('-').reverse().join('/')}.
      </Text>
      {user?.contratoAceitoEm && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: alpha(colors.primary, 0.24), borderTopColor: alpha(colors.primary, 0.42), backgroundColor: alpha(colors.primary, 0.07) }}>
          <Icon name="check-circle" size={18} color={colors.mint} />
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
              <Icon name={g.icon} size={18} color={meu || pub === 'todos' ? colors.mint : colors.textMuted} />
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, marginLeft: 10, letterSpacing: -0.4 }}>{g.titulo}</Text>
              {meu && <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 12, marginLeft: 10 }}>seu perfil</Text>}
            </View>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginTop: 4, marginBottom: 8 }}>{g.sub}</Text>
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
        );
      })}
    </Screen>
  );
}
