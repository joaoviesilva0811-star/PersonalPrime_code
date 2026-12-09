import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Empty, InlineAlert, StarRating } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Pop, Reveal, Tap } from '@/components/ui/Motion';
import { AccentIcon, Tile } from '@/components/brand/Tile';
import { accents, colors, fonts, radius } from '@/theme/colors';
import { api, codigoLegivel } from '@/lib/api';
import { brl, diaRelativo, hhmm, LOCAL_TIPO, quando } from '@/lib/format';
import { normalizarConvite } from '@/lib/rules';
import { guardarConvite, limparConvite } from '@/lib/convitePendente';
import { useAuth } from '@/store/authStore';
import type { Convite, Parq } from '@/types';

export default function ConviteTela() {
  const { codigo: bruto } = useLocalSearchParams<{ codigo: string }>();
  const codigo = normalizarConvite(bruto ?? '');
  const user = useAuth((s) => s.user);
  const [c, setC] = useState<Convite | null>(null);
  const [parq, setParq] = useState<Parq | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) limparConvite(); }, [user]);

  const carregar = useCallback(async () => {
    if (!user || user.role !== 'aluno' || !user.contratoAceitoEm) { setCarregando(false); return; }
    try {
      setErro('');
      const [cv, pq] = await Promise.all([api.verConvite(codigo), api.parq().catch(() => null)]);
      setC(cv); setParq(pq);
    } catch (e: any) { setErro(e.message); } finally { setCarregando(false); }
  }, [codigo, user]);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  const sair = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // sem conta: guarda o convite e leva para o login
  if (!user) {
    return (
      <Screen>
        <Topo onVoltar={sair} />
        <View style={{ alignItems: 'center', marginTop: 30 }}>
          <Pop><AccentIcon name="users" cor="verde" size={80} solid /></Pop>
          <Text style={[s.titulo, { textAlign: 'center', marginTop: 22 }]}>Você foi convidado para treinar</Text>
          <Text style={[s.sub, { textAlign: 'center' }]}>Entre ou crie sua conta de aluno para ver o treino e pagar a sua parte. O convite {codigoLegivel(codigo)} fica guardado.</Text>
        </View>
        <View style={{ gap: 10, marginTop: 26 }}>
          <Button title="Entrar" icon="arrow-right" onPress={() => { guardarConvite(codigo); router.push('/(auth)/login'); }} />
          <Button title="Criar conta de aluno" variant="secondary" onPress={() => { guardarConvite(codigo); router.push('/(auth)/cadastro-aluno'); }} />
        </View>
      </Screen>
    );
  }

  if (user.role !== 'aluno') {
    return (
      <Screen>
        <Topo onVoltar={sair} />
        <Empty icon="user" title="Convites são para alunos" text="Este código serve para um aluno entrar na turma e pagar a parte dele." />
      </Screen>
    );
  }

  if (carregando) return <Screen><Topo onVoltar={sair} /><ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} /></Screen>;

  if (!c) {
    return (
      <Screen>
        <Topo onVoltar={sair} />
        <Empty icon="tag" title="Convite não encontrado" text={erro || 'Confira o código com quem convidou você.'}>
          <Button title="Tentar outro código" variant="secondary" onPress={sair} />
        </Empty>
      </Screen>
    );
  }

  const minha = c.minha_cota;
  const parqOk = !!parq?.valido;
  const fechado = !c.aberto && !minha;

  const entrar = async () => {
    if (!user.telefoneVerificado) return router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } });
    if (!parqOk) return router.push('/(aluno)/parq');
    setErro(''); setBusy(true);
    try {
      const e = await api.entrarNoGrupo(codigo);
      if (e.status === 'paga') router.replace(`/(aluno)/agendamento/${e.agendamento_id}`);
      else router.replace(`/(aluno)/pagamento/${e.agendamento_id}?finalidade=minha_cota`);
    } catch (x: any) { setErro(x.message); setBusy(false); }
  };

  return (
    <Screen footer={
      c.sou_organizador || c.sou_personal ? undefined : (
        <View style={s.rodape}>
          {minha?.status === 'paga' ? (
            <Button title="Ver meu treino" icon="arrow-right" onPress={() => router.replace(`/(aluno)/agendamento/${c.agendamento_id}`)} />
          ) : minha?.status === 'reservada' ? (
            <Button title={`Pagar minha parte · ${brl(minha.valor)}`} icon="qr" onPress={() => router.replace(`/(aluno)/pagamento/${c.agendamento_id}?finalidade=minha_cota`)} />
          ) : fechado ? (
            <Button title="Encontrar um personal" icon="search" variant="secondary" onPress={() => router.replace('/(aluno)/(tabs)/busca')} />
          ) : (
            <Button title={!parqOk ? 'Responder o PAR-Q para entrar' : `Entrar e pagar ${brl(c.valor_por_pessoa)}`} icon={!parqOk ? 'activity' : 'qr'} loading={busy} onPress={entrar} />
          )}
        </View>
      )
    }>
      <Topo onVoltar={sair} />
      <Text style={s.over}>CONVITE {codigoLegivel(c.codigo)}</Text>
      <Text style={s.titulo}>{c.sou_organizador ? 'Este é o seu convite' : `${c.organizador} chamou você para treinar`}</Text>
      {!!erro && <View style={{ marginTop: 12 }}><InlineAlert>{erro}</InlineAlert></View>}

      <Reveal i={0}>
        <Tile cor="verde" style={{ marginTop: 18, padding: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={c.personal.avatar_url} nome={c.personal.nome} size={52} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.rot}>Personal</Text>
              <Text style={s.nome}>{c.personal.nome}</Text>
              <StarRating value={c.personal.rating} count={c.personal.total_avaliacoes} size={12} />
            </View>
          </View>
          <Text style={s.quando}>{diaRelativo(c.inicio)}, {hhmm(c.inicio)}</Text>
          <Linha icon={c.local_tipo === 'domicilio' ? 'home' : 'map-pin'} t={`${LOCAL_TIPO[c.local_tipo]} · ${c.local_nome}`} />
          <Linha icon="users" t={`Turma de ${c.participantes} · ${c.vagas_abertas === 0 ? 'completa' : c.vagas_abertas === 1 ? '1 vaga aberta' : `${c.vagas_abertas} vagas abertas`}`} />
          {c.grupo_ate && c.aberto && <Linha icon="clock" t={`A turma fecha ${quando(c.grupo_ate)}`} />}
        </Tile>
      </Reveal>

      <Reveal i={1}>
        <View style={s.preco}>
          <View style={{ flex: 1 }}>
            <Text style={s.rot}>{minha ? 'Sua parte' : 'Sua parte, se entrar'}</Text>
            <Text style={s.precoV}>{brl(minha?.valor ?? c.valor_por_pessoa)}</Text>
          </View>
          <Text style={s.precoS}>Treino completo{'\n'}{brl(c.valor_total)}</Text>
        </View>
      </Reveal>

      {fechado && <InlineAlert kind="warning">{c.vagas_abertas === 0 ? 'As vagas desta turma já foram preenchidas.' : 'Este convite não está mais aberto.'}</InlineAlert>}

      {!c.sou_organizador && !minha && !fechado && (
        <Reveal i={2}>
          <View style={{ gap: 10 }}>
            {!parqOk && parq && (
              <Tap onPress={() => router.push('/(aluno)/parq')} style={s.passo} accessibilityRole="button">
                <AccentIcon name="activity" cor="branco" size={38} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.passoT}>Responda o PAR-Q antes</Text>
                  <Text style={s.passoS}>7 perguntas de saúde, uma vez por ano.</Text>
                </View>
                <Icon name="chevron-right" size={18} color={colors.textSecondary} />
              </Tap>
            )}
            <Garantia icon="shield" t="Pagamento protegido" s="Seu Pix fica guardado até o treino acontecer." />
            <Garantia icon="rotate-ccw" t="Se a turma não fechar, tudo volta" s={`Sem turma completa ${c.grupo_ate ? `até ${hhmm(c.grupo_ate)}` : 'no prazo'}, você recebe 100% no mesmo Pix.`} />
            <Garantia icon="lock" t="Você reserva a vaga por 30 minutos" s="Tempo para pagar com calma. Depois disso, a vaga volta para a turma." />
          </View>
        </Reveal>
      )}

      {c.sou_organizador && <Button title="Ver a turma" icon="users" onPress={() => router.replace(`/(aluno)/agendamento/${c.agendamento_id}`)} style={{ marginTop: 16 }} />}
    </Screen>
  );
}

function Topo({ onVoltar }: { onVoltar: () => void }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 18 }}>
      <Tap onPress={onVoltar} style={s.redondo} accessibilityRole="button" accessibilityLabel="Voltar">
        <Icon name="arrow-left" size={20} color={colors.textPrimary} />
      </Tap>
    </View>
  );
}

function Linha({ icon, t }: { icon: IconName; t: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
      <Icon name={icon} size={14} color={colors.textSecondary} />
      <Text style={s.linhaT} numberOfLines={2}>{t}</Text>
    </View>
  );
}

function Garantia({ icon, t, s: sub }: { icon: IconName; t: string; s: string }) {
  return (
    <View style={s.passo}>
      <AccentIcon name={icon} cor="verde" size={38} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.passoT}>{t}</Text>
        <Text style={s.passoS}>{sub}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  redondo: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  over: { color: accents.verde, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.4 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.marca, fontSize: 27, letterSpacing: -0.6, marginTop: 6 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 340 },
  rot: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  nome: { color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 17, marginVertical: 2 },
  quando: { color: colors.textPrimary, fontFamily: fonts.marca, fontSize: 28, letterSpacing: -0.7, marginTop: 18, marginBottom: 4 },
  linhaT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13, flex: 1 },
  preco: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  precoV: { color: colors.textPrimary, fontFamily: fonts.marca, fontSize: 30, letterSpacing: -0.7, marginTop: 2 },
  precoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, textAlign: 'right', lineHeight: 18 },
  passo: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  passoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  passoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2, lineHeight: 17 },
  rodape: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: '#0B0F0D' },
});
