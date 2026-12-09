import React from 'react';
import { View, StyleSheet } from 'react-native';
import MapView, { Circle, Marker } from '@/lib/maps';
import { colors, glass, radius } from '@/theme/colors';
import { darkMapStyle } from './darkMapStyle';

/** Mapa estático: indica a região de atuação (círculo) — não revela o endereço exato. */
export function MiniMap({ latitude, longitude, height = 150 }: { latitude: number; longitude: number; height?: number }) {
  return (
    <View style={[styles.box, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        customMapStyle={darkMapStyle}
        initialRegion={{ latitude, longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 }}
        scrollEnabled={false} zoomEnabled={false} rotateEnabled={false} pitchEnabled={false}
        toolbarEnabled={false} liteMode
      >
        <Circle center={{ latitude, longitude }} radius={700} strokeColor={colors.primary} fillColor="rgba(69,201,135,0.14)" />
        <Marker coordinate={{ latitude, longitude }} pinColor={colors.primary} />
      </MapView>
    </View>
  );
}
const styles = StyleSheet.create({ box: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: glass.border, borderTopColor: glass.highlight, backgroundColor: colors.surfaceSolid } });
