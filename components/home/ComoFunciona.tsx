import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { colors, fonts, radius, vidro } from '@/theme/colors';

export interface PassoGuia { objeto: Objeto; titulo: string; texto: string }

/** Do Pix ao fim do treino, na ordem em que acontece. */
export const PASSOS_ALUNO: PassoGuia[] = [
  { objeto: 'calendario', titulo: 'Escolha o personal e o horário', texto: 'Veja nota, preço e distância. A sessão dura 1 hora.' },
  { objeto: 'escudo', titulo: 'Pague por Pix', texto: 'O valor fica guardado no app até o treino acontecer.' },
  { objeto: 'cadeado', titulo: 'Mostre o código no local', texto: 'Ele aparece no app quando você chega. É ele que inicia o treino.' },
  { objeto: 'estrela', titulo: 'Confirme e avalie', texto: 'Só então o personal recebe. A sua nota ajuda quem vem depois.' },
];

/** O mesmo treino, visto pelo personal. */
export const PASSOS_PERSONAL: PassoGuia[] = [
  { objeto: 'calendario', titulo: 'O aluno marca e paga', texto: 'O treino entra na sua agenda já pago. O chat com o aluno abre na hora.' },
  { objeto: 'pino', titulo: 'Registre a chegada', texto: 'No local combinado, o app confere que você está lá.' },
  { objeto: 'cadeado', titulo: 'Digite o código do aluno', texto: 'São 4 números que aparecem no app dele. É isso que inicia o treino.' },
  { objeto: 'moedas', titulo: 'Receba na carteira', texto: 'O valor cai quando o aluno confirma ou, sem resposta, algumas horas depois do fim.' },
];

/** Linha do tempo com um objeto 3D por passo. */
export function LinhaDoTempo({ passos }: { passos: PassoGuia[] }) {
  return (
    <View style={st.caixa}>
      {passos.map((p, i) => (
        <View key={p.titulo} style={[st.linha, i < passos.length - 1 && { paddingBottom: 18 }]}>
          {i < passos.length - 1 && <View style={st.fio} />}
          <View style={st.disco}><Objeto3D nome={p.objeto} size={46} /></View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={st.t}><Text style={{ color: colors.mint }}>{i + 1}. </Text>{p.titulo}</Text>
            <Text style={st.s}>{p.texto}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  caixa: { ...vidro, borderRadius: radius.xl, padding: 18 },
  linha: { flexDirection: 'row', alignItems: 'center' },
  fio: { position: 'absolute', left: 28, top: 44, bottom: -14, width: 2, borderRadius: 1, backgroundColor: 'rgba(61,214,140,0.28)' },
  disco: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#17201D', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  t: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, lineHeight: 20, letterSpacing: -0.2 },
  s: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 2 },
});
