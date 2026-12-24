import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Empty, InlineAlert, StarRating, Carregando, TopoTela } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Pop, Reveal, Tap } from '@/components/ui/Motion';
import { Tile } from '@/components/brand/Tile';
import { Objeto3D, type Objeto } from '@/components/brand/Objeto3D';
import { colors, fonts, kicker, radius, tipo, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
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
        <View style={{ alignItems: 'center' }}>
          <Pop><Objeto3D nome="turma" size={212} flutua luz={0.26} /></Pop>
          <Text style={[s.titulo, { textAlign: 'center' }]}>Alguém chamou você para treinar</Text>
          <Text style={[s.sub, { textAlign: 'center' }]}>Crie a sua conta para ver o personal, o horário e o valor da sua parte. O convite <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>{codigoLegivel(codigo)}</Text> fica guardado.</Text>
        </View>
        <View style={{ gap: 10, marginTop: 28 }}>
          <Button title="Criar conta de aluno" icon="arrow-right" pulsar onPress={() => { guardarConvite(codigo); router.push('/(auth)/cadastro-aluno'); }} />
          <Button title="Já tenho conta" variant="secondary" onPress={() => { guardarConvite(codigo); router.push('/(auth)/login'); }} />
        </View>
        <View style={{ gap: 10, marginTop: 28 }}>
          <Garantia objeto="escudo" t="O seu Pix fica guardado" s="O personal só recebe depois do treino." />
          <Garantia objeto="moedas" t="Se a turma não fechar, tudo volta" s="Você recebe 100% no mesmo Pix." />
        </View>
      </Screen>
    );
  }

  if (user.role !== 'aluno') {
    return (
      <Screen>
        <Topo onVoltar={sair} />
        <Empty objeto="turma" title="Convites são para alunos" text="Este código serve para um aluno entrar na turma e pagar a parte dele." />
      </Screen>
    );
  }

  if (carregando) return <Screen><Topo onVoltar={sair} /><Carregando texto="Abrindo o convite…" /></Screen>;

  if (!c) {
    return (
      <Screen>
        <Topo onVoltar={sair} />
        <Empty objeto="lupa" title="Convite não encontrado" text={erro || 'Confira o código com quem convidou você.'}>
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
            <Button title={!user.telefoneVerificado ? 'Confirmar telefone para entrar' : !parqOk ? 'Responder 7 perguntas de saúde' : `Entrar e pagar ${brl(c.valor_por_pessoa)}`} icon={!user.telefoneVerificado || !parqOk ? 'arrow-right' : 'qr'} loading={busy} onPress={entrar} />
          )}
        </View>
      )
    }>
      <Topo onVoltar={sair} />
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 104 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.over}>CONVITE {codigoLegivel(c.codigo)}</Text>
          <Text style={s.titulo}>{c.sou_organizador ? 'Este é o seu convite' : `${c.organizador} chamou você para treinar`}</Text>
        </View>
        <Objeto3D nome="turma" size={118} flutua luz={0.2} style={{ marginLeft: 6, marginRight: -8 }} />
      </View>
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
          <Sheen radius={radius.lg - 1} />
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
                <Objeto3D nome="prancheta" size={54} style={{ margin: -6 }} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={s.passoT}>Conte como está a sua saúde</Text>
                  <Text style={s.passoS}>7 perguntas de sim ou não, uma vez por ano.</Text>
                </View>
                <Icon name="chevron-right" size={18} color={colors.textSecondary} />
              </Tap>
            )}
            <Garantia objeto="escudo" t="Pagamento protegido" s="Seu Pix fica guardado até o treino acontecer." />
            <Garantia objeto="moedas" t="Se a turma não fechar, tudo volta" s={`Sem turma completa ${c.grupo_ate ? `até ${hhmm(c.grupo_ate)}` : 'no prazo'}, você recebe 100% no mesmo Pix.`} />
            <Garantia objeto="cronometro" t="Você reserva a vaga por 30 minutos" s="Tempo para pagar com calma. Depois disso, a vaga volta para a turma." />
          </View>
        </Reveal>
      )}

      {c.sou_organizador && <Button title="Ver a turma" icon="users" onPress={() => router.replace(`/(aluno)/agendamento/${c.agendamento_id}`)} style={{ marginTop: 16 }} />}
    </Screen>
  );
}

function Topo({ onVoltar }: { onVoltar: () => void }) {
  return <TopoTela titulo="Convite" onVoltar={onVoltar} />;
}

function Linha({ icon, t }: { icon: IconName; t: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
      <Icon name={icon} size={14} color={colors.textSecondary} />
      <Text style={s.linhaT} numberOfLines={2}>{t}</Text>
    </View>
  );
}

function Garantia({ objeto, t, s: sub }: { objeto: Objeto; t: string; s: string }) {
  return (
    <View style={s.passo}>
      <Objeto3D nome={objeto} size={54} style={{ margin: -6 }} />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={s.passoT}>{t}</Text>
        <Text style={s.passoS}>{sub}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  over: { ...kicker, color: colors.textSecondary },
  titulo: { color: colors.textPrimary, ...tipo.h1, marginTop: 6 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 340 },
  rot: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  nome: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 17, letterSpacing: -0.3, marginVertical: 2 },
  quando: { color: colors.textPrimary, ...tipo.numero, fontSize: 28, lineHeight: 34, letterSpacing: -1, marginTop: 18, marginBottom: 4 },
  linhaT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 13, flex: 1 },
  preco: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 14, padding: 16, borderRadius: radius.lg, ...vidro },
  precoV: { color: colors.textPrimary, ...tipo.numero, fontSize: 30, lineHeight: 36, letterSpacing: -1, marginTop: 2 },
  precoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, textAlign: 'right', lineHeight: 18 },
  passo: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: radius.lg, ...vidro },
  passoT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14 },
  passoS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2, lineHeight: 18 },
  rodape: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 },
});
