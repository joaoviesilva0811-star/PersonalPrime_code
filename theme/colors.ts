/**
 * Personal Prime · dark premium.
 * Base preta com verde profundo; superfícies de vidro (translúcidas, borda fina e luz no alto);
 * esmeralda para ação e estado ativo, verde-água como par nos gradientes e menta nos destaques
 * de texto. O vermelho existe só para SOS, cancelamento e erro.
 */
export const colors = {
  primary: '#45C987',
  primaryDark: '#2E9E66',
  onPrimary: '#03140C',
  /** Verde-água: par do esmeralda nos gradientes, gráficos e estados "confirmado". */
  aqua: '#3CC8B4',
  /** Menta: rótulos e números de destaque sobre o escuro. */
  mint: '#9BE7C4',
  /** Verde oficial da logo. */
  marca: '#3AB46C',
  white: '#FFFFFF',
  black: '#000000',
  background: '#030806',
  /** Vidro: translúcido, deixa passar o brilho do fundo. */
  surface: 'rgba(255,255,255,0.045)',
  surfaceAlt: 'rgba(255,255,255,0.075)',
  /** Vidro opaco, para o que fica por cima do conteúdo (folhas, janelas, barras fixas). */
  surfaceSolid: '#0B1310',
  border: 'rgba(255,255,255,0.085)',
  borderStrong: 'rgba(255,255,255,0.15)',
  textPrimary: '#F3F7F5',
  textSecondary: '#93A39A',
  textMuted: '#56655D',
  error: '#FF5A5F',
  warning: '#F3F7F5',
  info: '#F3F7F5',
  star: '#F3F7F5',
  glow: 'rgba(69,201,135,0.15)',
} as const;

/** Receita do vidro: preenchimento, borda e a luz que bate no alto. */
export const glass = {
  fill: 'rgba(255,255,255,0.045)',
  fillStrong: 'rgba(255,255,255,0.075)',
  border: 'rgba(255,255,255,0.085)',
  highlight: 'rgba(255,255,255,0.16)',
  sheen: ['rgba(255,255,255,0.075)', 'rgba(255,255,255,0)'] as const,
} as const;

/** Estilo pronto de superfície de vidro (sem o brilho diagonal, que é um gradiente à parte). */
export const vidro = {
  backgroundColor: glass.fill,
  borderWidth: 1,
  borderColor: glass.border,
  borderTopColor: glass.highlight,
} as const;

/** Gradientes discretos da marca. */
export const gradients = {
  /** Esmeralda → verde-água: botão principal, progresso e item ativo. */
  primary: ['#45C987', '#3CC8B4'] as const,
  /** Cartão claro de destaque (saldo, valores): branco esverdeado → menta → verde-água. */
  mint: ['#E3F8EE', '#9BE7C4', '#5ECDBA'] as const,
  mintLocations: [0, 0.62, 1] as const,
  /** Bloco escuro com profundidade. */
  deep: ['#0D2A1F', '#06130E'] as const,
} as const;

/**
 * Tons de destaque: esmeralda, verde-água, branco e prata. Perigo só para SOS e erros.
 */
export const accents = {
  verde: '#45C987',
  agua: '#3CC8B4',
  branco: '#F3F7F5',
  prata: '#A3B2AA',
  perigo: '#FF5A5F',
} as const;
export type Accent = keyof typeof accents;

/** Fundo escuro de cada tom (blocos e ícones de modalidade). */
export const deep: Record<Accent, [string, string]> = {
  verde: ['#0E2C20', '#06120D'],
  agua: ['#0C2A26', '#05110F'],
  branco: ['#181D1B', '#0A0D0C'],
  prata: ['#141917', '#090C0B'],
  perigo: ['#341114', '#170809'],
};

/** Texto sobre um tom sólido ou sobre o cartão menta: sempre escuro. */
export const sobreSolido = { forte: '#04140D', suave: 'rgba(4,20,13,0.62)' } as const;

/** Cor translúcida a partir de um hex (#RRGGBB). */
export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const fonts = {
  light: 'Sora_300Light',
  regular: 'Sora_400Regular',
  medium: 'Sora_500Medium',
  semi: 'Sora_600SemiBold',
  bold: 'Sora_700Bold',
  /** Títulos e números grandes: Sora SemiBold com espaçamento fechado. */
  display: 'Sora_600SemiBold',
  /** Tipografia da logo (Montserrat ExtraBold), reservada ao nome da marca. */
  marca: 'Montserrat_800ExtraBold',
  marcaItalico: 'Montserrat_800ExtraBold_Italic',
} as const;

/** Rótulo curto em caixa alta (o "kicker" acima de títulos e valores). */
export const kicker = { fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase' } as const;

export const radius = { sm: 12, md: 16, lg: 22, xl: 26, pill: 999 } as const;

export const shadow = {
  shadowColor: colors.primary,
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 6,
} as const;
