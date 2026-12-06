/** Mapa "esquemático" para a versão web (pré-visualização): fundo escuro, grade e marcadores projetados. */
import React, { createContext, forwardRef, useContext, useImperativeHandle, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';

interface Region { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }
const Ctx = createContext<{ project: (lat: number, lng: number) => { x: number; y: number }; mPerPx: number }>({ project: () => ({ x: 0, y: 0 }), mPerPx: 1 });

export const MapView = forwardRef<any, { style?: StyleProp<ViewStyle>; initialRegion?: Region; children?: React.ReactNode; onPress?: () => void; [k: string]: any }>(
  function MapView({ style, initialRegion, children, onPress }, ref) {
    const [size, setSize] = useState({ w: 300, h: 200 });
    const [region, setRegion] = useState<Region>(initialRegion ?? { latitude: -23.56, longitude: -46.65, latitudeDelta: 0.05, longitudeDelta: 0.05 });
    useImperativeHandle(ref, () => ({ animateToRegion: (r: Region) => setRegion(r) }));
    const project = (lat: number, lng: number) => ({
      x: size.w / 2 + ((lng - region.longitude) / region.longitudeDelta) * size.w,
      y: size.h / 2 - ((lat - region.latitude) / region.latitudeDelta) * size.h,
    });
    const mPerPx = (region.latitudeDelta * 111_000) / size.h;
    return (
      <Ctx.Provider value={{ project, mPerPx }}>
        <Pressable onPress={onPress} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={[{ backgroundColor: '#0f1211', overflow: 'hidden' }, style]}>
          {Array.from({ length: 9 }, (_, i) => (
            <React.Fragment key={i}>
              <View style={{ position: 'absolute', left: 0, right: 0, top: `${(i + 1) * 10}%`, height: 1, backgroundColor: '#1c1f1d' }} />
              <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${(i + 1) * 10}%`, width: 1, backgroundColor: '#1c1f1d' }} />
            </React.Fragment>
          ))}
          <View style={{ position: 'absolute', left: '-10%', right: '-10%', top: '38%', height: 14, backgroundColor: '#161a18', transform: [{ rotate: '-18deg' }] }} />
          <View style={{ position: 'absolute', top: '-10%', bottom: '-10%', left: '58%', width: 12, backgroundColor: '#161a18', transform: [{ rotate: '12deg' }] }} />
          <View style={{ position: 'absolute', top: '58%', left: '8%', width: '34%', height: '26%', borderRadius: 24, backgroundColor: '#112218' }} />
          {children}
        </Pressable>
      </Ctx.Provider>
    );
  },
);

export function Marker({ coordinate, children, onPress, pinColor }: { coordinate: { latitude: number; longitude: number }; children?: React.ReactNode; onPress?: () => void; pinColor?: string; [k: string]: any }) {
  const { project } = useContext(Ctx);
  const { x, y } = project(coordinate.latitude, coordinate.longitude);
  return (
    <Pressable onPress={(e) => { e.stopPropagation?.(); onPress?.(); }} style={{ position: 'absolute', left: x, top: y, transform: [{ translateX: -14 }, { translateY: -14 }] }}>
      {children ?? <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: (pinColor as string) ?? colors.primary, borderWidth: 3, borderColor: '#000000' }} />}
    </Pressable>
  );
}

export function Circle({ center, radius = 500, fillColor, strokeColor }: { center: { latitude: number; longitude: number }; radius?: number; fillColor?: string; strokeColor?: string; [k: string]: any }) {
  const { project, mPerPx } = useContext(Ctx);
  const { x, y } = project(center.latitude, center.longitude);
  const r = Math.max(14, radius / mPerPx);
  return <View pointerEvents="none" style={{ position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: fillColor, borderWidth: 1.5, borderColor: strokeColor }} />;
}

export default MapView;
