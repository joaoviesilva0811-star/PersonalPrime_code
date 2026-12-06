/**
 * Paleta Personal Prime: verde, preto e branco.
 * O verde marca ação e estado ativo, o preto é a base e o branco dá contraste e hierarquia.
 * O vermelho existe só para SOS, cancelamento e erro.
 */
export const colors = {
  primary: '#3ECF6E',
  primaryDark: '#27A558',
  onPrimary: '#04120A',
  white: '#FFFFFF',
  black: '#000000',
  background: '#000000',
  surface: '#0B0F0D',
  surfaceAlt: '#131916',
  border: '#222B26',
  textPrimary: '#FFFFFF',
  textSecondary: '#8A9188',
  textMuted: '#4A504A',
  error: '#FF4D4F',
  warning: '#FFFFFF',
  info: '#FFFFFF',
  star: '#FFFFFF',
  glow: 'rgba(62,207,110,0.15)',
} as const;

/**
 * Tons de destaque, todos derivados das três cores da marca:
 * verde, menta (verde claro), branco e prata (branco atenuado). Perigo só para SOS e erros.
 */
export const accents = {
  verde: '#3ECF6E',
  menta: '#A9EEC4',
  branco: '#FFFFFF',
  prata: '#A3ADA6',
  perigo: '#FF4D4F',
} as const;
export type Accent = keyof typeof accents;

/** Fundo escuro de cada tom (cards, blocos e banners). */
export const deep: Record<Accent, [string, string]> = {
  verde: ['#0F2E1B', '#07140C'],
  menta: ['#132A1E', '#08130D'],
  branco: ['#1B1F1D', '#0B0D0C'],
  prata: ['#151917', '#090B0A'],
  perigo: ['#350F11', '#180708'],
};

/** Texto sobre um tom sólido (verde, menta, branco ou prata): sempre preto. */
export const sobreSolido = { forte: '#050806', suave: 'rgba(5,8,6,0.64)' } as const;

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
