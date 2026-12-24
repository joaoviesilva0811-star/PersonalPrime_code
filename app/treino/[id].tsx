import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from '@/lib/maps';
import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { BotaoVoltar, Carregando, Chave, Empty, InlineAlert, Sheet, TopoTela } from '@/components/ui/Common';
import { Glass } from '@/components/ui/Glass';
import { Tap } from '@/components/ui/Motion';
import { Button } from '@/components/ui/Button';
import { SosButton } from '@/components/seguranca/SosButton';
import { ReportSheet } from '@/components/seguranca/ReportSheet';
import { darkMapStyle } from '@/components/mapa/darkMapStyle';
import { accents, colors, fonts, glass, kicker, radius, selecao, tipo } from '@/theme/colors';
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
  const [smsEnviado, setSmsEnviado] = useState(false);
  const contato = user.nome_emergencia?.trim().split(' ')[0] || 'o seu contato';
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

  // localização ao vivo: publica a posição a cada mudança enquanto estiver ligada
  useEffect(() => { if (verde && a && eu) publicarPosicao(a.id, eu).catch(() => {}); }, [verde, eu, a]);

  const posAtual = useCallback(async (): Promise<LatLng | null> => {
    if (eu) return eu;
    try { const l = await Location.getCurrentPositionAsync({}); return { latitude: l.coords.latitude, longitude: l.coords.longitude }; } catch { return null; }
  }, [eu]);

  const linkMapa = (p: LatLng) => `https://maps.google.com/?q=${p.latitude},${p.longitude}`;

  /** Abre o SMS pronto para o contato de emergência. Quem envia é a pessoa, no app de mensagens. */
  const avisarContato = async (p: LatLng | null) => {
    if (!user.telefone_emergencia || !(await SMS.isAvailableAsync())) return;
    const dest = user.telefone_emergencia.replace(/\D/g, '');
    const loc = p ? linkMapa(p) : 'localização indisponível';
    const r = await SMS.sendSMSAsync([dest], `SOS Personal Prime: ${user.nome} acionou emergência durante um treino. Localização: ${loc}`);
    if (r.result === 'sent') setSmsEnviado(true);
  };

  const aoAcionarSos = async () => {
    if (!a) return;
    const p = await posAtual();
    try { await api.sos(a, p); } catch { /* registra mesmo offline: segue para o SMS */ }
    setSmsEnviado(false);
    setSosSheet(true);
    await avisarContato(p);
  };

  const alternarVerde = async () => {
    if (!a) return;
    if (verde) { setVerde(false); return setAviso({ k: 'info', t: 'Você parou de compartilhar a localização.' }); }
    try {
      const { url, expiraEm } = await api.criarCompartilhamento(a);
      setVerde(true);
      setAviso({ k: 'success', t: `Localização ao vivo ligada. O link vale até ${hhmm(expiraEm)}.` });
      if (user.telefone_emergencia && (await SMS.isAvailableAsync())) {
        await SMS.sendSMSAsync([user.telefone_emergencia.replace(/\D/g, '')], `${user.nome} está treinando e compartilhou a localização ao vivo: ${url}`);
      }
    } catch (e: any) { setAviso({ k: 'error', t: e.message }); }
  };

  if (!a) return <Screen><TopoTela titulo="Central de segurança" /><Carregando texto="Abrindo a central do treino…" /></Screen>;
  if (a.status !== 'em_andamento') return <Screen><Empty objeto="escudo" title="O treino não está em andamento" text="A central de segurança fica ativa quando o treino começa, com o código digitado no local."><Button title="Voltar" variant="secondary" onPress={() => router.back()} /></Empty></Screen>;

  const ponto = { latitude: a.ponto_latitude, longitude: a.ponto_longitude };
  return (
    <Screen scroll>
      <View style={st.topo}>
        <BotaoVoltar onPress={() => router.back()} />
        <Text style={st.titulo} numberOfLines={1}>Central de segurança</Text>
        <View style={st.aoVivo}>
          <View style={st.aoVivoPonto} /><Text style={st.aoVivoT}>AO VIVO</Text>
        </View>
      </View>

      {aviso && <InlineAlert kind={aviso.k}>{aviso.t}</InlineAlert>}

      <View style={st.mapa}>
        <MapView ref={mapRef} style={StyleSheet.absoluteFill} customMapStyle={darkMapStyle} initialRegion={{ ...ponto, latitudeDelta: 0.006, longitudeDelta: 0.006 }} showsUserLocation={false}>
          <Marker coordinate={ponto} title="Ponto combinado" tracksViewChanges={false} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={st.marcaPonto}><View style={st.marcaPontoMiolo} /></View>
          </Marker>
          {eu && <Marker coordinate={eu} title="Você" tracksViewChanges={false} anchor={{ x: 0.5, y: 0.5 }}><View style={[st.marcaPessoa, { backgroundColor: colors.primary }]} /></Marker>}
          {outro && <Marker coordinate={outro} title={user.role === 'aluno' ? a.personal_nome : a.aluno_nome} tracksViewChanges={false} anchor={{ x: 0.5, y: 0.5 }}><View style={[st.marcaPessoa, { backgroundColor: accents.prata }]} /></Marker>}
        </MapView>
        <View style={st.legenda}>
          <Legenda cor={colors.primary} t="Você" />
          <Legenda cor={accents.prata} t={user.role === 'aluno' ? 'Personal' : 'Aluno'} />
          <Legenda cor="#F2F5F3" t="Ponto" anel />
        </View>
      </View>

      <View style={{ alignItems: 'center', marginBottom: 20 }}><SosButton onTrigger={aoAcionarSos} /></View>

      <View style={{ gap: 10 }}>
        <Tap onPress={alternarVerde} scaleTo={0.985} accessibilityRole="switch" accessibilityState={{ checked: verde }} accessibilityLabel="Compartilhar localização ao vivo">
          <Glass style={[st.verde, verde && st.verdeOn]}>
            <View style={[st.verdeIc, verde && st.verdeIcOn]}><Icon name="navigation" size={21} color={verde ? colors.onPrimary : colors.textPrimary} /></View>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={st.verdeT}>Localização ao vivo</Text>
              <Text style={st.verdeS}>{verde ? 'Quem recebeu o link acompanha onde você está. Toque para parar.' : 'Mande um link para o seu contato de emergência acompanhar o treino.'}</Text>
            </View>
            <Chave on={verde} />
          </Glass>
        </Tap>
        <Button title="Abrir chat da sessão" icon="message-circle" variant="secondary" onPress={() => router.push(`/chat/${a.id}`)} />
        <Button title="Fazer denúncia" icon="flag" variant="ghost" onPress={() => setReport(true)} />
      </View>

      <ReportSheet visible={report} onClose={() => setReport(false)} nome={user.role === 'aluno' ? a.personal_nome : a.aluno_nome} onSubmit={async (m, d, bloquear) => { await api.denunciar({ agendamentoId: a.id, motivo: m, descricao: d, bloquear }); setReport(false); setAviso({ k: 'success', t: bloquear ? 'Denúncia enviada e bloqueio feito. Nossa equipe vai analisar com prioridade.' : 'Denúncia enviada. Nossa equipe vai analisar com prioridade.' }); }} />

      <Sheet visible={sosSheet} onClose={() => setSosSheet(false)} title="SOS acionado">
        <Text style={[tipo.corpoP, { color: colors.textPrimary, lineHeight: 22, marginBottom: 14 }]}>Se estiver em perigo, ligue agora:</Text>
        <Button title="Ligar 190, Polícia" icon="phone" variant="destructive" onPress={() => Linking.openURL('tel:190')} style={{ marginBottom: 10 }} />
        <Button title="Ligar 192, SAMU" icon="phone" variant="destructive" onPress={() => Linking.openURL('tel:192')} style={{ marginBottom: 18 }} />
        {user.telefone_emergencia ? (<>
          <Text style={[tipo.corpoP, { color: colors.textSecondary, lineHeight: 21, marginBottom: 12 }]}>
            {smsEnviado
              ? `Mensagem com a sua localização enviada para ${contato}.`
              : `A mensagem para ${contato} já está escrita, com a sua localização. Ela só sai quando você toca em enviar no app de mensagens.`}
          </Text>
          <Button title={smsEnviado ? 'Enviar de novo' : `Avisar ${contato} por SMS`} icon="send" variant="secondary" onPress={async () => avisarContato(await posAtual())} />
        </>) : (
          <Text style={[tipo.corpoP, { color: colors.textSecondary, lineHeight: 21 }]}>Você não tem contato de emergência cadastrado. Depois do treino, cadastre um no seu perfil.</Text>
        )}
        <Button title="Estou bem, fechar" variant="ghost" onPress={() => setSosSheet(false)} style={{ marginTop: 6 }} />
      </Sheet>
    </Screen>
  );
}

function Legenda({ cor, t, anel }: { cor: string; t: string; anel?: boolean }) {
  return (
    <View style={st.legItem}>
      <View style={[st.legPonto, { backgroundColor: cor }, anel && { borderWidth: 2, borderColor: '#0B0F0D' }]} />
      <Text style={st.legT}>{t}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, minHeight: 42 },
  titulo: { flex: 1, color: colors.textPrimary, ...tipo.h3, marginHorizontal: 12 },
  aoVivo: { flexDirection: 'row', alignItems: 'center', backgroundColor: selecao.fundo, borderWidth: 1, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo, paddingHorizontal: 10, height: 28, borderRadius: radius.pill },
  aoVivoPonto: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary, marginRight: 6 },
  aoVivoT: { ...kicker, color: selecao.texto, letterSpacing: 1.2 },
  mapa: { height: 240, borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, marginBottom: 20, backgroundColor: '#0B0F0D' },
  marcaPonto: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#F2F5F3', borderWidth: 3, borderColor: '#0B0F0D', alignItems: 'center', justifyContent: 'center' },
  marcaPontoMiolo: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#0B0F0D' },
  marcaPessoa: { width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#F2F5F3' },
  legenda: { position: 'absolute', bottom: 10, left: 10, flexDirection: 'row', gap: 12, backgroundColor: 'rgba(15,19,18,0.92)', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.sm },
  legItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legPonto: { width: 9, height: 9, borderRadius: 5 },
  legT: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 12 },
  verde: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: radius.lg },
  verdeOn: { backgroundColor: selecao.fundo, borderColor: selecao.borda, borderTopColor: selecao.bordaTopo },
  verdeIc: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginRight: 14, backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  verdeIcOn: { backgroundColor: colors.primary, borderColor: 'rgba(255,255,255,0.2)', borderTopColor: 'rgba(255,255,255,0.36)' },
  verdeT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 15 },
  verdeS: { color: colors.textSecondary, ...tipo.legenda, marginTop: 2 },
});
