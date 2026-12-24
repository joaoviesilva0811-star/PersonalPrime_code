import React, { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/ui/Screen';
import { SectionTitle, TopoTela } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Reveal, Tap } from '@/components/ui/Motion';
import { CartaoEsmeralda, Sheen } from '@/components/ui/Glass';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { LinhaDoTempo, PASSOS_ALUNO, PASSOS_PERSONAL } from '@/components/home/ComoFunciona';
import { brl } from '@/lib/format';
import { CONTROLADOR } from '@/lib/legal';
import {
  CANCEL_PARCIAL_MIN, CANCEL_TOTAL_H, COMISSAO_PLATAFORMA, CREDITO_FALHA_PERSONAL, CREDITO_VALIDADE_DIAS, LIBERACAO_H, LIBERACAO_NOVATO_H,
  MAX_PARTICIPANTES, NOVATO_TREINOS, OCORRENCIAS_SUSPENSAO, REPASSE_PERSONAL, RESERVA_EXPIRA_MIN, SAQUE_MINIMO, SUSPENSAO_DIAS, TOLERANCIA_ATRASO_MIN,
} from '@/lib/rules';
import { useAuth } from '@/store/authStore';
import { useSinal } from '@/store/sinalStore';
import { useTour } from '@/store/tourStore';
import { colors, fonts, radius, tipo, vidro } from '@/theme/colors';
import type { Role } from '@/types';

interface Parte { objeto: Objeto; titulo: string; texto: string; ir: () => void }
interface Duvida { p: string; r: string }

const aba = (href: string) => () => router.dismissTo(href as never);
const A = '/(aluno)/(tabs)/', P = '/(personal)/(tabs)/';

const PARTES: Record<Role, Parte[]> = {
  aluno: [
    { objeto: 'lupa', titulo: 'Início', texto: 'Procure por nome, modalidade ou bairro e filtre por preço, distância e nota.', ir: aba(`${A}busca`) },
    { objeto: 'mapa', titulo: 'Mapa', texto: 'Quem está perto de você. Pino verde quer dizer que o personal já está no local.', ir: aba(`${A}mapa`) },
    { objeto: 'cronometro', titulo: 'Treinar', texto: 'O atalho para marcar: o que treinar, quando e com quem.', ir: aba(`${A}treinar`) },
    { objeto: 'calendario', titulo: 'Treinos', texto: 'O Pix, o código de início, a conversa e a avaliação de cada treino.', ir: aba(`${A}meus-treinos`) },
    { objeto: 'prancheta', titulo: 'Perfil', texto: 'Questionário de saúde, créditos e contato de emergência.', ir: aba(`${A}perfil`) },
  ],
  personal: [
    { objeto: 'trofeu', titulo: 'Painel', texto: 'Saldo, nota, movimento da semana e os treinos de hoje.', ir: aba(`${P}dashboard`) },
    { objeto: 'calendario', titulo: 'Agenda', texto: 'Os treinos de cada dia, com o aluno, o local e a situação do pagamento.', ir: aba(`${P}agenda`) },
    { objeto: 'semaforo', titulo: 'Sinal Verde', texto: 'Ligado, mostra no mapa que você pode treinar agora. Vale por 4 horas.', ir: () => { router.dismissTo(`${P}dashboard` as never); setTimeout(() => useSinal.getState().abrir(), 380); } },
    { objeto: 'moedas', titulo: 'Carteira', texto: 'O que está guardado, o que já caiu e o saque por Pix.', ir: aba(`${P}carteira`) },
    { objeto: 'estrela', titulo: 'Conta', texto: 'Foto, galeria, apresentação, modalidades, preço e região.', ir: aba(`${P}minha-conta`) },
  ],
};

const pct = (v: number) => `${Math.round(v * 100)}%`;
/** As respostas saem das regras do app (lib/rules) e dos documentos (lib/legal). */
const DUVIDAS: Record<Role, Duvida[]> = {
  aluno: [
    { p: 'E se eu precisar desmarcar?', r: `Com ${CANCEL_TOTAL_H} horas ou mais de antecedência, volta tudo. Entre ${CANCEL_TOTAL_H} horas e ${CANCEL_PARCIAL_MIN} minutos antes, volta metade. Depois disso, nada. O app mostra quanto volta antes de você confirmar.` },
    { p: 'E se o personal cancelar ou não aparecer?', r: `Você recebe tudo de volta. Se ele cancelar com menos de 24 horas ou faltar, ganha também ${brl(CREDITO_FALHA_PERSONAL)} de crédito, que vale por ${CREDITO_VALIDADE_DIAS} dias. Passaram ${TOLERANCIA_ATRASO_MIN} minutos do horário e ele não chegou? Registre a ausência no treino, estando no local.` },
    { p: 'O Pix venceu. E agora?', r: `O Pix vale por ${RESERVA_EXPIRA_MIN} minutos. Passou disso, nada é cobrado e o horário volta para a agenda do personal. É só marcar de novo.` },
    { p: 'Posso treinar com amigos?', r: `Pode, até ${MAX_PARTICIPANTES} pessoas no mesmo treino. Ao marcar, escolha entre pagar tudo ou mandar um convite para cada um pagar a própria parte.` },
    { p: 'A entrada da academia está incluída?', r: 'Não. O valor no app é a aula com o personal. Se o local cobra entrada ou diária, ela é paga à parte, direto no local.' },
    { p: 'Por que pagar só pelo app?', r: 'Porque o valor fica guardado até o treino acontecer. Pix direto para o personal não tem reembolso nem a proteção do app.' },
    { p: 'O que o botão SOS faz?', r: 'Ele fica na central do treino, enquanto o treino acontece. Segure por um segundo: o app abre um SMS para o seu contato de emergência, com a sua localização, e mostra os botões para ligar 190 e 192.' },
  ],
  personal: [
    { p: 'Quando o dinheiro fica disponível?', r: `Assim que o aluno confirma o treino. Se ele não confirmar nem contar um problema, o valor é liberado sozinho ${LIBERACAO_H} horas depois do fim. Nos seus ${NOVATO_TREINOS} primeiros treinos, são ${LIBERACAO_NOVATO_H} horas.` },
    { p: 'Quanto eu recebo de cada treino?', r: `${pct(REPASSE_PERSONAL)} do valor. Os outros ${pct(COMISSAO_PLATAFORMA)} são a comissão do app. Um treino de R$ 100 rende R$ ${Math.round(100 * REPASSE_PERSONAL)} para você.` },
    { p: 'Como eu saco?', r: `Cadastre a sua chave Pix na Carteira. A conta precisa estar no seu CPF. O saque é a partir de ${brl(SAQUE_MINIMO)} e cai em até 2 dias úteis.` },
    { p: 'E se o aluno faltar?', r: `Registre a sua chegada no local. Depois de ${TOLERANCIA_ATRASO_MIN} minutos de tolerância, registre a falta dele: o valor é liberado normalmente para você.` },
    { p: 'E se eu precisar cancelar?', r: `O aluno recebe tudo de volta. Com menos de 24 horas de antecedência, conta como ocorrência: ${OCORRENCIAS_SUSPENSAO} em 30 dias suspendem o perfil por ${SUSPENSAO_DIAS} dias.` },
    { p: 'Por que o meu perfil ainda não aparece?', r: 'Só aparece para os alunos quem tem o CREF conferido pela nossa equipe. Enquanto isso, deixe a foto, a apresentação, o preço e a região prontos.' },
    { p: 'Posso receber por fora do app?', r: 'Não. Pagamento por fora de um treino marcado pelo app é proibido, e você perde a garantia de receber.' },
  ],
};

/** Tudo sobre como usar o app, a qualquer hora: o tutorial de novo, o passo a passo e as dúvidas. */
export default function Guia() {
  const user = useAuth((s) => s.user);
  const [aberta, setAberta] = useState<string | null>(null);
  if (!user) return <Redirect href="/" />;
  const role = user.role;
  const inicio = role === 'aluno' ? `${A}busca` : `${P}dashboard`;
  const verTutorial = () => { router.dismissTo(inicio as never); setTimeout(() => useTour.getState().iniciar(role), 380); };

  return (
    <Screen>
      <TopoTela titulo="Guia do app" onVoltar={() => (router.canGoBack() ? router.back() : router.replace(inicio as never))} />
      <Reveal i={0}>
        <CartaoEsmeralda style={{ marginTop: 22 }}>
          <Objeto3D nome="pino" size={138} flutua style={{ position: 'absolute', right: -4, top: -34 }} />
          <View style={{ paddingRight: 124, minHeight: 88, justifyContent: 'center' }}>
            <Text style={st.h}>Veja o app em um minuto</Text>
            <Text style={st.s}>O tutorial mostra cada função no lugar certo.</Text>
          </View>
          <Button title="Ver o tutorial" icon="arrow-right" onPress={verTutorial} style={{ marginTop: 16 }} />
        </CartaoEsmeralda>
      </Reveal>

      <Reveal i={1}>
        <SectionTitle>{role === 'aluno' ? 'Do Pix ao fim do treino' : 'Da reserva ao pagamento'}</SectionTitle>
        <LinhaDoTempo passos={role === 'aluno' ? PASSOS_ALUNO : PASSOS_PERSONAL} />
      </Reveal>

      <Reveal i={2}>
        <SectionTitle>Cada parte do app</SectionTitle>
        <View style={st.lista}>
          <Sheen radius={radius.xl - 1} />
          {PARTES[role].map((x, i) => (
            <Tap key={x.titulo} onPress={x.ir} scaleTo={0.985} style={[st.parte, i > 0 && st.divisa]} accessibilityRole="button" accessibilityLabel={`Abrir ${x.titulo}. ${x.texto}`}>
              <Objeto3D nome={x.objeto} size={62} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={st.t}>{x.titulo}</Text>
                <Text style={st.texto}>{x.texto}</Text>
              </View>
              <Icon name="chevron-right" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
            </Tap>
          ))}
        </View>
      </Reveal>

      <Reveal i={3}>
        <SectionTitle>Dúvidas comuns</SectionTitle>
        <View style={st.lista}>
          <Sheen radius={radius.xl - 1} />
          {DUVIDAS[role].map((d, i) => {
            const on = aberta === d.p;
            return (
              <View key={d.p} style={i > 0 && st.divisa}>
                <Tap onPress={() => { Haptics.selectionAsync().catch(() => {}); setAberta(on ? null : d.p); }} scaleTo={0.99} style={st.pergunta} accessibilityRole="button" accessibilityState={{ expanded: on }}>
                  <Text style={[st.perguntaT, on && { color: colors.mint }]}>{d.p}</Text>
                  <Icon name={on ? 'chevron-up' : 'chevron-down'} size={18} color={on ? colors.mint : colors.textSecondary} />
                </Tap>
                {on && <Animated.Text entering={FadeIn.duration(200)} style={st.resposta}>{d.r}</Animated.Text>}
              </View>
            );
          })}
        </View>
      </Reveal>

      <View style={{ gap: 10, marginTop: 22 }}>
        <Button title="Falar com o suporte" icon="mail" variant="secondary" onPress={() => { Linking.openURL(`mailto:${CONTROLADOR.email_suporte}`).catch(() => {}); }} />
        <Button title="Termos e políticas" icon="file-text" variant="ghost" onPress={() => router.push('/legal')} />
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  h: { color: colors.textPrimary, ...tipo.h1, fontSize: 24, lineHeight: 29 },
  s: { color: 'rgba(226,247,236,0.84)', fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, marginTop: 5 },
  lista: { ...vidro, borderRadius: radius.xl, overflow: 'hidden' },
  divisa: { borderTopWidth: 1, borderTopColor: colors.border },
  parte: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingLeft: 10, paddingRight: 16 },
  t: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, lineHeight: 21, letterSpacing: -0.3 },
  texto: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18.5, marginTop: 2 },
  pergunta: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 18, paddingVertical: 12 },
  perguntaT: { flex: 1, color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  resposta: { color: '#C4CFC9', fontFamily: fonts.regular, fontSize: 14, lineHeight: 21.5, paddingHorizontal: 18, paddingBottom: 18, marginTop: -2 },
});
