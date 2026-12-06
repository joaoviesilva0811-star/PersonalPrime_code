import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { Avatar, StatusBadge, STATUS_INFO } from '@/components/ui/Common';
import { Tap } from '@/components/ui/Motion';
import { TreinoStepper, etapaDoTreino } from './TreinoStepper';
import { alpha, colors, fonts, radius } from '@/theme/colors';
import { brl, hhmm, nomeMes } from '@/lib/format';
import { previewRepasse } from '@/lib/rules';
import { useAuth } from '@/store/authStore';
import type { Agendamento } from '@/types';

/** Cartão de treino: bloco de data colorido pelo status, pessoa, horário, local e etapa atual. */
export function AgendamentoCard({ a, onPress, children }: { a: Agendamento; onPress: () => void; children?: React.ReactNode }) {
  const role = useAuth((s) => s.user?.role);
  const souAluno = role === 'aluno';
  const outro = souAluno ? a.personal_nome : a.aluno_nome;
  const cor = STATUS_INFO[a.status].color;
  const d = new Date(a.inicio);
  const ativo = etapaDoTreino(a) >= 0 && etapaDoTreino(a) < 5;
  return (
    <Tap onPress={onPress} scaleTo={0.98} style={styles.card} accessibilityRole="button" accessibilityLabel={`Treino com ${outro}, ${STATUS_INFO[a.status].label}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={[styles.data, { backgroundColor: alpha(cor, 0.12), borderColor: alpha(cor, 0.35) }]}>
          <Text style={[styles.dia, { color: cor }]}>{d.getDate()}</Text>
          <Text style={[styles.mes, { color: cor }]}>{nomeMes(d)}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={souAluno ? a.personal_avatar : undefined} nome={outro} size={22} />
            <Text style={styles.nome} numberOfLines={1}>{outro}</Text>
          </View>
          <Text style={styles.meta} numberOfLines={1}>{hhmm(a.inicio)} – {hhmm(a.fim)}{a.participantes > 1 ? `  ·  ${a.participantes} pessoas` : ''}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
            <Icon name="map-pin" size={11} color={colors.textSecondary} />
            <Text style={[styles.meta, { marginTop: 0, marginLeft: 4, flex: 1 }]} numberOfLines={1}>{a.local_nome}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
          <Text style={styles.valor}>{brl(souAluno ? a.valor : previewRepasse(a.valor).personal)}</Text>
          {!souAluno && <Text style={styles.valorS}>seu repasse</Text>}
        </View>
      </View>
      <View style={styles.pe}>
        {ativo ? <View style={{ flex: 1 }}><TreinoStepper a={a} compacto /></View> : <StatusBadge status={a.status} />}
      </View>
      {children}
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 14, marginBottom: 12 },
  data: { width: 52, height: 58, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  dia: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 24 },
  mes: { fontFamily: fonts.semi, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8 },
  nome: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 15, marginLeft: 8, flexShrink: 1 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 5 },
  valor: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 15 },
  valorS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 10, marginTop: 2 },
  pe: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
});
