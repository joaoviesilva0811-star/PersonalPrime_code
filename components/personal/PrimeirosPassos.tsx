import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tap } from '@/components/ui/Motion';
import { CartaoEsmeralda } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import type { ItemPerfil } from '@/lib/jornada';
import { colors, fonts, kicker, tipo } from '@/theme/colors';

const conta = (ir: string) => () => router.navigate({ pathname: '/(personal)/(tabs)/minha-conta', params: { ir } });

const ITENS: Record<Exclude<ItemPerfil, 'cref'>, { icone: IconName; titulo: string; porque: string; botao: string }> = {
  telefone: { icone: 'smartphone', titulo: 'Confirme o seu telefone', porque: 'Um código por SMS mostra que a conta é sua mesmo.', botao: 'Confirmar telefone' },
  foto: { icone: 'camera', titulo: 'Coloque a sua foto', porque: 'É a primeira coisa que o aluno vê ao procurar um personal.', botao: 'Colocar minha foto' },
  regiao: { icone: 'map-pin', titulo: 'Marque a sua região', porque: 'Por enquanto o seu pino está na Av. Paulista. Coloque onde você atende.', botao: 'Marcar minha região' },
  galeria: { icone: 'image', titulo: 'Mostre fotos dos seus treinos', porque: 'O aluno conhece o seu trabalho antes de marcar.', botao: 'Adicionar fotos' },
  pix: { icone: 'credit-card', titulo: 'Cadastre a sua chave Pix', porque: 'É para ela que vai o valor dos seus treinos.', botao: 'Cadastrar chave Pix' },
};

/**
 * Personal novo: o que falta para receber alunos, um passo de cada vez. O próximo passo ganha o
 * botão; os outros ficam na lista. O cartão encolhe a cada item pronto e some no fim.
 * Com o Sinal Verde ligado quem pulsa é ele, no meio da barra: por isso o `pulsar` vem de fora.
 */
export function PrimeirosPassos({ itens, telefone, pulsar }: { itens: { id: ItemPerfil; feito: boolean }[]; telefone: string; pulsar: boolean }) {
  const faltam = itens.filter((i) => !i.feito);
  const meus = faltam.filter((i): i is { id: Exclude<ItemPerfil, 'cref'>; feito: boolean } => i.id !== 'cref');
  if (!meus.length) return null;
  const prontos = itens.length - faltam.length;
  const abrir: Record<Exclude<ItemPerfil, 'cref'>, () => void> = {
    telefone: () => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone } }),
    foto: conta('foto'), galeria: conta('galeria'), regiao: conta('regiao'),
    pix: () => router.navigate({ pathname: '/(personal)/(tabs)/carteira', params: { abrir: 'dados' } }),
  };
  const [agora, ...resto] = meus;
  const a = ITENS[agora.id];
  return (
    <CartaoEsmeralda style={{ marginTop: 14, marginBottom: 12 }}>
      <Objeto3D nome="apito" size={132} flutua style={st.arte} />
      <View style={{ paddingRight: 116, minHeight: 84 }}>
        <Text style={st.kicker}>Comece aqui</Text>
        <Text style={st.t}>Prepare o seu perfil</Text>
      </View>
      <View style={st.linha} accessibilityLabel={`${prontos} de ${itens.length} prontos`}>
        {itens.map((i, n) => <View key={i.id} style={[st.traco, n < prontos && { backgroundColor: colors.mint }]} />)}
        <Text style={st.n}>{prontos} de {itens.length}</Text>
      </View>

      <Text style={st.agoraT}>{a.titulo}</Text>
      <Text style={st.agoraS}>{a.porque}</Text>
      <Button title={a.botao} icon="arrow-right" pulsar={pulsar} onPress={abrir[agora.id]} style={{ marginTop: 14 }} />

      <View style={st.resto}>
        {resto.map((i, n) => (
          <Tap key={i.id} onPress={abrir[i.id]} scaleTo={0.98} style={[st.item, n > 0 && st.itemB]} accessibilityRole="button" accessibilityLabel={ITENS[i.id].titulo}>
            <Icon name={ITENS[i.id].icone} size={18} color="#A9F5D0" />
            <Text style={st.itemT} numberOfLines={1}>{ITENS[i.id].titulo}</Text>
            <Icon name="chevron-right" size={17} color="rgba(226,247,236,0.6)" />
          </Tap>
        ))}
        {faltam.length > meus.length && (
          <View style={[st.item, resto.length > 0 && st.itemB]}>
            <Icon name="clock" size={18} color="#A9F5D0" />
            <Text style={st.itemT} numberOfLines={1}>CREF em análise <Text style={st.itemS}>com a nossa equipe</Text></Text>
          </View>
        )}
      </View>
    </CartaoEsmeralda>
  );
}

const st = StyleSheet.create({
  arte: { position: 'absolute', right: -2, top: -30 },
  kicker: { ...kicker, color: '#A9F5D0' },
  t: { color: colors.textPrimary, ...tipo.h1, fontSize: 25, lineHeight: 30, marginTop: 5 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, marginBottom: 18 },
  traco: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.16)' },
  n: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 12.5, lineHeight: 17, marginLeft: 7, fontVariant: ['tabular-nums'] },
  agoraT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, lineHeight: 22, letterSpacing: -0.35 },
  agoraS: { color: 'rgba(226,247,236,0.84)', fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  resto: { marginTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(151,239,197,0.18)' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  itemB: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(151,239,197,0.16)' },
  itemT: { flex: 1, color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19 },
  itemS: { color: 'rgba(226,247,236,0.72)', fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17 },
});
