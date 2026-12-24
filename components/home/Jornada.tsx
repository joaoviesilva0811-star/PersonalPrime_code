import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { CartaoDestaque, CartaoEsmeralda } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { proximoTreino, semanaDe, sequencia } from '@/lib/jornada';
import { CANCEL_TOTAL_H, mesmoDia } from '@/lib/rules';
import { diaRelativo, hhmm, quando } from '@/lib/format';
import { useJornada } from '@/store/jornadaStore';
import { colors, fonts, gradients, kicker, radius, tipo } from '@/theme/colors';
import type { Agendamento } from '@/types';

const primeiroNome = (n: string) => n.split(' ')[0];

/** Conta criada → escolher o personal → treinar. `feitos` é quantos já foram. */
export function TresPassos({ feitos }: { feitos: number }) {
  const passos = ['Conta criada', 'Escolher o personal', 'Treinar'];
  return (
    <View style={st.passos} accessibilityLabel={`Passo ${Math.min(feitos + 1, 3)} de 3: ${passos[Math.min(feitos, 2)]}`}>
      {passos.map((t, i) => {
        const ok = i < feitos, agora = i === feitos;
        return (
          <View key={t} style={st.passo}>
            {i > 0 && <View style={[st.fio, i <= feitos && { backgroundColor: 'rgba(151,239,197,0.7)' }]} />}
            <View style={[st.no, ok && st.noOk, agora && st.noAgora]}>
              {ok ? <Icon name="check" size={14} color={colors.onPrimary} strokeWidth={3} /> : <Text style={[st.noT, agora && { color: colors.textPrimary }]}>{i + 1}</Text>}
            </View>
            <Text style={[st.passoT, (ok || agora) && { color: colors.textPrimary }]} numberOfLines={2}>{t}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Quem ainda não marcou nada: o convite mais forte do Início, com um caminho só. */
function PrimeiraAula() {
  const estreito = useWindowDimensions().width < 380;
  return (
    <CartaoEsmeralda style={{ marginBottom: 24, marginTop: 14 }}>
      <Objeto3D nome="kit" size={estreito ? 128 : 158} flutua style={st.kit} />
      <View style={estreito ? { paddingRight: 100, minHeight: 90 } : { paddingRight: 132, minHeight: 118 }}>
        <Text style={[st.kicker, { color: '#A9F5D0' }]}>Comece aqui</Text>
        <Text style={[st.t, estreito && { fontSize: 22, lineHeight: 28 }]}>Marque a sua primeira aula</Text>
      </View>
      <TresPassos feitos={1} />
      <Button title="Escolher meu personal" icon="arrow-right" pulsar onPress={() => router.push('/(aluno)/(tabs)/treinar')} style={{ marginTop: 18 }} />
      <View style={st.garantia}>
        <Icon name="shield" size={14} color="#A9F5D0" />
        <Text style={st.garantiaT}>O Pix fica guardado até o treino. Desmarcou com {CANCEL_TOTAL_H} h ou mais, volta tudo.</Text>
      </View>
    </CartaoEsmeralda>
  );
}

/** A primeira aula está marcada para outro dia: conta o que falta e mantém a data à vista. */
function AulaMarcada({ a }: { a: Agendamento }) {
  const ver = () => router.push(`/(aluno)/agendamento/${a.id}`);
  return (
    <CartaoDestaque onPress={ver} accessibilityLabel={`Primeira aula ${quando(a.inicio)} com ${a.personal_nome}. Ver detalhes`} style={{ marginBottom: 24, overflow: 'visible' }}>
      <Objeto3D nome="calendario" size={104} style={{ position: 'absolute', right: 8, top: -16 }} />
      <View style={{ paddingRight: 108 }}>
        <Text style={[st.kicker, { color: colors.mint }]}>Primeira aula marcada</Text>
        <Text style={st.t2}>{diaRelativo(a.inicio)}, {hhmm(a.inicio)}</Text>
        <Text style={st.s} numberOfLines={2}>com {primeiroNome(a.personal_nome)} · {a.local_nome}</Text>
      </View>
      <TresPassos feitos={2} />
      <Button title="Ver detalhes da aula" icon="calendar" variant="secondary" onPress={ver} style={{ marginTop: 16 }} />
    </CartaoDestaque>
  );
}

/** Quem já treina: a semana, as semanas seguidas e o próximo passo. */
function MinhaSemana({ treinos }: { treinos: Agendamento[] }) {
  const agora = new Date();
  const dias = semanaDe(treinos, agora);
  const seguidas = sequencia(treinos, agora);
  const prox = proximoTreino(treinos);
  const feitos = dias.filter((d) => d.feito).length;
  const titulo = feitos ? `${feitos} ${feitos === 1 ? 'treino feito' : 'treinos feitos'}` : prox ? 'Treino marcado' : 'Bora marcar um treino?';
  return (
    <CartaoDestaque style={{ marginBottom: 24, overflow: 'visible' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={[st.kicker, { color: colors.textSecondary }]}>Sua semana</Text>
          <Text style={[st.t2, { fontSize: 21, lineHeight: 27 }]}>{titulo}</Text>
        </View>
        {seguidas > 0 && (
          <View style={st.sequencia} accessibilityLabel={`${seguidas} ${seguidas === 1 ? 'semana seguida' : 'semanas seguidas'} treinando`}>
            <Objeto3D nome="chama" size={46} style={{ marginTop: -10, marginLeft: -4 }} />
            <View style={{ marginLeft: 6 }}>
              <Text style={st.seqN}>{seguidas}</Text>
              <Text style={st.seqT}>{seguidas === 1 ? 'semana' : 'semanas'}</Text>
            </View>
          </View>
        )}
      </View>
      <View style={st.dias}>
        {dias.map((d, i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }} accessibilityLabel={`${d.data.getDate()}: ${d.feito ? 'treinou' : d.marcado ? 'treino marcado' : 'sem treino'}`}>
            <Text style={[st.diaL, d.hoje && { color: colors.mint, fontFamily: fonts.bold }]}>{d.letra}</Text>
            {d.feito ? (
              <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.dia, st.diaFeito]}><Icon name="check" size={16} color={colors.onPrimary} strokeWidth={3} /></LinearGradient>
            ) : (
              <View style={[st.dia, d.marcado ? st.diaMarcado : null, d.hoje ? st.diaHoje : null, d.passou && !d.marcado ? { opacity: 0.5 } : null]}>
                <Text style={[st.diaN, (d.marcado || d.hoje) && { color: colors.textPrimary }]}>{d.data.getDate()}</Text>
              </View>
            )}
          </View>
        ))}
      </View>
      {prox ? (
        <Text style={[st.s, { marginTop: 14 }]} numberOfLines={1}>Próximo: <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>{quando(prox.inicio, agora)}</Text> com {primeiroNome(prox.personal_nome)}</Text>
      ) : (
        <Button title="Marcar o próximo treino" icon="arrow-right" onPress={() => router.push('/(aluno)/(tabs)/treinar')} style={{ marginTop: 16 }} />
      )}
    </CartaoDestaque>
  );
}

/**
 * O cartão do Início muda com a pessoa: convida para a primeira aula, mostra a aula marcada ou a
 * semana de quem já treina. O Pix pendente e o treino de hoje ficam no aviso logo acima.
 */
export function Jornada() {
  const etapa = useJornada((s) => s.etapa);
  const treinos = useJornada((s) => s.treinos);
  if (etapa === 'nenhuma') return <PrimeiraAula />;
  if (etapa === 'marcada') {
    const prox = proximoTreino(treinos);
    return prox && !mesmoDia(new Date(prox.inicio), new Date()) ? <AulaMarcada a={prox} /> : null;
  }
  return etapa === 'feita' ? <MinhaSemana treinos={treinos} /> : null;
}

const st = StyleSheet.create({
  kit: { position: 'absolute', right: -4, top: -30 },
  kicker: { ...kicker },
  t: { color: colors.textPrimary, ...tipo.h1, fontSize: 25, lineHeight: 31, marginTop: 6 },
  t2: { color: colors.textPrimary, ...tipo.h1, fontSize: 24, lineHeight: 30, marginTop: 4 },
  s: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 4 },
  passos: { flexDirection: 'row', marginTop: 16 },
  passo: { flex: 1, alignItems: 'center' },
  fio: { position: 'absolute', top: 13, right: '50%', width: '100%', height: 2, marginRight: 17, transform: [{ scaleX: 0.72 }], backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 1 },
  no: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(3,14,9,0.5)' },
  noOk: { backgroundColor: colors.mint, borderColor: colors.mint },
  noAgora: { borderColor: colors.mint, backgroundColor: 'rgba(3,14,9,0.72)' },
  noT: { color: 'rgba(242,245,243,0.62)', fontFamily: fonts.bold, fontSize: 13 },
  passoT: { color: 'rgba(242,245,243,0.66)', fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 7, paddingHorizontal: 4 },
  garantia: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 14 },
  garantiaT: { flex: 1, color: 'rgba(226,247,236,0.82)', fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  sequencia: { flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 14, paddingVertical: 7, borderRadius: radius.md, backgroundColor: 'rgba(61,214,140,0.1)', borderWidth: 1, borderColor: 'rgba(61,214,140,0.28)' },
  seqN: { color: colors.textPrimary, ...tipo.numero, fontSize: 19, lineHeight: 22, letterSpacing: -0.4 },
  seqT: { color: colors.mint, fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15 },
  dias: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  diaL: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 },
  dia: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' },
  diaFeito: { borderColor: 'rgba(255,255,255,0.4)' },
  diaMarcado: { borderColor: colors.primary, borderWidth: 1.5, borderStyle: 'dashed', backgroundColor: 'rgba(61,214,140,0.1)' },
  diaHoje: { borderColor: 'rgba(242,245,243,0.6)', borderWidth: 1.5 },
  diaN: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 13, fontVariant: ['tabular-nums'] },
});
