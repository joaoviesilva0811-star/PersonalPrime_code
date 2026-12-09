import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon, type IconName } from '@/components/ui/Icon';
import { accents, alpha, colors, fonts, glass, radius } from '@/theme/colors';
import type { MotivoContestacao } from '@/types';

export const MOTIVOS_CONTESTACAO: { id: MotivoContestacao; titulo: string; texto: string; icon: IconName }[] = [
  { id: 'nao_aconteceu', titulo: 'O treino não aconteceu', texto: 'O personal não apareceu ou não houve treino.', icon: 'user-x' },
  { id: 'incompleto', titulo: 'Durou bem menos que o combinado', texto: 'O treino acabou muito antes do horário.', icon: 'clock' },
  { id: 'conduta', titulo: 'Problema de conduta', texto: 'Desrespeito, falta de segurança ou comportamento inadequado.', icon: 'alert-triangle' },
  { id: 'cobranca', titulo: 'Cobrança por fora', texto: 'Pediram pagamento fora do app ou um valor diferente.', icon: 'dollar-sign' },
  { id: 'outro', titulo: 'Outro problema', texto: 'Conte o que aconteceu.', icon: 'message-circle' },
];

export function ContestarSheet({ visible, onClose, onEnviar, semNaoAconteceu = false }: {
  visible: boolean; onClose: () => void; onEnviar: (motivo: MotivoContestacao, descricao: string) => Promise<void>; semNaoAconteceu?: boolean;
}) {
  const [motivo, setMotivo] = useState<MotivoContestacao | null>(null);
  const [desc, setDesc] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const opcoes = MOTIVOS_CONTESTACAO.filter((m) => !(semNaoAconteceu && m.id === 'nao_aconteceu'));

  const enviar = async () => {
    if (!motivo) return setErro('Escolha o que aconteceu.');
    if (desc.trim().length < 10) return setErro('Descreva o que aconteceu em pelo menos uma frase.');
    setErro(''); setBusy(true);
    try { await onEnviar(motivo, desc.trim()); setMotivo(null); setDesc(''); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Tive um problema">
      <Text style={styles.intro}>Enquanto analisamos, o pagamento fica guardado e não vai para o personal.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <View style={{ gap: 8, marginBottom: 14 }}>
        {opcoes.map((m) => {
          const on = motivo === m.id;
          return (
            <Pressable key={m.id} onPress={() => setMotivo(m.id)} style={[styles.op, on && styles.opOn]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
              <View style={[styles.opIcon, on && { backgroundColor: alpha(accents.verde, 0.16), borderColor: alpha(accents.verde, 0.4) }]}>
                <Icon name={m.icon} size={16} color={on ? colors.mint : colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.opT}>{m.titulo}</Text>
                <Text style={styles.opS}>{m.texto}</Text>
              </View>
              <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
            </Pressable>
          );
        })}
      </View>
      <Input label="O que aconteceu" value={desc} onChangeText={(t) => setDesc(t.slice(0, 1000))} multiline placeholder="Horários, o que foi combinado, o que deu errado…" />
      <Text style={styles.nota}>O código de início digitado no local prova que o treino começou. Depois de três contestações sem fundamento em 90 dias, as novas deixam de segurar o pagamento.</Text>
      <Button title="Enviar contestação" onPress={enviar} loading={busy} icon="flag" />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  intro: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  op: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fill },
  opOn: { borderColor: alpha(accents.verde, 0.45), borderTopColor: alpha(accents.verde, 0.6), backgroundColor: alpha(accents.verde, 0.07) },
  opIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: glass.border, backgroundColor: glass.fillStrong },
  opT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  opS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2, lineHeight: 17 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: accents.verde },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: accents.verde },
  nota: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 17, marginTop: -4, marginBottom: 16 },
});
