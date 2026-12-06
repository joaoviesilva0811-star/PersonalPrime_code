import React from 'react';
import { Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Avatar, Card, StatusBadge, STATUS_INFO } from '@/components/ui/Common';
import { colors, fonts } from '@/theme/colors';
import { brl, dataHora, hhmm } from '@/lib/format';
import { useAuth } from '@/store/authStore';
import type { Agendamento } from '@/types';

export function AgendamentoCard({ a, onPress }: { a: Agendamento; onPress: () => void }) {
  const role = useAuth((s) => s.user?.role);
  const outro = role === 'aluno' ? a.personal_nome : a.aluno_nome;
  const cor = STATUS_INFO[a.status].color;
  return (
    <Card onPress={onPress} style={{ marginBottom: 12, borderLeftWidth: 4, borderLeftColor: cor }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Avatar uri={role === 'aluno' ? a.personal_avatar : undefined} nome={outro} size={46} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 15 }}>{outro}</Text>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 }}>{dataHora(a.inicio)} – {hhmm(a.fim)}</Text>
        </View>
        <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>{brl(a.valor)}</Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
        <StatusBadge status={a.status} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Icon name="map-pin" size={12} color={colors.textSecondary} />
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 4, maxWidth: 170 }} numberOfLines={1}>{a.local_nome}</Text>
        </View>
      </View>
    </Card>
  );
}
