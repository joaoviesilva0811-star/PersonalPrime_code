import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { router, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing, FadeIn, FadeInDown, FadeInUp, FadeOut, ZoomIn, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue,
  withRepeat, withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Sheen } from '@/components/ui/Glass';
import { Objeto3D } from '@/components/brand/Objeto3D';
import { medir, medirAlvo, rolarAte, type Retangulo } from '@/lib/alvos';
import { marcarTutorial, passosDe, tutorialPendente, type PassoTutorial } from '@/lib/tutorial';
import { useAuth } from '@/store/authStore';
import { useJornada } from '@/store/jornadaStore';
import { useTour } from '@/store/tourStore';
import { alpha, colors, fonts, glass, radius, sombra, tempo, tipo } from '@/theme/colors';

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Borda do véu: maior que qualquer tela, para o furo poder ficar em qualquer lugar. */
const B = 2400;
const FOLGA = 8;

interface Furo { x: SharedValue<number>; y: SharedValue<number>; w: SharedValue<number>; h: SharedValue<number>; r: SharedValue<number>; vivo: SharedValue<number> }

/** Onda que sai da parte em destaque. */
function Onda({ f, t, fase }: { f: Furo; t: SharedValue<number>; fase: number }) {
  const st = useAnimatedStyle(() => {
    const p = (t.value + fase) % 1, c = p * 18;
    return { left: f.x.value - c, top: f.y.value - c, width: f.w.value + 2 * c, height: f.h.value + 2 * c, borderRadius: f.r.value + c, opacity: f.vivo.value * (1 - p) * 0.8 };
  });
  return <Animated.View pointerEvents="none" style={[styles.onda, st]} />;
}

/**
 * Tutorial de primeiro uso. Escurece a tela, abre um furo sobre a parte explicada e mostra um cartão
 * ao lado. Passos sem alvo explicam uma ideia no centro. Fica uma vez na raiz do app, por cima das
 * abas, e troca de aba sozinho para mostrar cada função no lugar certo.
 */
export function TutorialHost() {
  const user = useAuth((s) => s.user);
  const { ativo, passo, iniciar, ir, fechar } = useTour();
  const etapa = useJornada((s) => s.etapa);
  const segs = useSegments() as string[];
  const nasAbas = segs[1] === '(tabs)';
  const aba = segs[2] ?? '';
  const [dica, setDica] = useState(false);

  // conta nova: o tutorial abre sozinho assim que as abas aparecem
  const id = user?.contratoAceitoEm ? user.id : null;
  const papel = user?.role;
  useEffect(() => {
    if (!id || !papel || !nasAbas) return;
    let vivo = true;
    const t = setTimeout(async () => { if ((await tutorialPendente(id)) && vivo) iniciar(papel); }, 800);
    return () => { vivo = false; clearTimeout(t); };
  }, [id, papel, nasAbas, iniciar]);
  // saiu da conta no meio: não sobra tutorial de outra pessoa
  useEffect(() => { if (!id) fechar(); }, [id, fechar]);
  useEffect(() => { if (!dica) return; const t = setTimeout(() => setDica(false), 3600); return () => clearTimeout(t); }, [dica]);

  const encerrar = useCallback((destino?: string, avisa = false) => {
    if (id) marcarTutorial(id, 'visto');
    fechar();
    rolarAte('inicio'); rolarAte('painel');
    if (destino) router.navigate(destino as never);
    setDica(avisa);
  }, [id, fechar]);

  if (ativo && user) {
    return (
      <Passos
        key={ativo} papel={ativo} nome={user.nome.split(' ')[0]} n={passo} aba={aba} ir={ir}
        jaTreinou={etapa === 'feita' || etapa === 'marcada'} encerrar={encerrar}
      />
    );
  }
  return dica ? <Dica papel={papel === 'personal' ? 'Conta' : 'Perfil'} /> : null;
}

function Dica({ papel }: { papel: string }) {
  const insets = useSafeAreaInsets();
  return (
    <Animated.View pointerEvents="none" entering={FadeInUp.duration(260)} exiting={FadeOut.duration(220)} style={[styles.dica, { top: insets.top + 14 }]} accessibilityLiveRegion="polite">
      <Icon name="info" size={17} color={colors.mint} />
      <Text style={styles.dicaT}>Quer rever? O tutorial fica em {papel}.</Text>
    </Animated.View>
  );
}

function Passos({ papel, nome, n, aba, ir, jaTreinou, encerrar }: {
  papel: 'aluno' | 'personal'; nome: string; n: number; aba: string; ir: (n: number) => void; jaTreinou: boolean; encerrar: (destino?: string, avisa?: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const parado = useReducedMotion();
  const passos = passosDe(papel);
  const p: PassoTutorial = passos[n];
  const ultimo = n === passos.length - 1;
  const raiz = useRef<ViewInstance>(null);
  const [tela, setTela] = useState({ w: 0, h: 0 });
  const [pronto, setPronto] = useState<number | null>(null); // passo cujo cartão pode aparecer
  const [alvo, setAlvo] = useState<Retangulo | null>(null);
  const abaAtual = useRef(aba);
  abaAtual.current = aba;

  const furo: Furo = { x: useSharedValue(0), y: useSharedValue(0), w: useSharedValue(0), h: useSharedValue(0), r: useSharedValue(0), vivo: useSharedValue(0) };
  const t = useSharedValue(0);
  useEffect(() => {
    if (parado) return;
    t.value = withRepeat(withTiming(1, { duration: tempo.pulso * 0.8, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(t);
  }, [t, parado]);

  const abrirFuro = useCallback((r: Retangulo, raio: number, ja: boolean) => {
    const alvoF = { x: r.x - FOLGA, y: r.y - FOLGA, w: r.w + FOLGA * 2, h: r.h + FOLGA * 2 };
    // vindo de "sem furo", nasce do meio do alvo
    if (furo.vivo.value < 0.05 || furo.w.value < 2) { furo.x.value = r.x + r.w / 2; furo.y.value = r.y + r.h / 2; furo.w.value = 0; furo.h.value = 0; furo.r.value = 0; }
    const go = (v: number) => (ja || parado ? withTiming(v, { duration: 0 }) : withSpring(v, { damping: 22, stiffness: 190 }));
    furo.x.value = go(alvoF.x); furo.y.value = go(alvoF.y); furo.w.value = go(alvoF.w); furo.h.value = go(alvoF.h);
    furo.r.value = go(Math.min(raio + FOLGA / 2, alvoF.h / 2, alvoF.w / 2));
    furo.vivo.value = withTiming(1, { duration: 240 });
  }, [furo.h, furo.r, furo.vivo, furo.w, furo.x, furo.y, parado]);
  const fecharFuro = useCallback(() => {
    const d = { duration: parado ? 0 : 180 };
    furo.x.value = withTiming(furo.x.value + furo.w.value / 2, d); furo.y.value = withTiming(furo.y.value + furo.h.value / 2, d);
    furo.w.value = withTiming(0, d); furo.h.value = withTiming(0, d); furo.r.value = withTiming(0, d); furo.vivo.value = withTiming(0, d);
  }, [furo.h, furo.r, furo.vivo, furo.w, furo.x, furo.y, parado]);

  // a posição do alvo, relativa ao véu (que pode começar abaixo da barra de status)
  const achar = useCallback(async (idAlvo?: string): Promise<Retangulo | null> => {
    if (!idAlvo) return null;
    const [base, r] = await Promise.all([medir(raiz.current), medirAlvo(idAlvo)]);
    return r ? { ...r, x: r.x - (base?.x ?? 0), y: r.y - (base?.y ?? 0) } : null;
  }, []);

  useEffect(() => {
    let vivo = true;
    let relogio: ReturnType<typeof setInterval> | undefined;
    (async () => {
      const destino = p.rota?.split('/').pop();
      const troca = !!destino && destino !== abaAtual.current;
      if (!p.alvo || troca) fecharFuro();
      if (troca) { router.navigate(p.rota as never); await espera(320); }
      if (p.rolar && p.alvo) { rolarAte(p.rolar, p.alvo); await espera(parado ? 60 : 380); } else if (!troca) await espera(90);
      let r = await achar(p.alvo);
      for (let i = 0; !r && p.alvo && i < 5 && vivo; i++) { await espera(160); r = await achar(p.alvo); }
      if (!vivo) return;
      if (r) abrirFuro(r, p.raio ?? 20, false); else fecharFuro();
      setAlvo(r); setPronto(n);
      // o conteúdo da tela ainda pode estar chegando: o destaque acompanha
      if (p.alvo) relogio = setInterval(async () => {
        const x = await achar(p.alvo);
        if (!vivo || !x) return;
        setAlvo((a) => { if (a && Math.abs(a.x - x.x) + Math.abs(a.y - x.y) + Math.abs(a.w - x.w) + Math.abs(a.h - x.h) < 3) return a; abrirFuro(x, p.raio ?? 20, false); return x; });
      }, 450);
    })();
    return () => { vivo = false; clearInterval(relogio); };
  }, [n, p, abrirFuro, fecharFuro, achar, parado]);

  const avancar = () => { Haptics.selectionAsync().catch(() => {}); if (!ultimo) ir(n + 1); };
  const voltar = () => { if (n > 0) ir(n - 1); };
  const pular = () => encerrar(undefined, true);
  // o "voltar" do Android volta um passo; no primeiro, pula o tutorial
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => { if (n > 0) ir(n - 1); else encerrar(undefined, true); return true; });
    return () => s.remove();
  }, [n, ir, encerrar]);

  const veu = useAnimatedStyle(() => ({ left: furo.x.value - B, top: furo.y.value - B, width: furo.w.value + 2 * B, height: furo.h.value + 2 * B, borderRadius: B + furo.r.value }));
  const anel = useAnimatedStyle(() => ({ left: furo.x.value - 2, top: furo.y.value - 2, width: furo.w.value + 4, height: furo.h.value + 4, borderRadius: furo.r.value + 2, opacity: furo.vivo.value }));

  const final = papel === 'aluno'
    ? { cta: jaTreinou ? 'Marcar um treino' : 'Marcar minha primeira aula', ir: '/(aluno)/(tabs)/treinar', depois: 'Conhecer o app antes', inicio: '/(aluno)/(tabs)/busca' }
    : { cta: 'Completar meu perfil', ir: '/(personal)/(tabs)/minha-conta', depois: 'Ver meu painel', inicio: '/(personal)/(tabs)/dashboard' };

  const mostra = pronto === n && tela.h > 0;
  const titulo = p.titulo.replace('{nome}', nome);
  const progresso = (
    <View style={styles.progresso} accessibilityLabel={`Passo ${n + 1} de ${passos.length}`}>
      {passos.map((_, i) => <View key={i} style={[styles.traco, i < n && { backgroundColor: 'rgba(61,214,140,0.5)' }, i === n && { backgroundColor: colors.mint }]} />)}
    </View>
  );
  const embaixo = alvo ? alvo.y + alvo.h / 2 < tela.h * 0.5 : false;
  const largura = Math.min(tela.w - 32, 440);
  const esq = (tela.w - largura) / 2;
  const bico = alvo ? Math.min(largura - 34, Math.max(20, alvo.x + alvo.w / 2 - esq - 9)) : 0;

  return (
    <Animated.View
      ref={raiz as never} entering={FadeIn.duration(220)} exiting={FadeOut.duration(200)} style={styles.raiz}
      onLayout={(e) => setTela({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onStartShouldSetResponder={() => true} accessibilityViewIsModal
    >
      <Animated.View pointerEvents="none" style={[styles.veu, veu]} />
      {!parado && <><Onda f={furo} t={t} fase={0} /><Onda f={furo} t={t} fase={0.5} /></>}
      <Animated.View pointerEvents="none" style={[styles.anel, anel]} />
      {/* tocar na parte destacada também avança */}
      {mostra && alvo && <Pressable onPress={avancar} style={{ position: 'absolute', left: alvo.x, top: alvo.y, width: alvo.w, height: alvo.h }} accessible={false} />}

      {mostra && alvo ? (
        <Animated.View
          key={`a${n}`} entering={(embaixo ? FadeInUp : FadeInDown).duration(300)}
          style={[styles.cartao, Platform.OS !== 'android' && sombra.flutuante, { width: largura, left: esq }, embaixo ? { top: alvo.y + alvo.h + 28 } : { bottom: tela.h - alvo.y + 28 }]}
        >
          <View style={[styles.bico, { left: bico }, embaixo ? styles.bicoCima : styles.bicoBaixo]} />
          <Sheen radius={radius.sheet - 1} forca={0.9} />
          <View style={{ flexDirection: 'row' }}>
            <Animated.View entering={ZoomIn.delay(60).springify().damping(13).stiffness(170)} style={styles.objeto}><Objeto3D nome={p.objeto} size={96} luz={0.18} /></Animated.View>
            <View style={{ flex: 1 }}>
              <Text style={styles.conta}>{n + 1} de {passos.length}</Text>
              <Text style={styles.t} accessibilityRole="header">{titulo}</Text>
            </View>
          </View>
          <Text style={styles.s}>{p.texto}</Text>
          {progresso}
          <View style={styles.acoes}>
            <Voltar onPress={voltar} />
            <Button title="Próximo" icon="arrow-right" onPress={avancar} style={{ flex: 1 }} />
          </View>
        </Animated.View>
      ) : mostra ? (
        <View pointerEvents="box-none" style={styles.centro}>
          <Animated.View key={`c${n}`} entering={FadeInDown.duration(320)} style={[styles.cartaoCentro, Platform.OS !== 'android' && sombra.flutuante, { width: largura }]}>
            <Sheen radius={radius.sheet - 1} forca={0.9} />
            <Animated.View entering={ZoomIn.delay(80).springify().damping(12).stiffness(150)} style={styles.objetoCentro}><Objeto3D nome={p.objeto} size={n === 0 || ultimo ? 196 : 164} flutua luz={0.3} /></Animated.View>
            {n > 0 && !ultimo && <Text style={[styles.conta, { textAlign: 'center' }]}>{n + 1} de {passos.length}</Text>}
            <Text style={[styles.t, styles.tCentro]} accessibilityRole="header">{titulo}</Text>
            <Text style={[styles.s, { textAlign: 'center', marginTop: 8 }]}>{p.texto}</Text>
            {progresso}
            {ultimo ? (
              <View style={{ alignSelf: 'stretch', gap: 4 }}>
                <Button title={final.cta} icon="arrow-right" pulsar onPress={() => encerrar(final.ir)} />
                <Button title={final.depois} variant="ghost" onPress={() => encerrar(final.inicio)} />
              </View>
            ) : n === 0 ? (
              <View style={{ alignSelf: 'stretch', gap: 4 }}>
                <Button title="Começar" icon="arrow-right" onPress={avancar} />
                <Button title="Pular tutorial" variant="ghost" onPress={pular} />
              </View>
            ) : (
              <View style={styles.acoes}>
                <Voltar onPress={voltar} />
                <Button title="Próximo" icon="arrow-right" onPress={avancar} style={{ flex: 1 }} />
              </View>
            )}
          </Animated.View>
        </View>
      ) : null}

      {n > 0 && !ultimo && (
        <Pressable onPress={pular} hitSlop={10} style={({ pressed }) => [styles.pular, { top: insets.top + 12 }, pressed && { opacity: 0.7 }]} accessibilityRole="button" accessibilityLabel="Pular tutorial">
          <Text style={styles.pularT}>Pular tutorial</Text>
          <Icon name="x" size={15} color={colors.textPrimary} />
        </Pressable>
      )}
    </Animated.View>
  );
}

function Voltar({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.voltar, pressed && { backgroundColor: 'rgba(255,255,255,0.12)' }]} accessibilityRole="button" accessibilityLabel="Voltar um passo">
      <Icon name="arrow-left" size={20} color={colors.textPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  raiz: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: 50 },
  veu: { position: 'absolute', borderWidth: B, borderColor: 'rgba(3,6,5,0.84)' },
  anel: { position: 'absolute', borderWidth: 2, borderColor: colors.mint },
  onda: { position: 'absolute', borderWidth: 2, borderColor: colors.primary },
  cartao: { position: 'absolute', backgroundColor: '#1A2220', borderRadius: radius.sheet, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.24)', padding: 18, paddingTop: 16 },
  bico: { position: 'absolute', width: 18, height: 18, backgroundColor: '#1A2220', borderColor: 'rgba(255,255,255,0.2)', transform: [{ rotate: '45deg' }] },
  bicoCima: { top: -9, borderTopWidth: 1, borderLeftWidth: 1 },
  bicoBaixo: { bottom: -9, borderBottomWidth: 1, borderRightWidth: 1, borderColor: glass.border },
  objeto: { width: 88, height: 74, marginTop: -40, marginLeft: -6, marginRight: 10, alignItems: 'center' },
  conta: { color: colors.mint, fontFamily: fonts.semi, fontSize: 12.5, lineHeight: 17, fontVariant: ['tabular-nums'] },
  t: { color: colors.textPrimary, ...tipo.h2, fontSize: 20, lineHeight: 25, marginTop: 2 },
  s: { color: '#C4CFC9', fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21.5, marginTop: 12 },
  progresso: { flexDirection: 'row', gap: 4, marginTop: 16, marginBottom: 16, alignSelf: 'stretch' },
  traco: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)' },
  acoes: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch' },
  voltar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: glass.fillStrong, borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cartaoCentro: { marginTop: 70, alignItems: 'center', backgroundColor: '#1A2220', borderRadius: radius.sheet, borderWidth: 1, borderColor: glass.border, borderTopColor: 'rgba(255,255,255,0.24)', paddingHorizontal: 22, paddingBottom: 18 },
  objetoCentro: { marginTop: -78, marginBottom: 8 },
  tCentro: { ...tipo.h1, fontSize: 24, lineHeight: 30, textAlign: 'center' },
  pular: { position: 'absolute', right: 16, height: 38, flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 16, paddingRight: 13, borderRadius: 19, backgroundColor: '#232D2A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderTopColor: 'rgba(255,255,255,0.3)' },
  pularT: { color: colors.textPrimary, fontFamily: fonts.semi, fontSize: 13.5, lineHeight: 18 },
  dica: { position: 'absolute', alignSelf: 'center', zIndex: 60, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16, height: 46, borderRadius: 23, backgroundColor: '#1F2926', borderWidth: 1, borderColor: alpha(colors.primary, 0.34), borderTopColor: alpha(colors.mint, 0.5) },
  dicaT: { color: colors.textPrimary, fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 18 },
});
