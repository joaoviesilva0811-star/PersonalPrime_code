import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Card, Chip, Empty, InlineAlert, Row, SectionTitle, StepIndicator, Title } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { DatePickerStrip } from '@/components/agendamento/DatePickerStrip';
import { TimeGrid } from '@/components/agendamento/TimeGrid';
import { accents, alpha, colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { brl, dataCurta, hhmm } from '@/lib/format';
import { MAX_PARTICIPANTES, dividirValor, gerarSlots, proximosDias } from '@/lib/rules';
import { useAuth } from '@/store/authStore';
import type { LocalTipo, PersonalResumo } from '@/types';

const LOCAIS: { tipo: LocalTipo; label: string; icon: IconName; cor: string }[] = [
  { tipo: 'academia', label: 'Academia', icon: 'barbell', cor: accents.verde },
  { tipo: 'parque', label: 'Parque', icon: 'sun', cor: accents.verde },
  { tipo: 'domicilio', label: 'Domicílio', icon: 'home', cor: accents.branco },
  { tipo: 'online', label: 'Online', icon: 'video', cor: accents.branco },
];

export default function Agendar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuth((s) => s.user)!;
  const [p, setP] = useState<PersonalResumo | null>(null);
  const [passo, setPasso] = useState(0);
  const [dia, setDia] = useState<Date | null>(null);
  const [hora, setHora] = useState<Date | null>(null);
  const [ocupados, setOcupados] = useState<Date[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [n, setN] = useState(1);
  const [local, setLocal] = useState<LocalTipo>('academia');
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const dias = useMemo(() => proximosDias(30), []);
  useEffect(() => { api.getPersonal(id).then(setP); }, [id]);
  useEffect(() => {
    if (!dia) return;
    setLoadingSlots(true); setHora(null);
    api.ocupados(id, dia).then(setOcupados).catch((e) => setErro(e.message)).finally(() => setLoadingSlots(false));
  }, [dia, id]);

  const slots = useMemo(() => (dia ? gerarSlots(dia, ocupados) : []), [dia, ocupados]);
  if (!p) return <Screen><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></Screen>;

  if (!user.telefoneVerificado) {
    return (
      <Screen>
        <Empty icon="smartphone" title="Verifique seu telefone" text="Para a segurança de todos, só usuários com telefone verificado podem agendar." />
        <Button title="Verificar agora" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } })} />
      </Screen>
    );
  }

  const porPessoa = dividirValor(p.preco_hora, n);
  const localNome = local === 'online' ? 'Videochamada' : local === 'domicilio' ? 'Seu endereço' : local === 'parque' ? `Parque — ${p.bairro}` : (p.sinal_verde_local ?? `Academia — ${p.bairro}`);

  const avancar = () => {
    setErro('');
    if (passo === 0 && !dia) return setErro('Escolha um dia.');
    if (passo === 1 && !hora) return setErro('Escolha um horário.');
    setPasso(passo + 1);
  };

  const confirmar = async () => {
    if (!hora) return;
    setErro(''); setBusy(true);
    try {
      const ag = await api.criarAgendamento({ personal: p, inicio: hora, participantes: n, local_tipo: local, local_nome: localNome, ponto: { latitude: p.latitude, longitude: p.longitude } });
      router.replace(`/(aluno)/pagamento/${ag.id}`);
    } catch (e: any) { setErro(e.message); setBusy(false); }
  };

  const rodape = (
    <View style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18, backgroundColor: '#0B0F0D', borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <View>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{hora ? `${dataCurta(hora)} · ${hhmm(hora)}` : dia ? dataCurta(dia) : 'Sessão de 1 hora'}</Text>
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 20, marginTop: 2 }}>{brl(p.preco_hora)}{n > 1 ? <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{`  ·  ${brl(porPessoa)} por pessoa`}</Text> : null}</Text>
        </View>
        <Text style={{ color: accents.verde, fontFamily: fonts.semi, fontSize: 12 }}>Passo {passo + 1} de 4</Text>
      </View>
      {passo < 3 ? <Button title="Continuar" icon="arrow-right" onPress={avancar} /> : <Button title="Confirmar e pagar com Pix" icon="qr" onPress={confirmar} loading={busy} />}
    </View>
  );

  return (
    <Screen footer={rodape}>
      <Pressable onPress={() => (passo ? setPasso(passo - 1) : router.back())} hitSlop={12} style={{ marginBottom: 14 }} accessibilityLabel="Voltar"><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
      <Title sub={`com ${p.nome}`}>Agendar treino</Title>
      <StepIndicator total={4} atual={passo} labels={['Data', 'Horário', 'Participantes', 'Resumo']} />
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {passo === 0 && (<>
        <SectionTitle>Em qual dia?</SectionTitle>
        <DatePickerStrip dias={dias} selecionado={dia} onSelect={setDia} />
        {dia && <Text style={{ color: colors.primary, fontFamily: fonts.semi, marginTop: 16 }}>{dataCurta(dia)} selecionado</Text>}
      </>)}

      {passo === 1 && (<>
        <SectionTitle>{`Horários — ${dia ? dataCurta(dia) : ''}`}</SectionTitle>
        {loadingSlots ? <ActivityIndicator color={colors.primary} /> : slots.every((s) => !s.livre) ? <Empty icon="clock" title="Sem horários livres" text="Escolha outro dia." /> : <TimeGrid slots={slots} selecionado={hora} onSelect={setHora} />}
        <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginTop: 12 }}>Sessões de 1 hora · horários riscados já estão ocupados.</Text>
      </>)}

      {passo === 2 && (<>
        <SectionTitle>Quantas pessoas vão treinar?</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
            <Pressable onPress={() => setN(Math.max(1, n - 1))} style={btn} accessibilityLabel="Menos um participante"><Icon name="minus" size={22} color={colors.primary} /></Pressable>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 44 }}>{n}</Text>
              <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{n === 1 ? 'participante' : 'participantes'}</Text>
            </View>
            <Pressable onPress={() => setN(Math.min(MAX_PARTICIPANTES, n + 1))} style={btn} accessibilityLabel="Mais um participante"><Icon name="plus" size={22} color={colors.primary} /></Pressable>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 16 }} />
          <Row icon="users" label="Valor da sessão" value={brl(p.preco_hora)} />
          <Row icon="dollar-sign" label="Por participante" value={brl(porPessoa)} color={colors.primary} />
        </Card>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginTop: 8 }}>Máximo de {MAX_PARTICIPANTES} participantes. A divisão arredonda para cima no centavo.</Text>
        <SectionTitle>Onde será o treino?</SectionTitle>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {LOCAIS.map((l) => {
            const on = local === l.tipo;
            return (
              <Pressable key={l.tipo} onPress={() => setLocal(l.tipo)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={{ width: '47.5%', padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: on ? l.cor : colors.border, backgroundColor: on ? alpha(l.cor, 0.1) : colors.surface, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(l.cor, on ? 0.2 : 0.1) }}><Icon name={l.icon} size={18} color={l.cor} /></View>
                <Text style={{ color: on ? l.cor : colors.textPrimary, fontFamily: fonts.semi, marginLeft: 10 }}>{l.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </>)}

      {passo === 3 && dia && hora && (<>
        <SectionTitle>Confira tudo</SectionTitle>
        <Card>
          <Row icon="user" label="Personal" value={p.nome} />
          <Row icon="calendar" label="Data" value={dataCurta(hora)} />
          <Row icon="clock" label="Horário" value={`${hhmm(hora)} – ${hhmm(new Date(hora.getTime() + 3_600_000))}`} />
          <Row icon="map-pin" label="Local" value={localNome} />
          <Row icon="users" label="Participantes" value={String(n)} />
          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
          <Row icon="tag" label="Total" value={brl(p.preco_hora)} color={colors.primary} />
          {n > 1 && <Row icon="divide" label="Por participante" value={brl(porPessoa)} />}
        </Card>
        <View style={{ height: 14 }} />
        <InlineAlert kind="info">O pagamento por Pix vale por 15 minutos. Depois disso o horário volta ao catálogo. O chat com o personal é liberado após a confirmação.</InlineAlert>
      </>)}

    </Screen>
  );
}

const btn = { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' } as const;
