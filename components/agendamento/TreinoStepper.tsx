import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PulseDot } from '@/components/ui/Motion';
import { accents, alpha, colors, fonts } from '@/theme/colors';
import { hhmm } from '@/lib/format';
import type { Agendamento } from '@/types';

const ETAPAS: { label: string; icon: IconName }[] = [
  { label: 'Reserva', icon: 'calendar' },
  { label: 'Pix', icon: 'qr' },
  { label: 'Check-in', icon: 'map-pin' },
  { label: 'Treino', icon: 'flame' },
  { label: 'Feito', icon: 'trophy' },
];

/** Etapa pendente do treino (as anteriores já foram cumpridas). -1 = cancelado, 5 = concluído. */
export function etapaDoTreino(a: Agendamento): number {
  if (a.status.startsWith('cancelado')) return -1;
  if (a.status === 'pendente_pagamento') return 1;
  if (a.status === 'confirmado') return 2;
  if (a.status === 'em_andamento') return 3;
  return 5;
}

export function textoDaEtapa(a: Agendamento, souAluno: boolean): string {
  const e = etapaDoTreino(a);
  if (e === -1) return a.status === 'cancelado_personal' ? 'Cancelado pelo personal' : 'Treino cancelado';
  if (e === 1) return souAluno ? 'Pague o Pix para garantir o horário.' : 'Aguardando o pagamento do aluno.';
  const meu = souAluno ? a.checkin_aluno_em : a.checkin_personal_em;
  const outro = souAluno ? a.checkin_personal_em : a.checkin_aluno_em;
  if (e === 2 && meu) return `Check-in feito às ${hhmm(meu)}. Esperando ${souAluno ? 'o personal' : 'o aluno'} chegar.`;
  if (e === 2 && outro) return `${souAluno ? 'O personal' : 'O aluno'} já chegou. Faça seu check-in.`;
  if (e === 2) return `Confirmado para ${hhmm(a.inicio)}. Faça check-in ao chegar no local.`;
  if (e === 3) return 'Treino em andamento. Bom treino!';
  return a.avaliado || !souAluno ? 'Treino concluído' : 'Treino concluído. Que tal avaliar?';
}

/** Linha do tempo do treino, no estilo de acompanhamento de pedido. */
export function TreinoStepper({ a, compacto = false }: { a: Agendamento; compacto?: boolean }) {
  const atual = etapaDoTreino(a);
  if (atual === -1) return null;
  return (
    <View style={styles.linha}>
      {ETAPAS.map((e, i) => {
        const feito = i < atual;
        const agora = i === atual;
        const cor = feito ? accents.verde : agora ? accents.verde : colors.border;
        return (
          <React.Fragment key={e.label}>
            {i > 0 && <View style={[styles.trilho, { backgroundColor: i <= atual ? accents.verde : colors.border }]} />}
            <View style={{ alignItems: 'center', width: compacto ? 28 : 52 }}>
              <View style={[styles.no, compacto && styles.noP, { borderColor: cor, backgroundColor: feito ? accents.verde : agora ? alpha(accents.verde, 0.14) : 'transparent' }]}>
                {agora ? <PulseDot size={compacto ? 6 : 8} color={accents.verde} /> : <Icon name={feito ? 'check' : e.icon} size={compacto ? 12 : 14} color={feito ? '#071009' : colors.textMuted} strokeWidth={2.4} />}
              </View>
              {!compacto && <Text style={[styles.rot, (feito || agora) && { color: agora ? accents.verde : colors.textPrimary }]} numberOfLines={1}>{e.label}</Text>}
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
  no: { width: 32, height: 32, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  noP: { width: 26, height: 26, borderRadius: 9, marginTop: 2 },
  rot: { color: colors.textMuted, fontFamily: fonts.semi, fontSize: 10, marginTop: 6 },
});
