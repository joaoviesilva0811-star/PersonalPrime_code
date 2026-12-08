import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Share, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Avatar, Card, Empty, InlineAlert, Row, SectionTitle, StatusBadge } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { MiniMap } from '@/components/mapa/MiniMap';
import { CancelSheet } from './CancelSheet';
import { accents, colors, fonts, radius } from '@/theme/colors';
import { TreinoStepper, textoDaEtapa } from './TreinoStepper';
import { api } from '@/lib/api';
import { hasBackend } from '@/lib/backend';
import { brl, dataHora, hhmm } from '@/lib/format';
import { dividirValor, personalAusente, previewRepasse, CHECKIN_RAIO_M } from '@/lib/rules';
import { useAuth } from '@/store/authStore';
import { useLocalizacao } from '@/hooks/useLocalizacao';
import type { Agendamento } from '@/types';
import { confirmar } from '@/components/ui/Dialogo';

export function AgendamentoDetalhe({ id }: { id: string }) {
  const user = useAuth((s) => s.user)!;
  const souAluno = user.role === 'aluno';
  const { atualizar } = useLocalizacao(false);
  const [a, setA] = useState<Agendamento | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelar, setCancelar] = useState(false);
  const [msg, setMsg] = useState<{ k: 'error' | 'success' | 'warning'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const carregar = useCallback(async () => { try { setA(await api.getAgendamento(id)); } finally { setLoading(false); } }, [id]);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => api.subscribeAgendamento(id, setA), [id]);

  if (loading) return <Screen><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></Screen>;
  if (!a) return <Screen><Empty icon="alert-circle" title="Treino não encontrado" /></Screen>;

  const outroNome = souAluno ? a.personal_nome : a.aluno_nome;
  const cancelado = a.status.startsWith('cancelado');
  const chatLiberado = ['confirmado', 'em_andamento', 'concluido'].includes(a.status); // RN10
  const meuCheckin = souAluno ? a.checkin_aluno_em : a.checkin_personal_em;
  const podeCheckin = (a.status === 'confirmado') && !meuCheckin;
  const podeCancelar = ['pendente_pagamento', 'confirmado'].includes(a.status);
  const ausente = souAluno && a.status === 'confirmado' && personalAusente(new Date(a.inicio), a.checkin_personal_em ? new Date(a.checkin_personal_em) : null);

  const fazerCheckin = async (forcar = false) => {
    setMsg(null); setBusy(true);
    try {
      const pos = forcar ? { latitude: a.ponto_latitude, longitude: a.ponto_longitude } : await atualizar();
      if (!pos) throw new Error('Precisamos da sua localização para o check-in. Ative a permissão nas configurações do aparelho.');
      setA(await api.checkin(a, pos, forcar));
      setMsg({ k: 'success', t: 'Check-in feito! Aguardando a outra parte chegar.' });
    } catch (e: any) { setMsg({ k: 'error', t: e.message }); } finally { setBusy(false); }
  };

  const compartilhar = async () => {
    try {
      const { url, expiraEm } = await api.criarCompartilhamento(a);
      await Share.share({ message: `Estou treinando com ${a.personal_nome} no Personal Prime. Acompanhe minha sessão ao vivo (válido até ${hhmm(expiraEm)}): ${url}` });
    } catch (e: any) { setMsg({ k: 'error', t: e.message }); }
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: 14 }} accessibilityLabel="Voltar"><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>

      {!cancelado && (
        <View style={{ marginBottom: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
          <TreinoStepper a={a} />
          <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 14, marginTop: 14 }}>{textoDaEtapa(a, souAluno)}</Text>
        </View>
      )}

      <Card style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Avatar uri={souAluno ? a.personal_avatar : undefined} nome={outroNome} size={60} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>{souAluno ? 'Seu personal' : 'Seu aluno'}</Text>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: 19 }}>{outroNome}</Text>
            <View style={{ marginTop: 6 }}><StatusBadge status={a.status} /></View>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
        <Row icon="calendar" label="Quando" value={dataHora(a.inicio)} />
        <Row icon="clock" label="Duração" value={`${hhmm(a.inicio)} – ${hhmm(a.fim)}`} />
        <Row icon="map-pin" label="Local" value={a.local_nome} />
        <Row icon="users" label="Participantes" value={String(a.participantes)} />
        <Row icon="dollar-sign" label={souAluno ? 'Valor' : 'Você recebe (85%)'} value={brl(souAluno ? a.valor : previewRepasse(a.valor).personal)} color={colors.primary} />
        {souAluno && a.participantes > 1 && <Row icon="divide" label="Por participante" value={brl(dividirValor(a.valor, a.participantes))} />}
        {a.reembolso ? <Row icon="rotate-ccw" label="Reembolso" value={brl(a.reembolso)} color={colors.warning} /> : null}
      </Card>

      {msg && <InlineAlert kind={msg.k}>{msg.t}</InlineAlert>}
      {a.status === 'pendente_pagamento' && souAluno && <Button title="Pagar com Pix" icon="qr" color={accents.branco} onPress={() => router.push(`/(aluno)/pagamento/${a.id}`)} style={{ marginBottom: 10 }} />}
      {a.status === 'pendente_pagamento' && !souAluno && <InlineAlert kind="warning">Aguardando o pagamento do aluno.</InlineAlert>}

      {podeCheckin && (<>
        <Button title={`Fazer check-in (GPS · até ${CHECKIN_RAIO_M} m)`} icon="navigation" onPress={() => fazerCheckin(false)} loading={busy} style={{ marginBottom: 8 }} />
        {!hasBackend && <Button title="Confirmar presença" variant="ghost" icon="zap" small onPress={() => fazerCheckin(true)} />}
      </>)}
      {a.status === 'confirmado' && meuCheckin && <InlineAlert kind="info">Check-in feito às {hhmm(meuCheckin)}. Aguardando a outra parte.</InlineAlert>}

      {a.status === 'em_andamento' && (
        <Button title="Abrir central de segurança" icon="shield" onPress={() => router.push(`/treino/${a.id}`)} style={{ marginBottom: 10 }} />
      )}
      {a.status === 'em_andamento' && <Button title="Finalizar treino" variant="secondary" icon="flag" onPress={async () => { if (!(await confirmar({ titulo: 'Finalizar o treino?', texto: 'Confirme só depois que a sessão terminou.', icone: 'flag', confirmar: 'Finalizar', cancelar: 'Ainda não' }))) return; await api.finalizar(a); await carregar(); if (souAluno) router.push(`/(aluno)/avaliar/${a.id}`); }} style={{ marginBottom: 10 }} />}

      {a.status === 'concluido' && souAluno && !a.avaliado && <Button title="Avaliar treino" icon="star" color={accents.branco} onPress={() => router.push(`/(aluno)/avaliar/${a.id}`)} style={{ marginBottom: 10 }} />}
      {a.status === 'concluido' && souAluno && a.avaliado && <InlineAlert kind="success">Obrigado pela sua avaliação!</InlineAlert>}

      {ausente && (
        <View style={{ marginBottom: 10 }}>
          <InlineAlert kind="warning">O personal passou dos 15 minutos de tolerância sem fazer check-in. Você pode registrar a ausência e receber reembolso total.</InlineAlert>
          <Button title="Registrar ausência do personal" variant="danger" onPress={async () => { try { await api.registrarAusencia(a); await carregar(); } catch (e: any) { setMsg({ k: 'error', t: e.message }); } }} />
        </View>
      )}

      <SectionTitle>Ações</SectionTitle>
      <View style={{ gap: 10 }}>
        <Button title={chatLiberado ? 'Abrir chat' : 'Chat liberado após o pagamento'} icon={chatLiberado ? 'message-circle' : 'lock'} variant="secondary" disabled={!chatLiberado} onPress={() => router.push(`/chat/${a.id}`)} />
        {souAluno && !cancelado && a.status !== 'concluido' && <Button title="Compartilhar sessão (4h)" icon="share-2" variant="secondary" onPress={compartilhar} />}
        {podeCancelar && <Button title="Cancelar treino" variant="danger" icon="x-circle" onPress={() => setCancelar(true)} />}
      </View>

      <SectionTitle>Ponto combinado</SectionTitle>
      <MiniMap latitude={a.ponto_latitude} longitude={a.ponto_longitude} />

      <CancelSheet visible={cancelar} onClose={() => setCancelar(false)} a={a} role={user.role} onConfirm={async () => {
        try { const r = await api.cancelar(a); setCancelar(false); await carregar(); setMsg({ k: 'success', t: r.reembolso > 0 ? `Treino cancelado. Reembolso de ${brl(r.reembolso)} a caminho.` : 'Treino cancelado.' }); }
        catch (e: any) { setCancelar(false); setMsg({ k: 'error', t: e.message }); }
      }} />
    </Screen>
  );
}
