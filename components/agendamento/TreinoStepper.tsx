import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PulseDot } from '@/components/ui/Motion';
import { LinearGradient } from 'expo-linear-gradient';
import { accents, alpha, colors, fonts, glass, gradients, type Accent } from '@/theme/colors';
import { brl, hhmm, quando } from '@/lib/format';
import type { Agendamento, AgendamentoStatus } from '@/types';

const ETAPAS: { label: string; icon: IconName }[] = [
  { label: 'Reserva', icon: 'calendar' },
  { label: 'Pix', icon: 'qr' },
  { label: 'Código', icon: 'lock' },
  { label: 'Treino', icon: 'flame' },
  { label: 'Feito', icon: 'trophy' },
];

/** Status em que o treino seguiu até o fim do fluxo normal. */
const ENCERRADO_SEM_TREINO: AgendamentoStatus[] = ['cancelado_aluno', 'cancelado_personal', 'expirado', 'nao_realizado', 'nao_compareceu'];

/**
 * Etapa pendente do treino (as anteriores já foram cumpridas).
 * -1 = encerrado sem treino (cancelado, expirado, falta), 5 = concluído e liberado.
 */
export function etapaDoTreino(a: Agendamento): number {
  if (ENCERRADO_SEM_TREINO.includes(a.status)) return -1;
  if (a.status === 'pendente_pagamento' || a.status === 'aguardando_grupo') return 1;
  if (a.status === 'confirmado') return 2;
  if (a.status === 'em_andamento') return 3;
  return a.liberado || a.confirmado ? 5 : 4;
}

/** Tom do status para blocos de destaque. */
export function tomDoStatus(s: AgendamentoStatus): Accent {
  if (s === 'em_andamento' || s === 'confirmado' || s === 'concluido') return 'verde';
  if (s === 'cancelado_aluno' || s === 'cancelado_personal' || s === 'nao_compareceu') return 'perigo';
  if (s === 'pendente_pagamento' || s === 'aguardando_grupo') return 'branco';
  return 'prata';
}

/** Uma frase sobre o momento do treino, do ponto de vista de quem vê. */
export function textoDaEtapa(a: Agendamento, _souAluno?: boolean): string {
  const personal = a.papel === 'personal';
  const convidado = a.papel === 'convidado';
  switch (a.status) {
    case 'pendente_pagamento':
      if (personal) return 'Aguardando o Pix do aluno. Se não for pago em 30 minutos, o horário volta para a sua agenda.';
      return convidado ? 'Pague a sua parte para garantir a vaga.' : 'Pague o Pix em até 30 minutos para garantir o horário.';
    case 'aguardando_grupo': {
      const faltam = Math.max(0, a.participantes - a.vagas_pagas);
      const prazo = a.grupo_ate ? ` O grupo fecha ${quando(a.grupo_ate)}.` : '';
      if (personal) return `Turma se formando: ${a.vagas_pagas} de ${a.participantes} já pagaram.${prazo}`;
      return `${faltam === 1 ? 'Falta 1 pessoa' : `Faltam ${faltam} pessoas`} pagar a parte.${prazo}`;
    }
    case 'confirmado':
      if (personal) return a.checkin_personal_em ? `Você chegou às ${hhmm(a.checkin_personal_em)}. Peça o código de início ao aluno.` : 'Tudo pago. No local, peça o código de início ao aluno.';
      return a.checkin_aluno_em ? `Você chegou às ${hhmm(a.checkin_aluno_em)}. Mostre o código ao personal.` : 'Tudo pago. No local, mostre o código de início ao personal.';
    case 'em_andamento':
      return a.iniciado_em ? `Treino em andamento desde ${hhmm(a.iniciado_em)}. Bom treino!` : 'Treino em andamento. Bom treino!';
    case 'concluido':
      if (personal) {
        if (a.liberado) return `Pagamento liberado: ${brl(a.repasse)} na sua carteira.`;
        if (a.contestacao === 'aberta') return 'O aluno abriu uma contestação. O valor fica em análise.';
        return a.liberar_em ? `Você recebe ${brl(a.repasse)} ${quando(a.liberar_em)}, ou antes, se o aluno confirmar.` : `Você recebe ${brl(a.repasse)} assim que o aluno confirmar.`;
      }
      if (a.contestacao === 'aberta') return 'Recebemos a sua contestação. Respondemos em até 3 dias úteis.';
      if (!a.confirmado && !a.liberado && a.meu_valor > 0) return 'Treino concluído. Deu tudo certo? Confirme para liberar o pagamento.';
      return a.avaliado ? 'Treino concluído e confirmado. Obrigado!' : 'Treino concluído. Que tal avaliar?';
    case 'nao_compareceu':
      return personal ? 'Falta do aluno registrada. O valor é liberado normalmente.' : 'Falta registrada: o horário reservado foi pago ao personal.';
    case 'cancelado_personal':
      return personal ? 'Você cancelou. Quem pagou recebeu tudo de volta.' : 'O personal cancelou. Você recebe tudo de volta no mesmo Pix.';
    case 'cancelado_aluno':
      return a.meu_reembolso > 0 ? `Treino cancelado. ${brl(a.meu_reembolso)} voltam para o mesmo Pix.` : 'Treino cancelado.';
    case 'expirado':
      return a.vagas_pagas > 0 ? 'O grupo não fechou a tempo. Quem pagou recebe tudo de volta.' : 'O Pix não foi pago a tempo e o horário foi liberado.';
    case 'nao_realizado':
      return 'O treino não foi iniciado no horário. Tudo foi devolvido a quem pagou.';
  }
}

/** Linha do tempo do treino, no estilo de acompanhamento de pedido. */
export function TreinoStepper({ a, compacto = false }: { a: Agendamento; compacto?: boolean }) {
  const atual = etapaDoTreino(a);
  if (atual === -1) return null;
  return (
    <View style={styles.linha} accessibilityLabel={`Etapa ${Math.min(atual + 1, ETAPAS.length)} de ${ETAPAS.length}`}>
      {ETAPAS.map((e, i) => {
        const feito = i < atual;
        const agora = i === atual;
        return (
          <React.Fragment key={e.label}>
            {i > 0 && (i <= atual
              ? <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.trilho, compacto && styles.trilhoP]} />
              : <View style={[styles.trilho, compacto && styles.trilhoP, { backgroundColor: 'rgba(255,255,255,0.1)' }]} />)}
            <View style={{ alignItems: 'center', width: compacto ? 26 : 50 }}>
              {feito ? (
                <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.no, compacto && styles.noP, styles.noFeito]}>
                  <Icon name="check" size={compacto ? 11 : 14} color={colors.onPrimary} strokeWidth={2.6} />
                </LinearGradient>
              ) : (
                <View style={[styles.no, compacto && styles.noP, agora ? styles.noAgora : styles.noDepois]}>
                  {agora ? <PulseDot size={compacto ? 6 : 8} color={accents.verde} /> : <Icon name={e.icon} size={compacto ? 11 : 14} color={colors.textMuted} strokeWidth={2.2} />}
                </View>
              )}
              {!compacto && <Text style={[styles.rot, (feito || agora) && { color: agora ? colors.mint : colors.textPrimary }]} numberOfLines={1}>{e.label}</Text>}
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'flex-start' },
  trilho: { flex: 1, height: 2, marginTop: 15, borderRadius: 1 },
  trilhoP: { marginTop: 13 },
  no: { width: 32, height: 32, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  noP: { width: 24, height: 24, borderRadius: 8, marginTop: 2 },
  noFeito: { borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'rgba(255,255,255,0.45)' },
  noAgora: { borderColor: alpha(accents.verde, 0.6), backgroundColor: alpha(accents.verde, 0.12) },
  noDepois: { borderColor: 'rgba(255,255,255,0.1)', backgroundColor: glass.fill },
  rot: { color: colors.textMuted, fontFamily: fonts.semi, fontSize: 10, marginTop: 6, letterSpacing: 0.1 },
});
