import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Card, Empty, InlineAlert, Row, SectionTitle, StarRating, StepIndicator, Title } from '@/components/ui/Common';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { DatePickerStrip } from '@/components/agendamento/DatePickerStrip';
import { TimeGrid } from '@/components/agendamento/TimeGrid';
import { accents, alpha, colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { brl, dataCurta, hhmm } from '@/lib/format';
import { MAX_PARTICIPANTES, dividirValor, gerarSlots, proximosDias } from '@/lib/rules';
import { isPreview } from '@/lib/backend';
import { useAuth } from '@/store/authStore';
import type { LatLng, LocalTipo, PersonalResumo } from '@/types';

// Treinos presenciais: o check-in confere se os dois estão no ponto combinado.
const LOCAIS: { tipo: LocalTipo; label: string; sub: string; icon: IconName; cor: string }[] = [
  { tipo: 'academia', label: 'Academia', sub: 'onde o personal atende', icon: 'barbell', cor: accents.verde },
  { tipo: 'parque', label: 'Parque', sub: 'ao ar livre, no bairro', icon: 'sun', cor: accents.verde },
  { tipo: 'domicilio', label: 'Casa ou condomínio', sub: 'no seu endereço', icon: 'home', cor: accents.branco },
];
const PASSOS = ['Quando', 'Treino', 'Resumo'];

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
  const [endereco, setEndereco] = useState('');
  const [pontoCasa, setPontoCasa] = useState<LatLng | null>(null);
  const [localizando, setLocalizando] = useState(false);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const dias = useMemo(() => proximosDias(30), []);
  useEffect(() => { api.getPersonal(id).then(setP); }, [id]);
  // abre já no primeiro dia com horário livre (hoje, se ainda der)
  useEffect(() => {
    let vivo = true;
    (async () => {
      for (const d of dias.slice(0, 7)) {
        const oc = await api.ocupados(id, d).catch(() => [] as Date[]);
        if (!vivo) return;
        if (gerarSlots(d, oc).some((s) => s.livre)) { setDia(d); return; }
      }
      if (vivo) setDia(dias[0]);
    })();
    return () => { vivo = false; };
  }, [dias, id]);
  useEffect(() => {
    if (!dia) return;
    setLoadingSlots(true); setHora(null);
    api.ocupados(id, dia).then(setOcupados).catch((e) => setErro(e.message)).finally(() => setLoadingSlots(false));
  }, [dia, id]);

  // treino em casa: o ponto do check-in é a localização do aluno
  const usarMinhaLocalizacao = async () => {
    setErro(''); setLocalizando(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Permita a localização: o check-in do treino em casa usa esse ponto.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPontoCasa({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      try {
        const [r] = await Location.reverseGeocodeAsync(pos.coords);
        const sugestao = r ? [r.street, r.streetNumber ?? r.name, r.district].filter(Boolean).join(', ') : '';
        if (sugestao) setEndereco((atual) => atual || sugestao);
      } catch { /* o endereço pode ser digitado */ }
    } catch (e: any) {
      if (isPreview && p) setPontoCasa({ latitude: p.latitude + 0.004, longitude: p.longitude + 0.003 });
      else setErro(e.message ?? 'Não foi possível obter sua localização.');
    } finally { setLocalizando(false); }
  };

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
  const localNome = local === 'domicilio' ? endereco.trim() : local === 'parque' ? `Parque — ${p.bairro}` : (p.sinal_verde_local ?? `Academia — ${p.bairro}`);
  const ponto: LatLng = local === 'domicilio' && pontoCasa ? pontoCasa : { latitude: p.latitude, longitude: p.longitude };

  const avancar = () => {
    setErro('');
    if (passo === 0 && !dia) return setErro('Escolha um dia.');
    if (passo === 0 && !hora) return setErro('Escolha um horário.');
    if (passo === 1 && local === 'domicilio') {
      if (endereco.trim().length < 6) return setErro('Informe o endereço do treino (rua, número e complemento).');
      if (!pontoCasa) return setErro('Toque em "Usar minha localização" para marcar o ponto do check-in.');
    }
    setPasso(passo + 1);
  };

  const confirmar = async () => {
    if (!hora) return;
    setErro(''); setBusy(true);
    try {
      const ag = await api.criarAgendamento({ personal: p, inicio: hora, participantes: n, local_tipo: local, local_nome: localNome, ponto });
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
        <Text style={{ color: accents.verde, fontFamily: fonts.semi, fontSize: 12 }}>Passo {passo + 1} de {PASSOS.length}</Text>
      </View>
      {passo < PASSOS.length - 1 ? <Button title="Continuar" icon="arrow-right" onPress={avancar} disabled={passo === 0 && !hora} /> : <Button title="Confirmar e pagar com Pix" icon="qr" onPress={confirmar} loading={busy} />}
    </View>
  );

  return (
    <Screen footer={rodape}>
      <Pressable onPress={() => (passo ? setPasso(passo - 1) : router.back())} hitSlop={12} style={{ marginBottom: 14 }} accessibilityLabel="Voltar"><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
      <Title sub={`com ${p.nome}`}>Agendar treino</Title>
      <StepIndicator total={PASSOS.length} atual={passo} labels={PASSOS} />
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {passo === 0 && (<>
        <SectionTitle>Em qual dia?</SectionTitle>
        <DatePickerStrip dias={dias} selecionado={dia} onSelect={setDia} />
        <SectionTitle>{dia ? `Horários · ${dataCurta(dia)}` : 'Horários'}</SectionTitle>
        {!dia || loadingSlots ? <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} /> : slots.every((x) => !x.livre) ? (
          <Empty icon="clock" title="Sem horários livres neste dia" text="Escolha outro dia na lista acima." />
        ) : <TimeGrid slots={slots} selecionado={hora} onSelect={setHora} />}
        <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginTop: 14 }}>Sessões de 1 hora. Horários riscados já estão reservados.</Text>
      </>)}

      {passo === 1 && (<>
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
        <View style={{ gap: 10 }}>
          {LOCAIS.map((l) => {
            const on = local === l.tipo;
            return (
              <Pressable key={l.tipo} onPress={() => { setLocal(l.tipo); if (l.tipo === 'domicilio' && !pontoCasa) usarMinhaLocalizacao(); }} accessibilityRole="radio" accessibilityState={{ selected: on }}
                style={{ padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: on ? l.cor : colors.border, backgroundColor: on ? alpha(l.cor, 0.08) : colors.surface, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(l.cor, on ? 0.2 : 0.1) }}><Icon name={l.icon} size={19} color={l.cor} /></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 }}>{l.label}</Text>
                  <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 1 }}>{l.tipo === 'academia' ? (p.sinal_verde_local ?? l.sub) : l.sub}</Text>
                </View>
                <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? l.cor : colors.textMuted, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: l.cor }} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        {local === 'domicilio' && (
          <Card style={{ marginTop: 14 }}>
            <Input label="Endereço do treino" icon="map-pin" value={endereco} onChangeText={setEndereco} placeholder="Rua, número, apartamento ou bloco" autoComplete="street-address" textContentType="fullStreetAddress" />
            <Pressable onPress={usarMinhaLocalizacao} disabled={localizando} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
              {localizando ? <ActivityIndicator size="small" color={colors.primary} /> : <Icon name={pontoCasa ? 'check-circle' : 'navigation'} size={18} color={colors.primary} />}
              <Text style={{ color: colors.primary, fontFamily: fonts.semi, fontSize: 13, marginLeft: 8, flex: 1 }}>{pontoCasa ? 'Localização marcada para o check-in' : 'Usar minha localização'}</Text>
            </Pressable>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, marginTop: 8, lineHeight: 17 }}>O personal recebe esse endereço na reserva para chegar até você.</Text>
          </Card>
        )}
      </>)}

      {passo === 2 && dia && hora && (<>
        <SectionTitle>Confira tudo</SectionTitle>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Avatar uri={p.avatar_url} nome={p.nome} size={48} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 16 }}>{p.nome}</Text>
              <StarRating value={p.rating} count={p.total_avaliacoes} />
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border, marginBottom: 8 }} />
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
