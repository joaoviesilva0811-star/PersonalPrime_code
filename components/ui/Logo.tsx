import React from 'react';
import { Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, shadow } from '@/theme/colors';
import { Float, Pop } from '@/components/ui/Motion';

export function Logo({ size = 72, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Float amp={size > 60 ? 5 : 0}><Pop>
      <LinearGradient colors={[colors.primary, colors.primaryDark]} style={[{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center' }, shadow]}>
        <Ionicons name="barbell" size={size * 0.56} color="#06130B" />
      </LinearGradient>
      </Pop></Float>
      {withName && (
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: size * 0.34, marginTop: 14, letterSpacing: 0.5 }}>
          Personal <Text style={{ color: colors.primary }}>Prime</Text>
        </Text>
      )}
    </View>
  );
}
