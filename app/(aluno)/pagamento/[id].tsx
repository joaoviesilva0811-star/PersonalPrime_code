import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import QRCode from 'react-native-qrcode-svg';
import { Screen } from '@/components/ui/Screen';
import { Confetti } from '@/components/ui/Confetti';
import { Pop, PulseDot, Reveal } from '@/components/ui/Motion';
import { Card, InlineAlert, Title } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { colors, fonts, radius } from '@/theme/colors';
import { api } from '@/lib/api';
import { hasBackend } from '@/lib/backend';
import { brl, dataHora, mmss } from '@/lib/format';
import { useCountdown } from '@/hooks/useCountdown';
import type { Agendamento, Cobranca } from '@/types';

export default function Pagamento() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ag, setAg] = useState<Agendamento | null>(null);
  const [cob, setCob] = useState<Cobranca | null>(null);
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const iniciou = useRef(false);
  const seg = useCountdown(ag?.expira_em);

  const carregar = useCallback(async () => {
    try {
      const a = await api.getAgendamento(id);
      if (!a) return setErro('Agendamento não encontrado.');
      setAg(a);
      if (a.status !== 'pendente_pagamento') return;
      if (!iniciou.current) { iniciou.current = true; setCob(await api.criarCobranca(a)); }
    } catch (e: any) { setErro(e.message); }
  }, [id]);
  useEffect(() => { carregar(); }, [carregar]);

  // polling a cada 3 s (RN: detectar pagamento confirmado)
  useEffect(() => {
    if (pago) return;
    const t = setInterval(async () => {
      const a = await api.getAgendamento(id).catch(() => null);
      if (!a) return;
      setAg(a);
      if (a.status === 'confirmado') { setPago(true); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setTimeout(() => router.replace(`/(aluno)/agendamento/${id}`), 1400); }
    }, 3000);
    return () => clearInterval(t);
  }, [id, pago]);

  const expirou = !!ag && ag.status === 'pendente_pagamento' && seg === 0 && !!ag.expira_em;
  const cancelado = ag?.status.startsWith('cancelado');

  if (!ag) return <Screen>{erro ? <InlineAlert>{erro}</InlineAlert> : <ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} />}</Screen>;

  if (pago || ag.status === 'confirmado') {
    return (
      <Screen>
        <Confetti />
        <View style={{ alignItems: 'center', marginTop: 70 }}>
          <Pop><View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(62,207,110,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 2, borderColor: colors.primary }}><Text style={{ fontSize: 46 }}>✅</Text></View></Pop>
          <Title sub="Seu treino está confirmado e o chat foi liberado.">Pagamento confirmado!</Title>
          <Button title="Ver meu treino" onPress={() => router.replace(`/(aluno)/agendamento/${id}`)} style={{ alignSelf: 'stretch' }} />
        </View>
      </Screen>
    );
  }

  if (expirou || cancelado) {
    return (
      <Screen>
        <Title sub="O tempo para pagar acabou e o horário voltou ao catálogo.">Reserva expirada</Title>
        <Button title="Escolher outro horário" onPress={() => router.replace(`/(aluno)/personal/${ag.personal_id}`)} />
      </Screen>
    );
  }

  const urgente = seg < 120;
  return (
    <Screen>
      <Title sub={`${ag.personal_nome} · ${dataHora(ag.inicio)}`}>Pague com Pix</Title>
      {!!erro && <InlineAlert>{erro}</InlineAlert>}
      <Card style={{ alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12 }}>Valor total</Text>
        <Text style={{ color: colors.primary, fontFamily: fonts.bold, fontSize: 34, marginVertical: 4 }}>{brl(ag.valor)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: urgente ? 'rgba(255,68,68,0.12)' : 'rgba(255,179,71,0.12)', paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill }}>
          <Text style={{ color: urgente ? colors.error : colors.warning, fontFamily: fonts.bold }}>⏱ Expira em {mmss(seg)}</Text>
        </View>
      </Card>

      <Card style={{ alignItems: 'center' }}>
        {cob ? (
          <>
            <View style={{ backgroundColor: '#fff', padding: 14, borderRadius: radius.md }}><QRCode value={cob.codigoPix} size={190} /></View>
            <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, textAlign: 'center', marginTop: 14 }}>Abra o app do seu banco → Pix → Ler QR Code{'\n'}ou use o Pix copia e cola:</Text>
            <Text numberOfLines={2} style={{ color: colors.textMuted, fontFamily: fonts.regular, fontSize: 11, marginVertical: 10, textAlign: 'center' }}>{cob.codigoPix}</Text>
            <Button title={copiado ? 'Código copiado ✓' : 'Copiar código Pix'} icon="copy" variant="secondary" style={{ alignSelf: 'stretch' }}
              onPress={async () => { await Clipboard.setStringAsync(cob.codigoPix); setCopiado(true); setTimeout(() => setCopiado(false), 2500); }} />
          </>
        ) : <ActivityIndicator color={colors.primary} style={{ margin: 40 }} />}
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16 }}>
        <PulseDot size={8} />
        <Text style={{ color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12, marginLeft: 10 }}>Aguardando confirmação do pagamento…</Text>
      </View>

      {!hasBackend && (
        <View style={{ marginTop: 20 }}>
          <InlineAlert kind="info">Modo demo: nenhum Pix real é cobrado. Toque abaixo para simular o pagamento.</InlineAlert>
          <Button title="Simular pagamento (demo)" icon="zap" onPress={() => api.simularPagamento(ag.id)} />
        </View>
      )}
    </Screen>
  );
}
