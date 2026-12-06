import React from 'react';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { colors, fonts } from '@/theme/colors';
import { Float, Pop } from '@/components/ui/Motion';

export function Logo({ size = 72, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Float amp={size > 60 ? 5 : 0}>
        <Pop>
          <Image
            source={require('../../assets/logo.png')}
            style={{ width: size, height: size, borderRadius: size * 0.22 }}
            contentFit="cover"
            accessibilityLabel="Logo Personal Prime"
          />
        </Pop>
      </Float>
      {withName && (
        <Text style={{ color: colors.textPrimary, fontFamily: fonts.bold, fontSize: size * 0.34, marginTop: 14, letterSpacing: 0.5 }}>
          Personal <Text style={{ color: colors.primary }}>Prime</Text>
        </Text>
      )}
    </View>
  );
}
