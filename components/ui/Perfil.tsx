import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Common';
import { CartaoDestaque } from '@/components/ui/Glass';
import { Icon } from '@/components/ui/Icon';
import { Pulso } from '@/components/ui/Motion';
import { Pilar } from '@/components/brand/Tile';
import { colors, fonts, kicker } from '@/theme/colors';

/**
 * Cabeçalho das telas de perfil, igual para aluno e personal: foto (toque para trocar), papel,
 * nome e e-mail num bloco grafite de destaque. Selos de status entram como filhos.
 */
export function CabecalhoPerfil({ nome, email, avatar, papel, onTrocarFoto, children }: {
  nome: string; email?: string | null; avatar?: string | null; papel: string; onTrocarFoto: () => void; children?: React.ReactNode;
}) {
  return (
    <CartaoDestaque style={st.cartao}>
      <View style={st.linha}>
        <Pressable onPress={onTrocarFoto} hitSlop={4} accessibilityRole="button" accessibilityLabel={avatar ? 'Trocar foto de perfil' : 'Colocar foto de perfil'}>
          <Avatar uri={avatar} nome={nome} size={72} />
          <Pulso raio={15} ligado={!avatar} alcance={8} style={st.cameraPos}>
            <View style={[st.camera, !avatar && { backgroundColor: colors.primary }]}><Icon name="camera" size={14} color={avatar ? colors.textPrimary : colors.onPrimary} strokeWidth={avatar ? 2 : 2.4} /></View>
          </Pulso>
        </Pressable>
        <View style={{ flex: 1, marginLeft: 16 }}>
          <Text style={st.papel}>{papel}</Text>
          <Text style={st.nome} numberOfLines={1}>{nome}</Text>
          {!!email && <Text style={st.email} numberOfLines={1}>{email}</Text>}
        </View>
      </View>
      {children}
    </CartaoDestaque>
  );
}

/** Selos de segurança da conta, iguais no perfil do aluno e do personal. */
export function SelosConta({ verificado, emergencia }: { verificado: boolean; emergencia: boolean }) {
  return (
    <View style={st.selos}>
      {verificado ? <Pilar icon="check-circle" cor="verde" label="Telefone verificado" /> : <Pilar icon="alert-triangle" cor="branco" label="Telefone não verificado" />}
      {emergencia ? <Pilar icon="heart" cor="branco" label="Contato de emergência" /> : <Pilar icon="heart" cor="perigo" label="Sem contato de emergência" />}
    </View>
  );
}

const st = StyleSheet.create({
  selos: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
  cartao: { marginTop: 4, marginBottom: 14, padding: 20 },
  linha: { flexDirection: 'row', alignItems: 'center' },
  cameraPos: { position: 'absolute', right: -7, bottom: -7 },
  camera: {
    width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surfaceRaised, borderWidth: 2, borderColor: '#121715',
  },
  papel: { ...kicker, color: colors.textSecondary },
  nome: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.6, marginTop: 3 },
  email: { color: colors.textSecondary, fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2 },
});
