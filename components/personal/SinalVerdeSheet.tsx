import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { colors, fonts } from '@/theme/colors';

export function SinalVerdeSheet({ visible, onClose, ativo, local, onSave }: { visible: boolean; onClose: () => void; ativo: boolean; local: string; onSave: (ativo: boolean, local: string) => Promise<void> }) {
  const [txt, setTxt] = useState(local);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  // fica montada nas abas: ao abrir, volta ao que está gravado
  useEffect(() => { if (visible) { setTxt(local); setErro(''); } }, [visible, local]);
  const go = async (v: boolean) => {
    if (v && txt.trim().length < 3) return setErro('Diga onde você está (ex.: Parque Ibirapuera).');
    setErro(''); setBusy(true);
    try { await onSave(v, txt.trim()); onClose(); } catch (e: any) { setErro(e.message); } finally { setBusy(false); }
  };
  return (
    <Sheet visible={visible} onClose={onClose} title="Sinal Verde">
      <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>Mostra aos alunos, por 4 horas, que você está num local agora e aceita treino imediato. Sua posição é atualizada no mapa.</Text>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Onde você está?" icon="map-pin" value={txt} onChangeText={setTxt} placeholder="Nome do local e um ponto de referência" />
      <Button title={ativo ? 'Atualizar Sinal Verde' : 'Ativar Sinal Verde'} icon="radio" onPress={() => go(true)} loading={busy} />
      {ativo && <Button title="Desativar Sinal Verde" variant="secondary" icon="x-circle" onPress={() => go(false)} style={{ marginTop: 10 }} />}
    </Sheet>
  );
}
