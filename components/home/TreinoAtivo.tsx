import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Avatar } from '@/components/ui/Common';
import { Icon, type IconName } from '@/components/ui/Icon';
import { PulseDot, Tap } from '@/components/ui/Motion';
import { Sheen } from '@/components/ui/Glass';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '@/lib/api';
import { diaRelativo, hhmm, quando } from '@/lib/format';
import { janelaCodigo, mesmoDia } from '@/lib/rules';
import { accents, alpha, colors, fonts, glass, gradients, radius, vidro } from '@/theme/colors';
import type { Agendamento } from '@/types';

interface Estado {
  kicker: string;
  sub: string;
  icon: IconName;
  vivo: boolean;
  ir: string;
  /** 0 a 1: tempo de treino que já passou, ou vagas da turma já pagas. */
  barra?: number;
}

function estado(a: Agendamento, agora: Date): Estado {
  const ver = `/(aluno)/agendamento/${a.id}`;
  if (a.status === 'em_andamento') {
    const ini = new Date(a.iniciado_em ?? a.inicio).getTime();
    const fim = new Date(a.fim).getTime();
    const barra = Math.min(1, Math.max(0.04, (agora.getTime() - ini) / Math.max(1, fim - ini)));
    return { kicker: 'AO VIVO', sub: `Termina às ${hhmm(a.fim)} · ${a.local_nome}`, icon: 'shield', vivo: true, ir: `/treino/${a.id}`, barra };
  }
  if (a.status === 'pendente_pagamento') {
    const prazo = a.expira_em ? ` · Pix vale até ${hhmm(a.expira_em)}` : '';
    return { kicker: 'FALTA PAGAR O PIX', sub: `${diaRelativo(a.inicio, agora)} às ${hhmm(a.inicio)}${prazo}`, icon: 'qr', vivo: false, ir: `/(aluno)/pagamento/${a.id}` };
  }
  if (a.status === 'confirmado' && janelaCodigo(new Date(a.inicio), new Date(a.fim), agora) === 'aberta') {
    return { kicker: quando(a.inicio, agora).toUpperCase(), sub: 'Código liberado no local', icon: 'lock', vivo: true, ir: ver };
  }
  if (a.status === 'aguardando_grupo') {
    const fecha = a.grupo_ate ? ` · fecha às ${hhmm(a.grupo_ate)}` : '';
    return {
      kicker: `HOJE ÀS ${hhmm(a.inicio)} · TURMA SE FORMANDO`,
      sub: `${a.vagas_pagas} de ${a.participantes} pagos${fecha}`,
      icon: 'users', vivo: false, ir: ver,
      barra: a.participantes ? a.vagas_pagas / a.participantes : undefined,
    };
  }
  return { kicker: `HOJE ÀS ${hhmm(a.inicio)}`, sub: a.local_nome, icon: 'map-pin', vivo: false, ir: ver };
}

/**
 * Aviso do treino de hoje no topo do Início, como o "pedido a caminho" dos apps de entrega:
 * treino em andamento, código já liberado no local, Pix a pagar ou treino marcado para hoje.
 */
export function TreinoAtivo() {
  const [a, setA] = useState<Agendamento | null>(null);
  const [, setTique] = useState(0);

  const carregar = useCallback(async () => {
    try {
      const l = await api.listMeusAgendamentos();
      const hoje = new Date();
      const codigo = (x: Agendamento) => x.status === 'confirmado' && janelaCodigo(new Date(x.inicio), new Date(x.fim)) === 'aberta';
      setA(
        l.find((x) => x.status === 'em_andamento')
        ?? l.find(codigo)
        ?? l.find((x) => x.status === 'pendente_pagamento' && x.papel === 'organizador')
        ?? l.find((x) => (x.status === 'confirmado' || x.status === 'aguardando_grupo') && mesmoDia(new Date(x.inicio), hoje))
        ?? null,
      );
    } catch { /* o Início continua sem o aviso */ }
  }, []);
  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));
  useEffect(() => api.subscribeMeusTreinos(() => { carregar(); }), [carregar]);
  // "em 24 min" e a barra do treino andam sozinhos
  useEffect(() => { const t = setInterval(() => setTique((n) => n + 1), 30_000); return () => clearInterval(t); }, []);

  if (!a) return null;
  const e = estado(a, new Date());
  const titulo = `Treino com ${a.personal_nome.split(' ')[0]}`;
  const cor = e.vivo ? accents.verde : accents.branco;

  return (
    <Tap onPress={() => router.push(e.ir as any)} scaleTo={0.98} style={[styles.card, e.vivo ? { borderColor: alpha(cor, 0.3), borderTopColor: alpha(cor, 0.5) } : null]}
      accessibilityRole="button" accessibilityLabel={`${titulo}. ${e.kicker.toLowerCase()}. ${e.sub}`}>
      <Sheen radius={radius.lg - 1} tint={e.vivo ? cor : undefined} />
      <View style={styles.linha}>
        <View>
          <Avatar uri={a.personal_avatar} nome={a.personal_nome} size={46} />
          {e.vivo && <View style={styles.vivo}><PulseDot color={accents.verde} size={9} /></View>}
        </View>
        <View style={styles.textos}>
          <Text style={[styles.kicker, { color: e.vivo ? colors.mint : colors.textSecondary }]} numberOfLines={1}>{e.kicker}</Text>
          <Text style={styles.titulo} numberOfLines={1}>{titulo}</Text>
          <Text style={styles.sub} numberOfLines={1}>{e.sub}</Text>
        </View>
        {e.vivo ? (
          <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.acao, styles.acaoViva]}>
            <Icon name={e.icon} size={17} color={colors.onPrimary} />
          </LinearGradient>
        ) : (
          <View style={[styles.acao, styles.acaoNeutra]}>
            <Icon name={e.icon} size={17} color={colors.textPrimary} />
          </View>
        )}
      </View>
      {e.barra != null && (
        <View style={styles.trilho}>
          <LinearGradient colors={e.vivo ? gradients.primary : [alpha(accents.branco, 0.9), alpha(colors.mint, 0.9)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.barra, { width: `${Math.round(e.barra * 100)}%` }]} />
        </View>
      )}
    </Tap>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: radius.lg, ...vidro, marginBottom: 18 },
  linha: { flexDirection: 'row', alignItems: 'center' },
  textos: { flex: 1, marginLeft: 13, marginRight: 10 },
  vivo: { position: 'absolute', right: -2, bottom: -2, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.surfaceSolid, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: fonts.semi, fontSize: 10.5, letterSpacing: 1.4 },
  titulo: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 16, marginTop: 3, letterSpacing: -0.2 },
  sub: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2 },
  acao: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  acaoViva: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderTopColor: 'rgba(255,255,255,0.5)' },
  acaoNeutra: { backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  trilho: { height: 3, borderRadius: 2, backgroundColor: alpha(accents.branco, 0.08), marginTop: 12, overflow: 'hidden' },
  barra: { height: 3, borderRadius: 2 },
});
