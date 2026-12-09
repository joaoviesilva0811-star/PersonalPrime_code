import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from '@/lib/maps';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Card, Empty, InlineAlert, Sheet } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { SosButton } from '@/components/seguranca/SosButton';
import { ReportSheet } from '@/components/seguranca/ReportSheet';
import { darkMapStyle } from '@/components/mapa/darkMapStyle';
import { alpha, colors, fonts, glass, radius } from '@/theme/colors';
import { api, publicarPosicao } from '@/lib/api';
import { useAuth } from '@/store/authStore';
import { hhmm } from '@/lib/format';
import type { Agendamento, LatLng } from '@/types';

export default function Treino() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuth((s) => s.user)!;
  const [a, setA] = useState<Agendamento | null>(null);
  const [eu, setEu] = useState<LatLng | null>(null);
  const [outro, setOutro] = useState<LatLng | null>(null);
  const [verde, setVerde] = useState(false);
  const [aviso, setAviso] = useState<{ k: 'error' | 'success' | 'warning' | 'info'; t: string } | null>(null);
  const [report, setReport] = useState(false);
  const [sosSheet, setSosSheet] = useState(false);
  const mapRef = useRef<MapView>(null);

  useEffect(() => { api.getAgendamento(id).then(setA); }, [id]);

  // posição ao vivo: minha (sempre) + do outro participante (a cada 5 s)
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancel = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted' || cancel) return setAviso({ k: 'warning', t: 'Sem permissão de localização: o mapa mostra só o ponto combinado.' });
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 5 }, (l) => {
        const p = { latitude: l.coords.latitude, longitude: l.coords.longitude };
        setEu(p);
      });
    })();
    return () => { cancel = true; sub?.remove(); };
  }, []);

  useEffect(() => {
    if (!a) return;
    const tick = async () => setOutro(await api.posicaoPersonal(a));
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [a?.id]);

  // Sinal Verde: publica posição a cada mudança enquanto ativo
  useEffect(() => { if (verde && a && eu) publicarPosicao(a.id, eu).catch(() => {}); }, [verde, eu, a]);

  const posAtual = useCallback(async (): Promise<LatLng | null> => {
    if (eu) return eu;
    try { const l = await Location.getCurrentPositionAsync({}); return { latitude: l.coords.latitude, longitude: l.coords.longitude }; } catch { return null; }
  }, [eu]);

  const linkMapa = (p: LatLng) => `https://maps.google.com/?q=${p.latitude},${p.longitude}`;

  const aoAcionarSos = async () => {
    if (!a) return;
    const p = await posAtual();
    try { await api.sos(a, p); } catch { /* registra mesmo offline: segue para o SMS */ }
    setSosSheet(true);
    if (user.telefone_emergencia && (await SMS.isAvailableAsync())) {
      const dest = user.telefone_emergencia.replace(/\D/g, '');
      const loc = p ? linkMapa(p) : 'localização indisponível';
      await SMS.sendSMSAsync([dest], `SOS Personal Prime: ${user.nome} acionou emergência durante um treino. Localização: ${loc}`);
    }
  };

  const alternarVerde = async () => {
    if (!a) return;
    if (verde) { setVerde(false); return setAviso({ k: 'info', t: 'Sinal Verde desativado.' }); }
    try {
      const { url, expiraEm } = await api.criarCompartilhamento(a);
      setVerde(true);
      setAviso({ k: 'success', t: `Sinal Verde ativo! Link válido até ${hhmm(expiraEm)}.` });
      if (user.telefone_emergencia && (await SMS.isAvailableAsync())) {
        await SMS.sendSMSAsync([user.telefone_emergencia.replace(/\D/g, '')], `${user.nome} está treinando e compartilhou a localização ao vivo: ${url}`);
      }
    } catch (e: any) { setAviso({ k: 'error', t: e.message }); }
  };

  if (!a) return <Screen><ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} /></Screen>;
  if (a.status !== 'em_andamento') return <Screen><Empty icon="shield-off" title="Treino não está em andamento" text="A central de segurança fica ativa quando o treino começa, com o código digitado no local." /><Button title="Voltar" onPress={() => router.back()} /></Screen>;

  const ponto = { latitude: a.ponto_latitude, longitude: a.ponto_longitude };
  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
        <Pressable onPress={() => router.back()} hitSlop={12}><Icon name="arrow-left" size={24} color={colors.textPrimary} /></Pressable>
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.7, marginLeft: 14, flex: 1 }}>Central de segurança</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: alpha(colors.primary, 0.1), borderWidth: 1, borderColor: alpha(colors.primary, 0.26), paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginRight: 6 }} /><Text style={{ color: colors.mint, fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.2 }}>AO VIVO</Text>
        </View>
      </View>

      {aviso && <InlineAlert kind={aviso.k}>{aviso.t}</InlineAlert>}

      <View style={{ height: 240, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, marginBottom: 20 }}>
        <MapView ref={mapRef} style={StyleSheet.absoluteFill} customMapStyle={darkMapStyle} initialRegion={{ ...ponto, latitudeDelta: 0.006, longitudeDelta: 0.006 }} showsUserLocation={false}>
          <Marker coordinate={ponto} title="Ponto combinado" pinColor="#ffffff" />
          {eu && <Marker coordinate={eu} title="Você" pinColor={colors.primary} />}
          {outro && <Marker coordinate={outro} title={user.role === 'aluno' ? a.personal_nome : a.aluno_nome} pinColor={colors.info} />}
        </MapView>
        <View style={{ position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', gap: 10, backgroundColor: 'rgba(10,17,14,0.9)', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, padding: 8, borderRadius: radius.md }}>
          <Text style={{ color: colors.mint, fontFamily: fonts.medium, fontSize: 11 }}>● Você</Text>
          <Text style={{ color: colors.info, fontFamily: fonts.medium, fontSize: 11 }}>● {user.role === 'aluno' ? 'Personal' : 'Aluno'}</Text>
        </View>
      </View>

      <View style={{ alignItems: 'center', marginBottom: 20 }}><SosButton onTrigger={aoAcionarSos} /></View>

      <View style={{ gap: 10 }}>
        <Card onPress={alternarVerde} style={{ flexDirection: 'row', alignItems: 'center', borderColor: verde ? alpha(colors.primary, 0.5) : glass.border, borderTopColor: verde ? alpha(colors.primary, 0.7) : glass.highlight }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: verde ? colors.primary : alpha(colors.primary, 0.1), borderWidth: 1, borderColor: verde ? 'rgba(255,255,255,0.2)' : alpha(colors.primary, 0.24), alignItems: 'center', justifyContent: 'center', marginRight: 14 }}><Icon name="radio" size={22} color={verde ? colors.onPrimary : colors.mint} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 }}>Sinal Verde {verde ? 'ativo' : ''}</Text>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginTop: 2 }}>{verde ? 'Seu contato acompanha sua posição ao vivo. Toque para desativar.' : 'Compartilha sua localização ao vivo com seu contato de emergência.'}</Text>
          </View>
        </Card>
        <Button title="Abrir chat da sessão" icon="message-circle" variant="secondary" onPress={() => router.push(`/chat/${a.id}`)} />
        <Button title="Fazer denúncia" icon="flag" variant="ghost" onPress={() => setReport(true)} />
      </View>

      <ReportSheet visible={report} onClose={() => setReport(false)} nome={user.role === 'aluno' ? a.personal_nome : a.aluno_nome} onSubmit={async (m, d, bloquear) => { await api.denunciar({ agendamentoId: a.id, motivo: m, descricao: d, bloquear }); setReport(false); setAviso({ k: 'success', t: bloquear ? 'Denúncia enviada e bloqueio feito. Nossa equipe vai analisar com prioridade.' : 'Denúncia enviada. Nossa equipe vai analisar com prioridade.' }); }} />

      <Sheet visible={sosSheet} onClose={() => setSosSheet(false)} title="SOS acionado">
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, marginBottom: 16 }}>
          {user.telefone_emergencia ? `Avisamos ${user.nome_emergencia || 'seu contato de emergência'} com sua localização.` : 'Você não tem contato de emergência cadastrado.'} Se estiver em perigo, ligue agora:
        </Text>
        <Button title="Ligar 190 — Polícia" icon="phone" variant="danger" onPress={() => Linking.openURL('tel:190')} style={{ marginBottom: 10 }} />
        <Button title="Ligar 192 — SAMU" icon="phone" variant="danger" onPress={() => Linking.openURL('tel:192')} style={{ marginBottom: 10 }} />
        <Button title="Estou bem — fechar" variant="ghost" onPress={() => setSosSheet(false)} />
      </Sheet>
    </Screen>
  );
}
