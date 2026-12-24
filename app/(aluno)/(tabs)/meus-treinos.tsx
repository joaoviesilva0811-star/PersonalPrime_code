import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { CardSkeleton, Reveal, Tap } from '@/components/ui/Motion';
import { Avatar, Empty, InlineAlert, Segmentos, Sheet } from '@/components/ui/Common';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Tile } from '@/components/brand/Tile';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { AgendamentoCard } from '@/components/agendamento/AgendamentoCard';
import { TreinoStepper, textoDaEtapa } from '@/components/agendamento/TreinoStepper';
import { api } from '@/lib/api';
import { brl, hhmm, quando } from '@/lib/format';
import { janelaCodigo, normalizarConvite } from '@/lib/rules';
import { useJornada } from '@/store/jornadaStore';
import { accents, colors, fonts, kicker, radius, tipo, vidro, type Accent } from '@/theme/colors';
import type { Agendamento } from '@/types';

const ATIVOS = ['pendente_pagamento', 'aguardando_grupo', 'confirmado', 'em_andamento'];

/** Treino confirmado cujo código de início já pode ser visto no local (de 30 min antes até o fim). */
const codigoAberto = (a: Agendamento) => a.status === 'confirmado' && janelaCodigo(new Date(a.inicio), new Date(a.fim)) === 'aberta';

/** Treino feito que ainda espera a minha confirmação (o pagamento está guardado). */
const aConfirmar = (a: Agendamento) =>
  (a.status === 'concluido' || a.status === 'nao_compareceu') && !a.confirmado && !a.liberado && a.meu_valor > 0 && a.contestacao !== 'aberta';

function Destaque({ a }: { a: Agendamento }) {
  const detalhe = () => router.push(`/(aluno)/agendamento/${a.id}`);
  const cfg: Record<string, { cor: Accent; kicker: string; cta: string; icon: IconName; ir: () => void }> = {
    em_andamento: { cor: 'verde', kicker: 'ACONTECENDO AGORA', cta: 'Abrir central do treino', icon: 'shield', ir: () => router.push(`/treino/${a.id}`) },
    pendente_pagamento: { cor: 'branco', kicker: 'FALTA PAGAR', cta: 'Pagar com Pix', icon: 'qr', ir: () => router.push(a.papel === 'organizador' ? `/(aluno)/pagamento/${a.id}` : `/(aluno)/agendamento/${a.id}`) },
    aguardando_grupo: { cor: 'branco', kicker: 'TURMA SE FORMANDO', cta: a.papel === 'organizador' ? 'Ver turma e convite' : 'Ver turma', icon: 'users', ir: detalhe },
    confirmado: codigoAberto(a)
      ? { cor: 'verde', kicker: 'É HOJE · CÓDIGO NO LOCAL', cta: 'Ver código de início', icon: 'lock', ir: detalhe }
      : { cor: 'verde', kicker: 'PRÓXIMO TREINO', cta: 'Ver detalhes do treino', icon: 'calendar', ir: detalhe },
    concluido: { cor: 'verde', kicker: 'CONFIRME O TREINO', cta: a.avaliado ? 'Confirmar treino' : 'Confirmar e avaliar', icon: 'check', ir: detalhe },
    nao_compareceu: { cor: 'branco', kicker: 'FALTA REGISTRADA', cta: 'Ver detalhes', icon: 'alert-circle', ir: detalhe },
  };
  const c = cfg[a.status] ?? cfg.confirmado;
  const cor = accents[c.cor];
  const destaqueTxt = c.cor === 'verde' ? colors.mint : cor;
  return (
    <Tile cor={c.cor} onPress={detalhe} accessibilityLabel={`${c.kicker}: treino com ${a.personal_nome}`} style={{ padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[styles.kicker, { color: destaqueTxt }]}>{c.kicker}</Text>
        <Text style={[styles.quando, { color: destaqueTxt }]}>{a.status === 'em_andamento' ? `até ${hhmm(a.fim)}` : quando(a.inicio)}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
        <Avatar uri={a.personal_avatar} nome={a.personal_nome} size={52} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.nome} numberOfLines={1}>{a.personal_nome}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 3 }}>
            <Icon name={a.local_tipo === 'domicilio' ? 'home' : 'map-pin'} size={12} color={colors.textSecondary} style={{ marginTop: 3 }} />
            <Text style={styles.meta} numberOfLines={2}>{a.local_nome}</Text>
          </View>
        </View>
        <Text style={styles.valor}>{brl(a.meu_valor || a.valor_por_pessoa || a.valor)}</Text>
      </View>
      <View style={styles.passos}><TreinoStepper a={a} /></View>
      <Text style={styles.etapa}>{textoDaEtapa(a)}</Text>
      <Button title={c.cta} icon={c.icon} color={cor} onPress={c.ir} style={{ marginTop: 14 }} />
    </Tile>
  );
}

export default function MeusTreinos() {
  const [aba, setAba] = useState<'proximos' | 'historico'>('proximos');
  const [lista, setLista] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState('');

  const etapa = useJornada((s) => s.etapa);
  const [convite, setConvite] = useState(false);
  const [codigo, setCodigo] = useState('');

  const carregar = useCallback(async () => {
    try { setErro(''); setLista(await api.listMeusAgendamentos()); }
    catch (e: any) { setErro(e.message); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  useEffect(() => api.subscribeMeusTreinos(() => { carregar(); }), [carregar]);

  const prox = useMemo(() => lista.filter((a) => ATIVOS.includes(a.status)), [lista]);
  const hist = useMemo(() => lista.filter((a) => !ATIVOS.includes(a.status)).reverse(), [lista]);
  const destaque = useMemo(
    () => prox.find((a) => a.status === 'em_andamento')
      ?? prox.find(codigoAberto)
      ?? prox.find((a) => a.status === 'pendente_pagamento' && a.papel === 'organizador')
      ?? hist.find(aConfirmar)
      ?? prox[0],
    [prox, hist],
  );
  const resto = aba === 'proximos' ? prox.filter((a) => a.id !== destaque?.id) : hist.filter((a) => a.id !== destaque?.id);
  const avaliar = hist.filter((a) => aConfirmar(a) || (a.status === 'concluido' && !a.avaliado)).length;
  const abrirConvite = () => {
    const c = normalizarConvite(codigo);
    if (c.length < 6) return;
    setConvite(false); setCodigo('');
    router.push(`/convite/${c}`);
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} tintColor={colors.primary} onRefresh={async () => { setRefreshing(true); await carregar(); setRefreshing(false); }} />}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h}>Treinos</Text>
          <Text style={styles.sub}>Do Pix ao fim do treino, tudo aqui.</Text>
        </View>
        <Tap onPress={() => setConvite(true)} scaleTo={0.95} style={styles.conviteBtn} accessibilityRole="button" accessibilityLabel="Tenho um código de convite">
          <Icon name="users" size={15} color={colors.textPrimary} />
          <Text style={styles.conviteBtnT}>Convite</Text>
        </Tap>
      </View>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {loading ? <CardSkeleton n={2} /> : (
        <>
          {destaque && <Reveal i={0} style={{ marginBottom: 22 }}><Destaque a={destaque} /></Reveal>}

          <Segmentos<'proximos' | 'historico'>
            opcoes={[
              { id: 'proximos', label: prox.length ? `Próximos · ${prox.length}` : 'Próximos' },
              { id: 'historico', label: avaliar ? `Histórico · ${avaliar}` : 'Histórico' },
            ]}
            valor={aba}
            onChange={setAba}
            style={{ marginBottom: 16 }}
          />

          {resto.length === 0 ? (
            aba === 'proximos' ? (
              destaque ? <Text style={styles.nada}>Nenhum outro treino marcado.</Text> : (
                <Empty objeto="calendario" title={etapa === 'nenhuma' ? 'A sua primeira aula começa aqui' : 'Nenhum treino marcado'} text="Escolha o personal e o horário e pague por Pix. O treino aparece aqui na hora.">
                  <Button title={etapa === 'nenhuma' ? 'Marcar minha primeira aula' : 'Marcar um treino'} icon="arrow-right" pulsar={etapa === 'nenhuma'} onPress={() => router.push('/(aluno)/(tabs)/treinar')} />
                  {etapa === 'nenhuma' && <Button title="Ver como funciona" variant="ghost" onPress={() => router.push('/guia')} style={{ marginTop: 6 }} />}
                </Empty>
              )
            ) : <Empty objeto="trofeu" title="Seu histórico começa no primeiro treino" text="Treinos concluídos e cancelados ficam guardados aqui." />
          ) : resto.map((a, i) => (
            <Reveal key={a.id} i={i + 1}>
              <AgendamentoCard a={a} onPress={() => router.push(a.status === 'pendente_pagamento' && a.papel === 'organizador' ? `/(aluno)/pagamento/${a.id}` : `/(aluno)/agendamento/${a.id}`)}>
                {aba === 'historico' && (
                  <View style={styles.acoes}>
                    {aConfirmar(a) ? <Button title="Confirmar" icon="check" small onPress={() => router.push(`/(aluno)/agendamento/${a.id}`)} style={{ flex: 1 }} />
                      : a.status === 'concluido' && !a.avaliado ? <Button title="Avaliar" icon="star" small color={accents.branco} onPress={() => router.push(`/(aluno)/avaliar/${a.id}`)} style={{ flex: 1 }} /> : null}
                    <Button title={aConfirmar(a) || (a.status === 'concluido' && !a.avaliado) ? 'Repetir' : 'Treinar de novo'} icon="repeat" small variant="secondary" onPress={() => router.push(`/(aluno)/personal/${a.personal_id}`)} style={{ flex: 1 }} />
                  </View>
                )}
              </AgendamentoCard>
            </Reveal>
          ))}
        </>
      )}

      <Sheet visible={convite} onClose={() => setConvite(false)} title="Entrar com convite">
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
          <Objeto3D nome="turma" size={72} style={{ marginTop: -8, marginBottom: -8, marginLeft: -4 }} />
          <Text style={[styles.sub, { flex: 1, marginTop: 0, marginBottom: 0 }]}>Recebeu um código de alguém da turma? Digite aqui para ver o treino e pagar só a sua parte.</Text>
        </View>
        <Input label="Código do convite" icon="tag" value={codigo} onChangeText={(t) => setCodigo(t.toUpperCase().slice(0, 9))} autoCapitalize="characters" autoCorrect={false} placeholder="K7M2-Q9PX" onSubmitEditing={abrirConvite} returnKeyType="go" />
        <Button title="Ver convite" icon="arrow-right" onPress={abrirConvite} disabled={normalizarConvite(codigo).length < 6} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { color: colors.textPrimary, ...tipo.h1 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, marginTop: 4, marginBottom: 20 },
  kicker,
  quando: { fontFamily: fonts.semi, fontSize: 12, fontVariant: ['tabular-nums'] },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 18, letterSpacing: -0.4 },
  meta: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 4, flex: 1 },
  valor: { marginLeft: 12, color: colors.textPrimary, ...tipo.numero, fontSize: 17, letterSpacing: -0.5 },
  passos: { marginTop: 18, padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  etapa: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 13, marginTop: 12 },
  nada: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', marginVertical: 18 },
  acoes: { flexDirection: 'row', gap: 10, marginTop: 12 },
  conviteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38, borderRadius: radius.pill, ...vidro, marginTop: 4 },
  conviteBtnT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 13 },
});
