import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { modalidade } from '@/lib/modalidades';
import { brlCurto, diaRelativo, hhmm, km, nomeDiaSemana, nota1 } from '@/lib/format';
import type { Escolha, Motivo } from '@/lib/jornada';
import { usePrimeiroHorario } from '@/hooks/usePrimeiroHorario';
import { alpha, colors, fonts, glass, radius, selecao, tipo, vidro } from '@/theme/colors';

const ICONES: Record<Motivo, IconName> = { perto: 'navigation', nota: 'star', preco: 'tag' };

/** "hoje às 18:00", "amanhã às 07:00", "sáb às 09:00": curto, para caber no botão. */
function quandoCurto(d: Date) {
  const r = diaRelativo(d);
  return `${r === 'Hoje' || r === 'Amanhã' ? r.toLowerCase() : nomeDiaSemana(d)} às ${hhmm(d)}`;
}

/**
 * Personal sugerido em Treinar: por que ele aparece, o primeiro horário livre de verdade e o botão
 * que já abre a agenda nesse horário. Tocar no cartão abre o perfil.
 */
export function SugestaoCard({ e, principal, pulsar, referencia }: { e: Escolha; principal: boolean; pulsar: boolean; /** "você" ou "do centro", conforme a localização. */ referencia: string }) {
  const { p, d, motivos } = e;
  const livre = usePrimeiroHorario(p.id);
  const vivo = p.sinal_verde_ativo;
  const rotulos: Record<Motivo, string> = { perto: `Mais perto ${referencia}`, nota: 'Melhor nota', preco: 'Menor preço' };
  const agendar = () => router.push({ pathname: '/(aluno)/agendar/[id]', params: livre ? { id: p.id, inicio: livre.toISOString() } : { id: p.id } });
  const titulo = livre ? `Marcar ${quandoCurto(livre)}` : 'Ver horários';
  return (
    <Tap onPress={() => router.push(`/(aluno)/personal/${p.id}`)} scaleTo={0.985} style={[st.cartao, principal && st.principal]} accessibilityRole="button" accessibilityLabel={`Ver perfil de ${p.nome}, ${brlCurto(p.preco_hora)} por hora`}>
      <Sheen radius={radius.xl - 1} tint={principal ? colors.primary : undefined} forca={principal ? 1.2 : 0.85} />
      {motivos.length > 0 && (
        <View style={st.motivos}>
          {motivos.map((m) => (
            <LinearGradient key={m} colors={['rgba(151,239,197,0.22)', 'rgba(61,214,140,0.12)']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={st.motivo}>
              <Icon name={ICONES[m]} size={12} color={colors.mint} fill={m === 'nota'} strokeWidth={2.2} />
              <Text style={st.motivoT}>{rotulos[m]}</Text>
            </LinearGradient>
          ))}
        </View>
      )}
      <View style={st.linha}>
        <View style={[st.moldura, vivo && { borderColor: colors.primary }]}><Avatar uri={p.avatar_url} nome={p.nome} size={principal ? 68 : 58} /></View>
        <View style={{ flex: 1, marginLeft: 13 }}>
          <Text style={st.nome} numberOfLines={1}>{p.nome}</Text>
          <View style={[st.linha, { marginTop: 4 }]}>
            <Icon name="star" size={13} color={colors.star} fill strokeWidth={1.6} />
            <Text style={[st.meta, { marginLeft: 4, flexShrink: 1 }]} numberOfLines={1}>
              <Text style={st.nota}>{p.total_avaliacoes ? nota1(p.rating) : 'Novo no app'}</Text>
              {p.total_avaliacoes ? ` (${p.total_avaliacoes})` : ''} · {km(d)}
            </Text>
          </View>
          {vivo ? (
            <View style={[st.linha, { marginTop: 6, alignItems: 'flex-start' }]}><View style={{ marginTop: 5 }}><PulseDot size={7} /></View><Text style={st.vivo} numberOfLines={2}>{p.sinal_verde_local ? `Agora em ${p.sinal_verde_local}` : 'Sinal Verde ligado'}</Text></View>
          ) : (
            <Text style={[st.meta, { marginTop: 5, lineHeight: 17 }]} numberOfLines={2}>{[p.bairro, p.especialidades.slice(0, 3).map((x) => modalidade(x).curto).join(', ')].filter(Boolean).join(' · ')}</Text>
          )}
        </View>
        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
          <Text style={st.preco}>{brlCurto(p.preco_hora)}</Text>
          <Text style={st.hora}>por hora</Text>
        </View>
      </View>
      <Button title={titulo} icon="arrow-right" variant={principal ? 'primary' : 'secondary'} pulsar={pulsar} loading={livre === undefined} onPress={agendar} style={{ marginTop: 16 }} />
    </Tap>
  );
}

const st = StyleSheet.create({
  cartao: { ...vidro, borderRadius: radius.xl, padding: 16, marginBottom: 14 },
  principal: { borderColor: alpha(colors.primary, 0.34), borderTopColor: selecao.bordaTopo, backgroundColor: 'rgba(61,214,140,0.055)' },
  motivos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 13 },
  motivo: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(61,214,140,0.32)' },
  motivoT: { color: colors.mint, fontFamily: fonts.semi, fontSize: 12, lineHeight: 16 },
  linha: { flexDirection: 'row', alignItems: 'center' },
  moldura: { padding: 2, borderRadius: 23, borderWidth: 1.5, borderColor: glass.border },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, lineHeight: 22, letterSpacing: -0.4 },
  nota: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 13 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5 },
  vivo: { color: colors.mint, fontFamily: fonts.semi, fontSize: 12.5, lineHeight: 17, marginLeft: 8, flexShrink: 1 },
  preco: { color: colors.textPrimary, ...tipo.numero, fontSize: 19, letterSpacing: -0.6 },
  hora: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 1 },
});
