import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle, RefreshControlProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/colors';

/** Fundo com brilho neon sutil — assinatura visual do app. */
export function GlowBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['rgba(62,207,110,0.13)', 'rgba(62,207,110,0)']} style={styles.glowTop} />
      <LinearGradient colors={['rgba(39,165,88,0)', 'rgba(39,165,88,0.07)']} style={styles.glowBottom} />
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
}

export function Screen({ children, scroll = true, padded = true, style, refreshControl, edges = ['top'], footer }: Props) {
  const body = scroll ? (
    <ScrollView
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
          {footer}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: 20, paddingTop: 12 },
  glowTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 280 },
  glowBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 220 },
});
