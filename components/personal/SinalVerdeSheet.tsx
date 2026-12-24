import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { colors, fonts } from '@/theme/colors';

export function SinalVerdeSheet({ visible, onClose, ativo, emAnalise, local, onSave }: {
  visible: boolean; onClose: () => void; ativo: boolean;
  /** CREF ainda não conferido: o Sinal Verde pode ficar pronto, mas o perfil não aparece no mapa. */
  emAnalise?: boolean;
  local: string; onSave: (ativo: boolean, local: string) => Promise<void>;
}) {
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
    <Sheet visible={visible} onClose={onClose} title={ativo ? 'Sinal Verde ligado' : 'Ligar o Sinal Verde'}>
      <View style={st.topo}>
        <Objeto3D nome="semaforo" size={96} style={{ marginLeft: -18, marginRight: -6 }} />
        <Text style={st.texto}>
          {ativo
            ? 'O seu pino está verde no mapa e quem estiver perto pode marcar para já. A sua posição é atualizada sozinha.'
            : 'Chegou ao local e está com horário livre? Por 4 horas, o seu pino fica verde no mapa dos alunos que estão perto.'}
        </Text>
      </View>
      {emAnalise && <InlineAlert kind="info">O seu CREF está em análise. O seu pino aparece no mapa assim que ele for aprovado.</InlineAlert>}
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Input label="Onde você está?" icon="map-pin" value={txt} onChangeText={setTxt} placeholder="Ex.: Parque Ibirapuera, portão 3" />
      <Button title={ativo ? 'Atualizar o local' : 'Ligar agora'} icon="radio" onPress={() => go(true)} loading={busy} />
      {ativo && <Button title="Desligar" variant="secondary" icon="x-circle" onPress={() => go(false)} style={{ marginTop: 10 }} />}
    </Sheet>
  );
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  texto: { flex: 1, color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
});
