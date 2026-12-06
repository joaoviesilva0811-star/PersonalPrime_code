export const colors = {
  primary: '#3ECF6E',
  primaryDark: '#27A558',
  background: '#000000',
  surface: '#0B0F0D',
  surfaceAlt: '#131916',
  border: '#222B26',
  textPrimary: '#FFFFFF',
  textSecondary: '#8A9188',
  textMuted: '#4A504A',
  error: '#FF4444',
  warning: '#FFB347',
  info: '#4DA3FF',
  glow: 'rgba(62,207,110,0.15)',
} as const;

/**
 * Paleta estendida da marca. O verde Prime continua sendo a assinatura; as outras
 * cores dão identidade a cada modalidade, status e destaque, sempre sobre o preto.
 */
export const accents = {
  prime: '#3ECF6E',
  lime: '#C8F04B',
  aqua: '#34D6C8',
  sky: '#5AAEFF',
  ember: '#FF7A45',
  flare: '#FF5A5F',
  gold: '#FFC24B',
  rose: '#FF7EB0',
  sand: '#E9D8B4',
} as const;
export type Accent = keyof typeof accents;

/** Fundo escuro tingido de cada cor (cards, blocos e banners). */
export const deep: Record<Accent, [string, string]> = {
  prime: ['#0F2E1B', '#07140C'],
  lime: ['#26300C', '#111606'],
  aqua: ['#0B2C2A', '#061514'],
  sky: ['#0E2239', '#07111C'],
  ember: ['#331708', '#170B04'],
  flare: ['#350F11', '#180708'],
  gold: ['#33270A', '#171205'],
  rose: ['#351426', '#180911'],
  sand: ['#2B261C', '#14120D'],
};

/** Cor translúcida a partir de um hex (#RRGGBB). */
export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const fonts = {
  regular: 'Sora_400Regular',
  medium: 'Sora_500Medium',
  semi: 'Sora_600SemiBold',
  bold: 'Sora_700Bold',
} as const;

export const radius = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 } as const;

export const shadow = {
  shadowColor: colors.primary,
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 6,
} as const;
