import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Chip, InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts } from '@/theme/colors';
import { MOTIVOS_DENUNCIA } from '@/lib/mockPersonals';

export function ReportSheet({ visible, onClose, onSubmit }: { visible: boolean; onClose: () => void; onSubmit: (motivo: string, descricao: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState('');
  const [desc, setDesc] = useState('');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const enviar = async () => {
    if (!motivo) return setErro('Escolha um motivo.');
    setErro(''); setBusy(true);
    try { await onSubmit(motivo, desc); setMotivo(''); setDesc(''); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Fazer denúncia">
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, marginBottom: 12 }}>Sua denúncia é confidencial e analisada pela nossa equipe de segurança.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {MOTIVOS_DENUNCIA.map((m) => <Chip key={m} label={m} active={motivo === m} onPress={() => setMotivo(m)} />)}
      </View>
      <Input label="Descreva o que aconteceu (opcional)" value={desc} onChangeText={setDesc} multiline />
      <Button title="Enviar denúncia" variant="danger" onPress={enviar} loading={busy} />
    </Sheet>
  );
}
