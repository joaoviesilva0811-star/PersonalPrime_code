import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Chip, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { accents, alpha, colors, fonts, glass, kicker, radius, selecao, tipo } from '@/theme/colors';
import { brl, restante } from '@/lib/format';
import { faixaCancelamento, CANCEL_PARCIAL_MIN, CANCEL_PERSONAL_LIMITE_H, CREDITO_FALHA_PERSONAL, TOLERANCIA_ATRASO_MIN } from '@/lib/rules';
import { useCountdown } from '@/hooks/useCountdown';
import type { Agendamento } from '@/types';

const MOTIVOS_ALUNO = ['Imprevisto', 'Mudança de planos', 'Saúde', 'Clima', 'Outro'];
const MOTIVOS_PERSONAL = ['Imprevisto', 'Saúde', 'Local indisponível', 'Clima', 'Outro'];

/** Cancelar encerra o treino de todos? (personal, ou organizador antes de fechar / pagando tudo / em casa) */
export function cancelamentoEncerraTudo(a: Agendamento) {
  if (a.papel === 'personal') return true;
  if (a.papel !== 'organizador') return false;
  return a.status !== 'confirmado' || a.modo_pagamento === 'organizador' || a.local_tipo === 'domicilio';
}

const FAIXAS = [
  { pct: 1, titulo: 'Até 2 h antes', valor: '100%' },
  { pct: 0.5, titulo: '2 h a 30 min', valor: '50%' },
  { pct: 0, titulo: 'Menos de 30 min', valor: 'Sem reembolso' },
];

/** `pago` é o que a pessoa já pagou e ainda está guardado: um Pix aberto não promete devolução. */
export function CancelSheet({ visible, onClose, a, pago = 0, creditoUsado = 0, onConfirm }: {
  visible: boolean; onClose: () => void; a: Agendamento; pago?: number; creditoUsado?: number; onConfirm: (motivo: string) => Promise<void>;
}) {
  const souPersonal = a.papel === 'personal';
  const motivos = souPersonal ? MOTIVOS_PERSONAL : MOTIVOS_ALUNO;
  const [motivo, setMotivo] = useState(motivos[0]);
  const [busy, setBusy] = useState(false);
  const tudo = cancelamentoEncerraTudo(a);
  const confirmado = a.status === 'confirmado';
  const faixa = faixaCancelamento(new Date(a.inicio));
  const pct = confirmado ? faixa.pct : 1;
  const muda = useCountdown(confirmado && faixa.ate ? faixa.ate.toISOString() : null);
  const alguemPagou = a.vagas_pagas > 0 || a.status === 'confirmado';
  const tardio = new Date(a.inicio).getTime() - Date.now() < CANCEL_PERSONAL_LIMITE_H * 3_600_000;
  const devolve = Math.round(pago * pct * 100) / 100;
  const titulo = tudo ? 'Cancelar treino' : 'Sair do treino';

  return (
    <Sheet visible={visible} onClose={onClose} title={titulo}>
      {souPersonal ? (
        <View style={[styles.caixa, tardio && alguemPagou ? styles.caixaPerigo : null]}>
          <Text style={styles.rotulo}>{alguemPagou ? 'QUEM PAGOU RECEBE' : 'NINGUÉM PAGOU AINDA'}</Text>
          <Text style={styles.grande}>{alguemPagou ? '100% de volta' : 'Sem cobrança'}</Text>
          <Text style={styles.txt}>
            {alguemPagou
              ? tardio
                ? `Faltam menos de ${CANCEL_PERSONAL_LIMITE_H} h: cada aluno também ganha ${brl(CREDITO_FALHA_PERSONAL)} em crédito, e o cancelamento conta como ocorrência no seu perfil. Três ocorrências em 30 dias suspendem o perfil por 7 dias.`
                : 'O reembolso volta para o mesmo Pix de cada aluno. Com mais de 24 h de antecedência, não há penalidade.'
              : 'O horário volta a ficar livre na sua agenda.'}
          </Text>
        </View>
      ) : (
        <>
          <View style={[styles.caixa, pct === 0 && pago > 0 ? styles.caixaPerigo : null]}>
            <Text style={styles.rotulo}>{pago > 0 ? 'VOCÊ RECEBE DE VOLTA' : 'NADA FOI COBRADO'}</Text>
            <Text style={[styles.grande, { color: pct === 0 && pago > 0 ? '#FF9FA2' : colors.textPrimary }]}>{brl(devolve)}</Text>
            <Text style={styles.txt}>
              {pago <= 0
                ? 'A reserva é desfeita e o Pix pendente deixa de valer.'
                : pct === 0
                  ? `Com menos de ${CANCEL_PARCIAL_MIN} minutos de antecedência, o valor não volta. Se for só um atraso, avise pelo chat: a tolerância é de ${TOLERANCIA_ATRASO_MIN} minutos.`
                  : `${Math.round(pct * 100)}% do que você pagou, no mesmo Pix${creditoUsado > 0 ? ' (a parte paga com crédito volta como crédito)' : ''}.`}
              {tudo && a.participantes > 1 && a.vagas_pagas > 1 ? ' Os outros participantes recebem tudo de volta.' : ''}
              {!tudo && a.participantes > 1 ? ' O treino continua para o resto do grupo.' : ''}
            </Text>
          </View>
          {confirmado && pago > 0 && (
            <View style={{ marginBottom: 18 }}>
              <View style={styles.regua}>
                {FAIXAS.map((f) => {
                  const ativa = f.pct === pct;
                  const estilo = !ativa ? null : f.pct === 1 ? styles.faixaVerde : f.pct > 0 ? styles.faixaNeutra : styles.faixaPerigo;
                  const cor = !ativa ? colors.textSecondary : f.pct === 1 ? selecao.texto : f.pct > 0 ? colors.textPrimary : '#FF9FA2';
                  return (
                    <View key={f.titulo} style={[styles.faixa, estilo]} accessibilityState={{ selected: ativa }}>
                      <Text style={[styles.faixaV, { color: cor }]}>{f.valor}</Text>
                      <Text style={styles.faixaT}>{f.titulo}</Text>
                    </View>
                  );
                })}
              </View>
              {faixa.ate && muda > 0 && (
                <View style={styles.muda}>
                  <Icon name="clock" size={13} color={colors.textSecondary} />
                  <Text style={styles.mudaT}>Passa para {faixa.depois === 0.5 ? '50%' : 'sem reembolso'} em {restante(muda)}</Text>
                </View>
              )}
            </View>
          )}
        </>
      )}

      <Text style={styles.secao}>MOTIVO</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {motivos.map((m) => <Chip key={m} label={m} active={motivo === m} onPress={() => setMotivo(m)} />)}
      </View>
      <Button title={tudo ? 'Confirmar cancelamento' : 'Sair do treino'} variant="destructive" loading={busy} onPress={async () => { setBusy(true); try { await onConfirm(motivo); } finally { setBusy(false); } }} />
      <Button title="Manter treino" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  caixa: { padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: glass.border, backgroundColor: glass.fillStrong, borderTopColor: glass.highlight, marginBottom: 14 },
  caixaPerigo: { borderColor: alpha(accents.perigo, 0.3), borderTopColor: alpha(accents.perigo, 0.45), backgroundColor: alpha(accents.perigo, 0.06) },
  rotulo: { ...kicker, color: colors.textSecondary },
  grande: { color: colors.textPrimary, ...tipo.numero, fontSize: 32, letterSpacing: -1.1, marginTop: 4 },
  txt: { color: colors.textSecondary, ...tipo.legenda, fontSize: 13, lineHeight: 19, marginTop: 6 },
  regua: { flexDirection: 'row', gap: 6 },
  faixa: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: glass.border, backgroundColor: glass.fill },
  faixaVerde: { borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, backgroundColor: selecao.fundo },
  faixaNeutra: { borderColor: colors.borderStrong, borderTopColor: 'rgba(255,255,255,0.22)', backgroundColor: glass.fillStrong },
  faixaPerigo: { borderColor: alpha(accents.perigo, 0.45), backgroundColor: alpha(accents.perigo, 0.08) },
  faixaV: { fontFamily: fonts.semi, fontSize: 13 },
  faixaT: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, marginTop: 2 },
  muda: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  mudaT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 },
  secao: { ...kicker, color: colors.textSecondary, marginBottom: 8 },
});
