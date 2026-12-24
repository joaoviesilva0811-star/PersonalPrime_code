import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import * as Location from 'expo-location';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, BotaoVoltar, Carregando, Empty, InlineAlert, StarRating, TopoTela } from '@/components/ui/Common';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Pop, Reveal, Tap } from '@/components/ui/Motion';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { CartaoDestaque, CartaoEsmeralda } from '@/components/ui/Glass';
import { DatePickerStrip } from '@/components/agendamento/DatePickerStrip';
import { TimeGrid, TimeGridCarregando } from '@/components/agendamento/TimeGrid';
import { accents, alpha, colors, fonts, glass, kicker, radius, selecao, tipo, vidro } from '@/theme/colors';
import { Sheen } from '@/components/ui/Glass';
import { api } from '@/lib/api';
import { brl, dataCurta, diaRelativo, hhmm } from '@/lib/format';
import { MAX_PARTICIPANTES, RESERVA_EXPIRA_MIN, CREDITO_FALHA_PERSONAL, gerarSlots, grupoAte, partesIndividuais, podePagamentoIndividual, precoSessao, proximosDias, type Intervalo } from '@/lib/rules';
import { isPreview } from '@/lib/backend';
import { useAuth } from '@/store/authStore';
import type { LatLng, LocalTipo, ModoPagamento, Parq, PersonalResumo } from '@/types';

const LOCAIS: { tipo: LocalTipo; label: string; sub: string; icon: IconName }[] = [
  { tipo: 'academia', label: 'Academia', sub: 'onde o personal atende', icon: 'barbell' },
  { tipo: 'parque', label: 'Ao ar livre', sub: 'parque ou praça do bairro', icon: 'sun' },
  { tipo: 'domicilio', label: 'Em casa', sub: 'casa, prédio ou condomínio', icon: 'home' },
];
const PASSOS = ['Quando', 'Treino', 'Resumo'];

export default function Agendar() {
  const { id, inicio } = useLocalSearchParams<{ id: string; inicio?: string }>();
  const user = useAuth((s) => s.user)!;
  const [p, setP] = useState<PersonalResumo | null>(null);
  const [passo, setPasso] = useState(0);
  const rolagem = useRef<ScrollViewInstance>(null);
  // cada etapa começa do topo
  useEffect(() => { rolagem.current?.scrollTo({ y: 0, animated: false }); }, [passo]);
  const [dia, setDia] = useState<Date | null>(null);
  const [hora, setHora] = useState<Date | null>(null);
  const [ocupados, setOcupados] = useState<Intervalo[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [n, setN] = useState(1);
  const [modo, setModo] = useState<ModoPagamento>('organizador');
  const [local, setLocal] = useState<LocalTipo>('academia');
  const [endereco, setEndereco] = useState('');
  const [pontoCasa, setPontoCasa] = useState<LatLng | null>(null);
  const [localizando, setLocalizando] = useState(false);
  const [parq, setParq] = useState<Parq | null>(null);
  const [credito, setCredito] = useState(0);
  const [erro, setErro] = useState('');
  const [busy, setBusy] = useState(false);

  const dias = useMemo(() => proximosDias(30), []);
  useEffect(() => { api.getPersonal(id).then(setP); }, [id]);
  useEffect(() => { api.creditos().then((c) => setCredito(c.saldo)).catch(() => undefined); }, []);
  // o PAR-Q pode ser respondido no meio do caminho: confere de novo ao voltar para a tela
  useFocusEffect(useCallback(() => { api.parq().then(setParq).catch(() => undefined); }, []));

  // quem vem de Treinar já traz o horário sugerido; ele só é marcado se continuar livre
  const pedido = useRef(inicio ? new Date(inicio).getTime() : NaN);
  // abre já no primeiro dia com horário livre (hoje, se ainda der)
  useEffect(() => {
    let vivo = true;
    const doPedido = dias.find((d) => pedido.current >= d.getTime() && pedido.current < d.getTime() + 86_400_000);
    if (doPedido) { setDia(doPedido); return; }
    (async () => {
      for (const d of dias.slice(0, 7)) {
        const oc = await api.ocupados(id, d).catch(() => [] as Intervalo[]);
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
    api.ocupados(id, dia).then((oc) => {
      setOcupados(oc);
      const livre = gerarSlots(dia, oc).find((x) => x.livre && x.inicio.getTime() === pedido.current);
      pedido.current = NaN;
      if (livre) setHora(livre.inicio);
    }).catch((e) => setErro(e.message)).finally(() => setLoadingSlots(false));
  }, [dia, id]);

  const individualOk = !!hora && podePagamentoIndividual(hora);
  useEffect(() => { if (n === 1 || !individualOk) setModo('organizador'); }, [n, individualOk]);

  // treino em casa: o ponto do check-in é a localização do aluno
  const usarMinhaLocalizacao = async () => {
    setErro(''); setLocalizando(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Permita a localização: o início do treino em casa é conferido nesse ponto.');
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
  if (!p) return <Screen><TopoTela titulo="Agendar" /><Carregando texto="Carregando a agenda do personal…" /></Screen>;

  if (!user.telefoneVerificado) {
    return (
      <Screen>
        <TopoTela titulo="Agendar" />
        <Empty objeto="balao" title="Confirme o seu telefone" text="Para a segurança de todos, só quem confirmou o telefone por SMS pode marcar treinos. Leva menos de um minuto." />
        <Button title="Receber o código" icon="arrow-right" onPress={() => router.push({ pathname: '/(auth)/verificar-telefone', params: { telefone: user.telefone } })} />
      </Screen>
    );
  }

  const total = precoSessao(p.preco_hora, p.preco_pessoa_extra, n);
  const partes = partesIndividuais(total, n);
  const minhaParte = modo === 'individual' ? partes.organizador : total;
  const usaCredito = Math.min(credito, minhaParte);
  const pixAgora = Math.round((minhaParte - usaCredito) * 100) / 100;
  const prazoGrupo = hora ? grupoAte(new Date(), hora) : null;
  const localNome = local === 'domicilio' ? endereco.trim() : local === 'parque' ? `Parque — ${p.bairro}` : (p.sinal_verde_local ?? `Academia — ${p.bairro}`);
  const ponto: LatLng = local === 'domicilio' && pontoCasa ? pontoCasa : { latitude: p.latitude, longitude: p.longitude };
  const parqOk = !!parq?.valido;

  const avancar = () => {
    setErro('');
    if (passo === 0 && !dia) return setErro('Escolha um dia.');
    if (passo === 0 && !hora) return setErro('Escolha um horário.');
    if (passo === 1 && local === 'domicilio') {
      if (endereco.trim().length < 6) return setErro('Informe o endereço do treino: rua, número e complemento.');
      if (!pontoCasa) return setErro('Toque em "Marcar minha localização": é nesse ponto que o treino começa.');
    }
    setPasso(passo + 1);
  };

  const reservar = async () => {
    if (!hora) return;
    if (!parqOk) return setErro('Responda o questionário de saúde antes de reservar.');
    setErro(''); setBusy(true);
    try {
      const ag = await api.criarAgendamento({ personal: p, inicio: hora, participantes: n, local_tipo: local, local_nome: localNome, ponto, modo });
      router.replace(`/(aluno)/pagamento/${ag.id}`);
    } catch (e: any) { setErro(e.message); setBusy(false); }
  };

  const rodape = (
    <View style={s.rodape}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.rodapeR}>{hora ? `${diaRelativo(hora)} · ${hhmm(hora)}` : dia ? dataCurta(dia) : 'Sessão de 1 hora'}{n > 1 ? ` · ${n} pessoas` : ''}</Text>
          <Text style={s.rodapeV}>{brl(passo === 2 ? pixAgora : minhaParte)}<Text style={s.rodapeS}>{passo === 2 ? '  no Pix agora' : modo === 'individual' ? '  sua parte' : n > 1 ? '  o treino todo' : ''}</Text></Text>
        </View>
        <View style={s.passoPill}><Text style={s.passoPillT}>Passo {passo + 1} de {PASSOS.length}</Text></View>
      </View>
      {passo < PASSOS.length - 1
        ? <Button title="Continuar" icon="arrow-right" onPress={avancar} disabled={passo === 0 && !hora} />
        : parq && !parqOk
          ? <Button key="parq" title="Responder 7 perguntas de saúde" icon="arrow-right" onPress={() => router.push('/(aluno)/parq')} />
          : <Button key="reservar" title={pixAgora > 0 ? 'Reservar e pagar com Pix' : 'Reservar com meu crédito'} icon={pixAgora > 0 ? 'qr' : 'check'} onPress={reservar} loading={busy} disabled={!parqOk} />}
    </View>
  );

  return (
    <Screen footer={rodape} scrollRef={rolagem}>
      <View style={s.topo}>
        <BotaoVoltar onPress={() => (passo ? setPasso(passo - 1) : router.back())} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.topoR}>Agendar com</Text>
          <Text style={s.topoT} numberOfLines={1}>{p.nome}</Text>
        </View>
        <Avatar uri={p.avatar_url} nome={p.nome} size={42} />
      </View>

      <View style={s.passos}>
        {PASSOS.map((t, i) => (
          <Pressable key={t} onPress={() => i < passo && setPasso(i)} style={{ flex: 1 }} accessibilityRole="button" accessibilityState={{ selected: i === passo }}>
            <View style={[s.passoB, i < passo && s.passoBFeito, i === passo && s.passoBAgora]} />
            <Text style={[s.passoT, i === passo && { color: colors.textPrimary }, i < passo && { color: colors.textSecondary }]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}

      {passo === 0 && (<Reveal i={0}>
        <Text style={s.h}>Em qual dia?</Text>
        <DatePickerStrip dias={dias} selecionado={dia} onSelect={setDia} />
        <Text style={[s.h, { marginTop: 24 }]}>{dia ? `Horários de ${diaRelativo(dia).toLowerCase()}` : 'Horários'}</Text>
        {!dia || loadingSlots ? <TimeGridCarregando /> : slots.every((x) => !x.livre) ? (
          <Empty objeto="cronometro" title="Sem horários livres neste dia" text="Escolha outro dia na lista acima." />
        ) : <TimeGrid slots={slots} selecionado={hora} onSelect={setHora} />}
        <Text style={s.nota}>Sessões de 1 hora, com pelo menos 30 minutos de antecedência.</Text>
      </Reveal>)}

      {passo === 1 && (<Reveal i={0}>
        <Text style={s.h}>Quem vai treinar?</Text>
        <View style={s.card}>
          <Sheen radius={radius.lg - 1} />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Tap onPress={() => setN(Math.max(1, n - 1))} scaleTo={0.92} style={[s.cont, n === 1 && s.contFim]} accessibilityRole="button" accessibilityLabel="Menos uma pessoa" accessibilityState={{ disabled: n === 1 }}><Icon name="minus" size={20} color={n === 1 ? colors.textDisabled : colors.textPrimary} /></Tap>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Pop key={n}><Text style={s.contN}>{n}</Text></Pop>
              <Text style={s.contS}>{n === 1 ? 'só você' : `você + ${n - 1}`}</Text>
            </View>
            <Tap onPress={() => setN(Math.min(MAX_PARTICIPANTES, n + 1))} scaleTo={0.92} style={[s.cont, n === MAX_PARTICIPANTES && s.contFim]} accessibilityRole="button" accessibilityLabel="Mais uma pessoa" accessibilityState={{ disabled: n === MAX_PARTICIPANTES }}><Icon name="plus" size={20} color={n === MAX_PARTICIPANTES ? colors.textDisabled : colors.textPrimary} /></Tap>
          </View>
          <View style={s.pessoas}>
            {Array.from({ length: MAX_PARTICIPANTES }, (_, i) => (
              <View key={i} style={[s.pessoa, i < n && s.pessoaOn]}>
                <Icon name="user" size={15} color={i < n ? selecao.texto : colors.textMuted} />
              </View>
            ))}
          </View>
          <View style={s.div} />
          <Linha l="Sessão individual" v={brl(p.preco_hora)} />
          {n > 1 && <Linha l={`${n - 1} ${n === 2 ? 'pessoa' : 'pessoas'} a mais × ${brl(p.preco_pessoa_extra)}`} v={`+ ${brl(p.preco_pessoa_extra * (n - 1))}`} />}
          <Linha l="Treino completo" v={brl(total)} forte />
        </View>

        {n > 1 && (<>
          <Text style={[s.h, { marginTop: 24 }]}>Como a turma vai pagar?</Text>
          <View style={{ gap: 10 }}>
            <Opcao on={modo === 'organizador'} onPress={() => setModo('organizador')} icon="credit-card" titulo="Eu pago tudo" sub={`Você paga ${brl(total)} e leva a turma.`} />
            <Opcao on={modo === 'individual'} off={!individualOk} onPress={() => individualOk && setModo('individual')} icon="users" titulo="Cada um paga a sua parte"
              sub={individualOk ? `Você paga ${brl(partes.organizador)} e manda um convite. Cada pessoa paga ${brl(partes.convidado)} pelo app.` : 'Disponível para treinos com pelo menos 1h30 de antecedência.'} />
          </View>
          {modo === 'individual' && prazoGrupo && (
            <View style={[s.card, { marginTop: 10, flexDirection: 'row', gap: 12 }]}>
              <Sheen radius={radius.lg - 1} />
              <Icon name="clock" size={18} color={accents.branco} style={{ marginTop: 2 }} />
              <Text style={[s.corpo, { flex: 1 }]}>A turma tem até <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi }}>{diaRelativo(prazoGrupo).toLowerCase()} às {hhmm(prazoGrupo)}</Text> para pagar. Se faltar alguém, você escolhe: pagar as vagas abertas, treinar com quem pagou ou deixar cancelar, com reembolso total para todos.</Text>
            </View>
          )}
        </>)}

        <Text style={[s.h, { marginTop: 24 }]}>Onde?</Text>
        <View style={{ gap: 10 }}>
          {LOCAIS.map((l) => (
            <Opcao key={l.tipo} on={local === l.tipo} icon={l.icon} titulo={l.label} sub={l.tipo === 'academia' ? (p.sinal_verde_local ?? l.sub) : l.sub}
              onPress={() => { setLocal(l.tipo); if (l.tipo === 'domicilio' && !pontoCasa) usarMinhaLocalizacao(); }} />
          ))}
        </View>
        {local === 'domicilio' && (
          <View style={[s.card, { marginTop: 12 }]}>
            <Sheen radius={radius.lg - 1} />
            <Input label="Endereço do treino" icon="map-pin" value={endereco} onChangeText={setEndereco} placeholder="Rua, número, apartamento ou bloco" autoComplete="street-address" textContentType="fullStreetAddress" />
            <Pressable onPress={usarMinhaLocalizacao} disabled={localizando} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
              {localizando ? <ActivityIndicator size="small" color={colors.mint} /> : <Icon name={pontoCasa ? 'check-circle' : 'navigation'} size={18} color={colors.mint} />}
              <Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 13, marginLeft: 8, flex: 1 }}>{localizando ? 'Buscando sua localização…' : pontoCasa ? 'Localização marcada' : 'Marcar minha localização'}</Text>
            </Pressable>
            <View style={[s.linhaIc, { marginTop: 12 }]}>
              <Icon name="lock" size={14} color={colors.textSecondary} />
              <Text style={[s.nota, { marginTop: 0, flex: 1 }]}>O personal só vê o endereço completo depois do pagamento. Antes disso, aparece só a região.</Text>
            </View>
          </View>
        )}
      </Reveal>)}

      {passo === 2 && dia && hora && (<Reveal i={0}>
        <CartaoDestaque>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Avatar uri={p.avatar_url} nome={p.nome} size={48} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.nomeT}>{p.nome}</Text>
              <StarRating value={p.rating} count={p.total_avaliacoes} size={12} />
            </View>
          </View>
          <Text style={[s.over, { marginTop: 18, marginBottom: 0 }]}>Seu treino</Text>
          <Text style={s.resumoT}>{diaRelativo(hora)}, {hhmm(hora)}</Text>
          <Text style={s.corpo}>{hhmm(hora)} – {hhmm(new Date(hora.getTime() + 3_600_000))} · {localNome}</Text>
          <Text style={s.corpo}>{n === 1 ? 'Treino individual' : `${n} pessoas · ${modo === 'individual' ? 'cada um paga a sua parte' : 'você paga tudo'}`}</Text>
        </CartaoDestaque>

        <View style={[s.card, { marginTop: 12 }]}>
          <Sheen radius={radius.lg - 1} />
          <Linha l={n > 1 ? `Treino para ${n} pessoas` : 'Sessão de 1 hora'} v={brl(total)} />
          {modo === 'individual' && <Linha l={`${n - 1} ${n === 2 ? 'convidado paga' : 'convidados pagam'} ${brl(partes.convidado)} cada`} v={`− ${brl(partes.convidado * (n - 1))}`} />}
          {usaCredito > 0 && <Linha l="Seu crédito" v={`− ${brl(usaCredito)}`} verde />}
          <View style={s.div} />
          <Linha l="No Pix agora" v={brl(pixAgora)} forte />
          <Text style={[s.nota, { marginTop: 6 }]}>O Pix vale por {RESERVA_EXPIRA_MIN} minutos. Depois disso o horário volta para a agenda do personal.</Text>
        </View>

        {!parqOk && parq && (
          <CartaoEsmeralda style={{ marginTop: 12, padding: 16, borderRadius: radius.xl }} onPress={() => router.push('/(aluno)/parq')} accessibilityLabel="Responder questionário de saúde">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={s.nomeT}>{parq.respondido ? 'Atualize o questionário de saúde' : 'Só falta o questionário de saúde'}</Text>
                <Text style={[s.corpo, { marginTop: 3, color: 'rgba(226,247,236,0.84)' }]}>São 7 perguntas de sim ou não. Leva um minuto e vale por um ano.</Text>
              </View>
              <Objeto3D nome="prancheta" size={84} style={{ marginLeft: 6, marginRight: -4 }} />
            </View>
          </CartaoEsmeralda>
        )}

        <View style={[s.card, { marginTop: 12 }]}>
          <Sheen radius={radius.lg - 1} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Objeto3D nome="escudo" size={64} style={{ marginLeft: -8, marginTop: -6, marginRight: -4 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.nomeT}>Pagamento protegido</Text>
              <Text style={[s.corpo, { marginTop: 2 }]}>O dinheiro fica guardado pelo Personal Prime e só vai para o personal depois do treino: quando você confirma ou, se você não contar nenhum problema, 24 h depois (48 h nos primeiros treinos dele).</Text>
            </View>
          </View>
          <View style={s.div} />
          <Text style={s.over}>Se você cancelar</Text>
          <View style={s.regua}>
            <Faixa v="100%" t="até 2 h antes" tom="verde" />
            <Faixa v="50%" t="2 h a 30 min" tom="branco" />
            <Faixa v="0%" t="menos de 30 min" tom="perigo" />
          </View>
          <Text style={[s.nota, { marginTop: 10 }]}>Se o personal cancelar, você recebe 100% de volta. Se ele cancelar com menos de 24 h ou não aparecer, ganha também {brl(CREDITO_FALHA_PERSONAL)} de crédito. Devoluções voltam para o mesmo Pix.</Text>
        </View>
      </Reveal>)}
    </Screen>
  );
}

function Linha({ l, v, forte, verde }: { l: string; v: string; forte?: boolean; verde?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 }}>
      <Text style={[s.linhaL, forte && { color: colors.textPrimary, fontFamily: fonts.semi }]}>{l}</Text>
      <Text style={[s.linhaV, forte && { fontSize: 17 }, verde && { color: colors.mint }]}>{v}</Text>
    </View>
  );
}

function Opcao({ on, off, onPress, icon, titulo, sub }: { on: boolean; off?: boolean; onPress: () => void; icon: IconName; titulo: string; sub: string }) {
  return (
    <Tap onPress={onPress} scaleTo={0.98} style={[s.op, on && s.opOn, off && { opacity: 0.5 }]} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: off }}>
      <View style={[s.opIc, on && s.opIcOn]}>
        <Icon name={icon} size={18} color={on ? selecao.texto : colors.textSecondary} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.opT}>{titulo}</Text>
        <Text style={s.opS}>{sub}</Text>
      </View>
      <View style={[s.radio, on && { borderColor: colors.primary }]}>{on && <View style={s.radioDot} />}</View>
    </Tap>
  );
}

/** Faixa da régua de reembolso: verde tingido, neutra ou vermelha (as mesmas da folha de cancelar). */
function Faixa({ v, t, tom }: { v: string; t: string; tom: 'verde' | 'branco' | 'perigo' }) {
  const fundo = tom === 'verde' ? { borderColor: 'rgba(61,214,140,0.32)', backgroundColor: selecao.fundo }
    : tom === 'perigo' ? { borderColor: alpha(accents.perigo, 0.3), backgroundColor: alpha(accents.perigo, 0.06) }
    : { borderColor: colors.borderStrong, backgroundColor: glass.fill };
  const cor = tom === 'verde' ? selecao.texto : tom === 'perigo' ? '#FF9FA2' : colors.textPrimary;
  return (
    <View style={[s.faixa, fundo]}>
      <Text style={[s.faixaV, { color: cor }]}>{v}</Text>
      <Text style={s.faixaT}>{t}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  topoR: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  topoT: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.4 },
  passos: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  passoB: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  passoBFeito: { backgroundColor: alpha(colors.primary, 0.55) },
  passoBAgora: { backgroundColor: colors.primary },
  passoT: { color: colors.textMuted, fontFamily: fonts.semi, fontSize: 12, marginTop: 7 },
  h: { color: colors.textPrimary, ...tipo.h3, marginBottom: 12 },
  nota: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, marginTop: 14 },
  corpo: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 4 },
  card: { ...vidro, borderRadius: radius.lg, padding: 16 },
  div: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  cont: { width: 48, height: 48, borderRadius: 24, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, alignItems: 'center', justifyContent: 'center' },
  contFim: { backgroundColor: 'transparent', borderTopColor: glass.border },
  contN: { color: colors.textPrimary, ...tipo.numero, fontSize: 46, lineHeight: 52, letterSpacing: -1.5 },
  contS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  pessoas: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 14 },
  pessoa: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: glass.border, backgroundColor: 'rgba(0,0,0,0.2)', alignItems: 'center', justifyContent: 'center' },
  pessoaOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda },
  linhaL: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 13, flex: 1, marginRight: 10 },
  linhaV: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, fontVariant: ['tabular-nums'] },
  op: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fill },
  opOn: { borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, backgroundColor: selecao.fundo },
  opIc: { width: 40, height: 40, borderRadius: radius.sm, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: glass.fillStrong, alignItems: 'center', justifyContent: 'center' },
  opT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 },
  opIcOn: { backgroundColor: 'rgba(61,214,140,0.16)', borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  opS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2, lineHeight: 17 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.textMuted, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  linhaIc: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  nomeT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15, letterSpacing: -0.2 },
  resumoT: { color: colors.textPrimary, ...tipo.numero, fontSize: 28, lineHeight: 34, letterSpacing: -0.9, marginTop: 4 },
  over: { ...kicker, color: colors.textSecondary, marginBottom: 8 },
  regua: { flexDirection: 'row', gap: 6 },
  faixa: { flex: 1, paddingVertical: 10, paddingHorizontal: 10, borderRadius: radius.sm, borderWidth: 1 },
  faixaV: { fontFamily: fonts.semi, fontSize: 15 },
  faixaT: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 11.5, marginTop: 2 },
  rodape: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  rodapeR: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  rodapeV: { color: colors.textPrimary, ...tipo.numero, fontSize: 21, letterSpacing: -0.6, marginTop: 2 },
  rodapeS: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 },
  passoPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: glass.fill, borderWidth: 1, borderColor: glass.border },
  passoPillT: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12 },
});
