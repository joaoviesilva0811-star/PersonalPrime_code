import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { colors, fonts, glass, radius, selecao, tipo } from '@/theme/colors';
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
            <Tap key={m.id} onPress={() => { if (!on) Haptics.selectionAsync().catch(() => {}); setMotivo(m.id); }} scaleTo={0.98} style={[styles.op, on && styles.opOn]} accessibilityRole="radio" accessibilityState={{ checked: on }}>
              <View style={[styles.opIcon, on && styles.opIconOn]}>
                <Icon name={m.icon} size={16} color={on ? selecao.texto : colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.opT}>{m.titulo}</Text>
                <Text style={styles.opS}>{m.texto}</Text>
              </View>
              <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
            </Tap>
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
  intro: { color: colors.textSecondary, ...tipo.legenda, fontSize: 13, lineHeight: 19, marginBottom: 14 },
  op: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fill },
  opOn: { borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, backgroundColor: selecao.fundo },
  opIcon: { width: 34, height: 34, borderRadius: radius.sm - 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: glass.border, backgroundColor: glass.fillStrong },
  opIconOn: { borderColor: selecao.borda, backgroundColor: 'rgba(69,201,135,0.16)' },
  opT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  opS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2, lineHeight: 17 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  nota: { color: colors.textMuted, ...tipo.legenda, fontSize: 12, lineHeight: 17, marginTop: -4, marginBottom: 16 },
});
