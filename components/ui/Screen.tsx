import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, ViewStyle, RefreshControlProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '@/theme/colors';

/** Assinatura da marca: feixe de luz diagonal, o mesmo corte em 45° da logo. */
export function GlowBackdrop() {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <LinearGradient
        colors={['rgba(62,207,110,0)', 'rgba(62,207,110,0.10)', 'rgba(62,207,110,0)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
        style={styles.beam}
      />
      <LinearGradient
        colors={['rgba(62,207,110,0)', 'rgba(62,207,110,0.05)', 'rgba(62,207,110,0)']}
        start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}
        style={styles.beam2}
      />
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
          {footer ? <SafeAreaView edges={edges.includes('bottom') ? [] : ['bottom']} style={{ backgroundColor: '#0B0F0D' }}>{footer}</SafeAreaView> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: 20, paddingTop: 12 },
  beam: { position: 'absolute', top: -120, right: -160, width: 520, height: 120, transform: [{ rotate: '-45deg' }] },
  beam2: { position: 'absolute', top: 40, right: -260, width: 620, height: 46, transform: [{ rotate: '-45deg' }] },
});
