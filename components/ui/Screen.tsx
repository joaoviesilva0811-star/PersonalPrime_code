import React, { useEffect, useRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle, RefreshControlProps, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Brilho } from '@/components/brand/LogoAnimada';
import { colors, glass } from '@/theme/colors';

/**
 * Fundo da marca: preto com um grafite levemente mais claro no alto e uma única luz esmeralda,
 * baixa, no canto. Só dá profundidade ao vidro; o verde fica para o que importa.
 */
export function GlowBackdrop() {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient colors={['#0C110F', colors.background]} locations={[0, 0.42]} style={StyleSheet.absoluteFill} />
      <View style={styles.brilho}><Brilho tamanho={620} forca={0.085} /></View>
      <View style={styles.brilho2}><Brilho tamanho={520} cor={colors.aqua} forca={0.025} /></View>
    </View>
  );
}

interface Props {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  edges?: ('top' | 'bottom')[];
  footer?: React.ReactNode;
  /** Para voltar ao topo, por exemplo ao trocar de etapa. */
  scrollRef?: React.Ref<ScrollViewInstance>;
}

export function Screen({ children, scroll = true, padded = true, style, refreshControl, edges = ['top'], footer, scrollRef }: Props) {
  // Na web o ScrollView só entrega a ref quando monta. Se ela chega depois
  // (a tela trocou o "carregando" pelo conteúdo), repassamos o nó aqui.
  const no = useRef<ScrollViewInstance | null>(null);
  useEffect(() => {
    if (!scrollRef) return;
    if (typeof scrollRef === 'function') { scrollRef(no.current); return () => { scrollRef(null); }; }
    (scrollRef as React.RefObject<ScrollViewInstance | null>).current = no.current;
  }, [scrollRef]);
  const body = scroll ? (
    <ScrollView
      ref={no}
      contentContainerStyle={[padded && styles.pad, { paddingBottom: footer ? 24 : 40 }, style]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, padded && styles.pad, style]}>{children}</View>
  );
  return (
    <View style={styles.root}>
      <GlowBackdrop />
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {body}
          {footer ? (
            <SafeAreaView edges={edges.includes('bottom') ? [] : ['bottom']} style={styles.rodape}>
              {/* o conteúdo some suavemente sob o rodapé, em vez de bater numa linha */}
              <LinearGradient pointerEvents="none" colors={['rgba(15,19,18,0)', 'rgba(15,19,18,0.92)']} style={styles.rodapeFade} />
              {footer}
            </SafeAreaView>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: 20, paddingTop: 12 },
  brilho: { position: 'absolute', top: -330, right: -260 },
  brilho2: { position: 'absolute', top: '46%', left: -330 },
  rodape: { backgroundColor: colors.surfaceSolid, borderTopWidth: 1, borderTopColor: glass.highlight },
  rodapeFade: { position: 'absolute', left: 0, right: 0, top: -25, height: 24 },
});
