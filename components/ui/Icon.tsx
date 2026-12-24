// Conjunto de ícones próprio do Personal Prime (grade 24, traço 2 arredondado).
// Prefixo "F:" = forma preenchida. Desenhados para o app; sem dependência de pacotes de ícones.
import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme/colors';

const c = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const dot = (x: number, y: number, r = 1.2) => 'F:' + c(x, y, r);
const PHONE = 'M7 3.5h3l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7l1.3-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5C10.8 18.5 5.5 13.2 5.5 5.1A1.5 1.5 0 0 1 7 3.5z';
const SHIELD = 'M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6L12 3z';
const STAR = 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z';

const ICONS = {
  'arrow-left': ['M19 12H5M11 6l-6 6 6 6'],
  'arrow-right': ['M5 12h14M13 6l6 6-6 6'],
  'chevron-right': ['M9 5l7 7-7 7'],
  'chevron-left': ['M15 5l-7 7 7 7'],
  'chevron-down': ['M5 9l7 7 7-7'],
  'chevron-up': ['M5 15l7-7 7 7'],
  user: [c(12, 8, 3.6), 'M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5'],
  'user-x': [c(10, 8, 3.4), 'M3.5 20c0-3.6 2.8-6 6.5-6 1.2 0 2.3.2 3.2.7', 'M16.5 15.5l5 5M21.5 15.5l-5 5'],
  users: [c(9, 8.5, 3.2), 'M3 19.5c0-3.3 2.6-5.5 6-5.5s6 2.2 6 5.5', c(17, 9, 2.6), 'M17.5 14.2c2.4.2 4 2 4 4.8'],
  'map-pin': ['M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11z', c(12, 10, 2.4)],
  lock: ['M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', 'M8 11V8a4 4 0 0 1 8 0v3', dot(12, 15.5)],
  calendar: ['M5 5.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z', 'M4 10h16', 'M8 3.5v4M16 3.5v4'],
  radio: [dot(12, 12, 2), 'M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2'],
  phone: [PHONE],
  'phone-call': [PHONE, 'M15 4.5a5 5 0 0 1 4.5 4.5M15 8a2 2 0 0 1 1.5 1.5'],
  mail: ['M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z', 'M3.5 7.5l8.5 6 8.5-6'],
  heart: ['M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z'],
  'dollar-sign': ['M12 3v18', 'M16.5 7.5c-.6-1.4-2.2-2-4.5-2-2.6 0-4 1.1-4 2.8 0 4 9 1.8 9 6 0 1.8-1.7 3-4.5 3-2.4 0-4.2-.8-4.8-2.5'],
  search: [c(10.5, 10.5, 6.5), 'M15.5 15.5l5 5'],
  clock: [c(12, 12, 9), 'M12 7v5.2l3.3 2'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  'check-circle': [c(12, 12, 9), 'M8 12.4l3 3 5-6'],
  x: ['M6 6l12 12M18 6L6 18'],
  'x-circle': [c(12, 12, 9), 'M9 9l6 6M15 9l-6 6'],
  'alert-circle': [c(12, 12, 9), 'M12 7.5v5.5', dot(12, 16.3, 1)],
  'alert-triangle': ['M12 3.8L2.8 19.5a1 1 0 0 0 .9 1.5h16.6a1 1 0 0 0 .9-1.5L12 3.8z', 'M12 10v4.5', dot(12, 17.6, 1)],
  award: [c(12, 9, 5.5), 'M8.7 13.6L7.5 21l4.5-2.6 4.5 2.6-1.2-7.4'],
  zap: ['M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6l1-8z'],
  'trash-2': ['M4 7h16', 'M9 7V4.5h6V7', 'M6.5 7l.8 12.3a1 1 0 0 0 1 .9h7.4a1 1 0 0 0 1-.9L17.5 7', 'M10 11v5.5M14 11v5.5'],
  sunrise: ['M3 18.5h18', 'M7.2 18.5a4.8 4.8 0 0 1 9.6 0', 'M12 6.5v3.2M5.1 11.4l1.9 1.6M18.9 11.4 17 13M9.8 5.3 12 3.5l2.2 1.8'],
  moon: ['M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z'],
  sun: [c(12, 12, 3.8), 'M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8'],
  star: [STAR],
  image: ['M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5z', c(8.8, 9.3, 1.5), 'M4 17.2l4.3-4.3a1.2 1.2 0 0 1 1.7 0l6.4 6.4M13.4 16.3l2.3-2.3a1.2 1.2 0 0 1 1.7 0l3 3'],
  smartphone: ['M8 2.8h8a1.5 1.5 0 0 1 1.5 1.5v15.4A1.5 1.5 0 0 1 16 21.2H8a1.5 1.5 0 0 1-1.5-1.5V4.3A1.5 1.5 0 0 1 8 2.8z', 'M10.5 18h3'],
  plus: ['M12 5v14M5 12h14'],
  'plus-circle': [c(12, 12, 9), 'M12 8v8M8 12h8'],
  minus: ['M5 12h14'],
  'message-circle': ['M4 12a8 8 0 1 1 3.6 6.7L3.5 20l1.2-3.9A8 8 0 0 1 4 12z'],
  'log-out': ['M9 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H9', 'M15 8l4 4-4 4M19 12H9.5'],
  flag: ['M5 21V4', 'M5 4.5c4-2 6.5 2 11 0v9c-4.5 2-7-2-11 0'],
  'file-text': ['M6.5 3h7l4.5 4.5V19a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 19V4.5A1.5 1.5 0 0 1 6.5 3z', 'M13.5 3v4.5H18', 'M8.5 12.5h7M8.5 16h5'],
  'edit-3': ['M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z', 'M14.5 6.5l3 3'],
  divide: ['M5 12h14', dot(12, 6.5, 1.4), dot(12, 17.5, 1.4)],
  crosshair: [c(12, 12, 7.5), 'M12 2v4M12 18v4M2 12h4M18 12h4'],
  activity: ['M2.5 12h4l2.5-7 5 14 2.5-7h4.5'],
  video: ['M4 7h10a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 14 17H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 7z', 'M15.5 11l5-3v8l-5-3'],
  tag: ['M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.1 7.1a1 1 0 0 1-1.4 0L3.5 12.2z', dot(8, 8, 1.3)],
  sliders: ['M4 7h9M17 7h3M4 17h3M11 17h9', c(15, 7, 2), c(9, 17, 2)],
  shield: [SHIELD],
  'shield-off': [SHIELD, 'M4 4l16 16'],
  'share-2': [c(6, 12, 2.5), c(18, 6, 2.5), c(18, 18, 2.5), 'M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8'],
  send: ['M21 3L10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5 21 3z'],
  'rotate-ccw': ['M4 12a8 8 0 1 0 2.5-5.8L4 8.5', 'M4 4v4.5h4.5'],
  navigation: ['M20.5 3.5L3.5 10.5l7.5 2.5 2.5 7.5 7-17z'],
  map: ['M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2v-13z', 'M9 4.5v13M15 6.5v13'],
  home: ['M3.5 11L12 3.5l8.5 7.5', 'M5.5 9.5V19a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1V9.5'],
  download: ['M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15'],
  'credit-card': ['M4 5.5h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z', 'M3 10h18M6.5 15h3'],
  copy: ['M9 9h9.5a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z', 'M16 9V5.5a1 1 0 0 0-1-1H5.5a1 1 0 0 0-1 1V15a1 1 0 0 0 1 1H8'],
  coffee: ['M4.5 8.5h12v6a4.5 4.5 0 0 1-4.5 4.5H9a4.5 4.5 0 0 1-4.5-4.5v-6z', 'M16.5 10h1.5a2.5 2.5 0 0 1 0 5h-1.5', 'M8 3.5v2M12 3.5v2'],
  camera: ['M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z', c(12, 13, 3.5)],
  'bar-chart-2': ['M5 20V12M12 20V5M19 20v-9'],
  barbell: ['M2.5 12h19', 'M5.5 7v10M8.5 9v6M15.5 9v6M18.5 7v10'],
  flame: ['M12 21c-3.9 0-6.5-2.7-6.5-6.2 0-3 2-4.9 3.5-6.8.5 1.3 1.2 2 2 2.3C11 7.5 12.2 5 14 3c.5 3 4.5 5.3 4.5 11.8C18.5 18.3 15.9 21 12 21z'],
  info: [c(12, 12, 9), 'M12 11v5.5', dot(12, 7.8, 1)],
  // ── modalidades ──
  kettlebell: ['M7.1 12.4 6.6 8.2a3.2 3.2 0 0 1 3.2-3.5h4.4a3.2 3.2 0 0 1 3.2 3.5l-.5 4.2', 'M8.7 20.4a6 6 0 1 1 6.6 0z'],
  dumbbell: ['M6.5 7.5v9M17.5 7.5v9M3.8 10v4M20.2 10v4M6.5 12h11'],
  lotus: ['M12 4.5c2 2.2 3 4.6 3 7.2s-1.4 5.1-3 6.3c-1.6-1.2-3-3.7-3-6.3s1-5 3-7.2z', 'M12 18c-3.8 0-7-2.3-8-6.3 2.6-.3 5 .4 6.6 2', 'M12 18c3.8 0 7-2.3 8-6.3-2.6-.3-5 .4-6.6 2', 'M7 20.8h10'],
  runner: [dot(15, 4.6, 1.9), 'M12.6 7.6L11 13.2', 'M7.8 10.2l3.6-2.5 2.8 2.6 3.3.6', 'M11 13.2l2.8 2.9-1.1 4.9', 'M11 13.2l-2.4 3.4H5.2'],
  glove: ['M7 11V7.5A3.5 3.5 0 0 1 10.5 4h3A4.5 4.5 0 0 1 18 8.5V13a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4v-2z', 'M7 11.5h3.5a1.8 1.8 0 0 0 0-3.6H8.6', 'M9.5 17v3.5h6V17'],
  leaf: ['M5 19C5 10.5 10 5.2 19.5 4.5 19 14 13.8 19 5 19z', 'M5 19l7.5-7.5'],
  scale: ['M5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z', 'M8.3 10a4.6 4.6 0 0 1 7.4 0', 'M12 10.3l1.4-2.1'],
  ring: [c(12, 12, 7.2), 'M3 10v4M21 10v4'],
  box: ['M12 3.5l8 3.5v10l-8 3.5L4 17V7l8-3.5z', 'M4 7l8 3.5L20 7', 'M12 10.5v10'],
  // ── fluxo e produto ──
  target: [c(12, 12, 8.5), c(12, 12, 4.5), dot(12, 12, 1.4)],
  stopwatch: [c(12, 13.5, 7.5), 'M12 13.5V9.6', 'M10 2.8h4', 'M18.4 6.6l1.5-1.5'],
  route: [c(6, 18, 2), c(18, 6, 2), 'M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16'],
  wallet: ['M4 7.5h15a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5z', 'M4 7.5L15 4.5v3', dot(16.5, 13.3, 1.2)],
  qr: ['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z', 'M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5z', 'M20 14v1.5M14 20h1.5'],
  trophy: ['M8 4h8v5a4 4 0 0 1-8 0V4z', 'M8 5.5H5.2a3 3 0 0 0 2.9 4M16 5.5h2.8a3 3 0 0 1-2.9 4', 'M12 13v3.5', 'M8.5 20.5h7', 'M9.8 16.5h4.4v4h-4.4z'],
  bell: ['M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z', 'M10 20.5a2 2 0 0 0 4 0'],
  grid: ['M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z'],
  repeat: ['M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19', 'M16 3l3 3-3 3', 'M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5', 'M8 21l-3-3 3-3'],
  pulse: ['M3 12h3.5l2-4.5 3.5 9 2.5-6 1.5 1.5H21'],
  spark: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z', 'M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z'],
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, color = colors.textPrimary, fill = false, strokeWidth = 2, style }: { style?: StyleProp<ViewStyle>; name: IconName; size?: number; color?: string; fill?: boolean; strokeWidth?: number }) {
  const parts = (ICONS[name] ?? ICONS['alert-circle']) as readonly string[];
  return (
    <Svg style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden importantForAccessibility="no">
      {parts.map((d, i) =>
        d.startsWith('F:') ? <Path key={i} d={d.slice(2)} fill={color} /> : (
          <Path key={i} d={d} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill={fill && (name === 'star' || name === 'heart') ? color : 'none'} />
        ),
      )}
    </Svg>
  );
}
Icon.names = Object.keys(ICONS) as IconName[];
