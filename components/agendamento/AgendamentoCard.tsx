import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Avatar, StatusBadge, STATUS_INFO } from '@/components/ui/Common';
import { Tap } from '@/components/ui/Motion';
import { TreinoStepper, etapaDoTreino } from './TreinoStepper';
import { Sheen } from '@/components/ui/Glass';
import { accents, alpha, colors, fonts, radius, vidro } from '@/theme/colors';
import { brl, hhmm, nomeMes } from '@/lib/format';
import type { Agendamento } from '@/types';

/** Cartão de treino: bloco de data colorido pelo status, pessoa, horário, local e etapa atual. */
export function AgendamentoCard({ a, onPress, children }: { a: Agendamento; onPress: () => void; children?: React.ReactNode }) {
  const souPersonal = a.papel === 'personal';
  const outro = souPersonal ? (a.participantes > 1 && a.nomes.length > 1 ? `${a.nomes[0]} + ${a.nomes.length - 1}` : a.aluno_nome) : a.personal_nome;
  const cor = STATUS_INFO[a.status].color;
  const d = new Date(a.inicio);
  const etapa = etapaDoTreino(a);
  const ativo = etapa >= 0 && etapa < 5;
  const valor = souPersonal ? a.repasse || Math.round(a.valor * 85) / 100 : a.meu_valor || a.valor_por_pessoa || a.valor;
  const grupo = a.status === 'aguardando_grupo';
  return (
    <Tap onPress={onPress} scaleTo={0.98} style={styles.card} accessibilityRole="button" accessibilityLabel={`Treino com ${outro}, ${STATUS_INFO[a.status].label}`}>
      <Sheen radius={radius.lg - 1} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={[styles.data, cor === accents.perigo && { backgroundColor: alpha(cor, 0.07), borderColor: alpha(cor, 0.22) }]}>
          <Text style={[styles.dia, cor === accents.perigo && { color: '#FF9FA2' }]}>{d.getDate()}</Text>
          <Text style={[styles.mes, { color: cor === accents.verde ? colors.mint : cor === accents.agua ? '#8EDDD2' : cor === accents.perigo ? '#FF9FA2' : colors.textSecondary }]}>{nomeMes(d)}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={souPersonal ? undefined : a.personal_avatar} nome={outro} size={22} />
            <Text style={styles.nome} numberOfLines={1}>{outro}</Text>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            {hhmm(a.inicio)} – {hhmm(a.fim)}
            {a.participantes > 1 ? `  ·  ${a.participantes} pessoas` : ''}
            {a.papel === 'convidado' ? '  ·  convidado' : ''}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 3 }}>
            <Icon name={a.local_tipo === 'domicilio' ? 'home' : 'map-pin'} size={11} color={colors.textSecondary} style={{ marginTop: 3 }} />
            <Text style={[styles.meta, { marginTop: 0, marginLeft: 4, flex: 1 }]} numberOfLines={2}>{a.local_nome}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
          <Text style={styles.valor}>{brl(valor)}</Text>
          <Text style={styles.valorS}>{souPersonal ? (a.liberado ? 'liberado' : 'seu repasse') : a.participantes > 1 ? 'sua parte' : 'pago com Pix'}</Text>
        </View>
      </View>
      {grupo && (
        <View style={styles.grupo}>
          {Array.from({ length: a.participantes }, (_, i) => (
            <View key={i} style={[styles.vaga, i < a.vagas_pagas && styles.vagaOk]} />
          ))}
          <Text style={styles.grupoT}>{a.vagas_pagas} de {a.participantes} pagos</Text>
        </View>
      )}
      <View style={styles.pe}>
        {ativo ? <View style={{ flex: 1 }}><TreinoStepper a={a} compacto /></View> : <StatusBadge status={a.status} />}
      </View>
      {children}
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { ...vidro, borderRadius: radius.lg, padding: 14, marginBottom: 12 },
  data: { width: 52, height: 58, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.24)', borderColor: 'rgba(255,255,255,0.07)', borderBottomColor: 'rgba(255,255,255,0.12)' },
  dia: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 21, lineHeight: 25, letterSpacing: -0.5 },
  mes: { fontFamily: fonts.semi, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.1 },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, marginLeft: 8, flexShrink: 1, letterSpacing: -0.2 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 5 },
  valor: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 15, letterSpacing: -0.4, fontVariant: ['tabular-nums'] },
  valorS: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, marginTop: 2 },
  grupo: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12 },
  vaga: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  vagaOk: { backgroundColor: alpha(colors.primary, 0.75) },
  grupoT: { color: colors.textSecondary, fontFamily: fonts.semi, fontSize: 12, marginLeft: 6 },
  pe: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
