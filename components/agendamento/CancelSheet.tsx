import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Chip, InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { colors, fonts } from '@/theme/colors';
import { brl } from '@/lib/format';
import { reembolsoCancelamentoAluno, reembolsoCancelamentoPersonal } from '@/lib/rules';
import type { Agendamento, Role } from '@/types';

const MOTIVOS = ['Imprevisto pessoal', 'Mudança de planos', 'Problema de saúde', 'Local inadequado', 'Outro'];

export function CancelSheet({ visible, onClose, a, role, onConfirm }: { visible: boolean; onClose: () => void; a: Agendamento; role: Role; onConfirm: (motivo: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const [busy, setBusy] = useState(false);
  const pago = a.status !== 'pendente_pagamento';
  const r = role === 'aluno' ? reembolsoCancelamentoAluno(a.valor, new Date(a.inicio)) : reembolsoCancelamentoPersonal(a.valor);
  return (
    <Sheet visible={visible} onClose={onClose} title="Cancelar treino">
      {pago ? (
        <InlineAlert kind={r.pct === 1 ? 'success' : 'warning'}>
          {role === 'personal' ? 'Como o cancelamento é seu, o aluno recebe reembolso total.' : r.pct === 1 ? 'Cancelando com mais de 2h de antecedência: reembolso total.' : 'Faltam menos de 2h para o treino: reembolso de 50%.'}{' '}
          Reembolso: {brl(r.valor)}.
        </InlineAlert>
      ) : <InlineAlert kind="info">Pagamento ainda não realizado — nada será cobrado.</InlineAlert>}
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 12, marginBottom: 8 }}>MOTIVO</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {MOTIVOS.map((m) => <Chip key={m} label={m} active={motivo === m} onPress={() => setMotivo(m)} />)}
      </View>
      <Button title="Confirmar cancelamento" variant="danger" loading={busy} onPress={async () => { setBusy(true); try { await onConfirm(motivo); } finally { setBusy(false); } }} />
      <Button title="Manter treino" variant="ghost" onPress={onClose} />
    </Sheet>
  );
}
