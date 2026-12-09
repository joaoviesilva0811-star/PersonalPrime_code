import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { Chip, InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Icon } from '@/components/ui/Icon';
import { alpha, colors, fonts, glass, radius } from '@/theme/colors';
import { MOTIVOS_DENUNCIA } from '@/lib/mockPersonals';

/** Denúncia confidencial, com a opção de bloquear a pessoa na mesma hora. */
export function ReportSheet({ visible, onClose, onSubmit, nome }: {
  visible: boolean; onClose: () => void; nome?: string;
  onSubmit: (motivo: string, descricao: string, bloquear: boolean) => Promise<void>;
}) {
  const [motivo, setMotivo] = useState('');
  const [desc, setDesc] = useState('');
  const [bloquear, setBloquear] = useState(true);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);
  const enviar = async () => {
    if (!motivo) return setErro('Escolha um motivo.');
    setErro(''); setBusy(true);
    try { await onSubmit(motivo, desc, bloquear); setMotivo(''); setDesc(''); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={nome ? `Denunciar ${nome.split(' ')[0]}` : 'Fazer denúncia'}>
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginBottom: 12 }}>A denúncia é confidencial: a outra pessoa não fica sabendo quem denunciou. Nossa equipe de segurança analisa cada caso.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {MOTIVOS_DENUNCIA.map((m) => <Chip key={m} label={m} active={motivo === m} onPress={() => setMotivo(m)} />)}
      </View>
      <Input label="Descreva o que aconteceu (opcional)" value={desc} onChangeText={(t) => setDesc(t.slice(0, 1000))} multiline />
      <Pressable onPress={() => setBloquear(!bloquear)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: bloquear ? alpha(colors.error, 0.35) : glass.border, borderTopColor: bloquear ? alpha(colors.error, 0.5) : glass.highlight, backgroundColor: bloquear ? alpha(colors.error, 0.06) : glass.fill, marginBottom: 16 }} accessibilityRole="switch" accessibilityState={{ checked: bloquear }}>
        <Icon name="shield-off" size={18} color={bloquear ? colors.error : colors.textSecondary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 }}>Bloquear {nome ? nome.split(' ')[0] : 'esta pessoa'}</Text>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 }}>Vocês deixam de se ver no app e não podem mais agendar juntos.</Text>
        </View>
        <View pointerEvents="none"><Switch value={bloquear} trackColor={{ true: colors.error, false: colors.borderStrong }} thumbColor="#fff" /></View>
      </Pressable>
      <Button title={bloquear ? 'Denunciar e bloquear' : 'Enviar denúncia'} variant="danger" onPress={enviar} loading={busy} />
    </Sheet>
  );
}
