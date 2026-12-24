/**
 * Personal Prime · dark premium com vidro.
 *
 * Base preta com um fio de verde; superfícies grafite (vidro translúcido, borda fina e luz no
 * alto). O verde segue uma hierarquia, para não tomar a tela:
 *   1. Esmeralda sólido (gradiente) — só a ação principal, o estado "ligado" e o dado atual.
 *   2. Esmeralda tingido (`selecao`) — o que está escolhido e os status positivos.
 *   3. Menta — detalhe pequeno: valor positivo, link, ícone ativo.
 *   4. Grafite e branco — todo o resto: superfícies, ícones, rótulos e botões secundários.
 * O vermelho existe só para SOS, ações destrutivas e erro.
 */
export const colors = {
  primary: '#3DD68C',
  primaryDark: '#1E9A62',
  onPrimary: '#03140C',
  /** Verde-água: par do esmeralda nos gradientes e na segunda série dos gráficos. */
  aqua: '#3CC8B4',
  /** Menta: valores positivos, links e ícones ativos. Em pouca quantidade. */
  mint: '#97EFC5',
  /** Verde oficial da logo (só na marca). */
  marca: '#3AB46C',
  white: '#FFFFFF',
  black: '#000000',
  background: '#050807',
  /** Vidro grafite: translúcido, deixa passar a luz do fundo. */
  surface: 'rgba(255,255,255,0.045)',
  surfaceAlt: 'rgba(255,255,255,0.075)',
  /** Grafite opaco, para o que fica por cima do conteúdo (folhas, janelas, barras fixas). */
  surfaceSolid: '#0F1312',
  /** Grafite um tom acima do opaco (controles dentro de folhas e janelas). */
  surfaceRaised: '#161B19',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.14)',
  textPrimary: '#F2F5F3',
  /** 7:1 ou mais sobre qualquer superfície. */
  textSecondary: '#A1ABA6',
  /** 4,5:1 ou mais sobre qualquer superfície (texto pequeno continua legível). */
  textMuted: '#7C8782',
  /** Só para o que está desligado. */
  textDisabled: '#4E5753',
  error: '#FF5A5F',
  warning: '#F2F5F3',
  info: '#F2F5F3',
  star: '#F2F5F3',
  glow: 'rgba(61,214,140,0.12)',
  /** Véu atrás de folhas e janelas. */
  overlay: 'rgba(2,4,3,0.64)',
} as const;

/** Receita do vidro: preenchimento, borda e a luz que bate no alto. */
export const glass = {
  fill: 'rgba(255,255,255,0.045)',
  fillStrong: 'rgba(255,255,255,0.075)',
  border: 'rgba(255,255,255,0.08)',
  highlight: 'rgba(255,255,255,0.14)',
  sheen: ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0)'] as const,
} as const;

/** Estilo pronto de superfície de vidro (sem o brilho diagonal, que é um gradiente à parte). */
export const vidro = {
  backgroundColor: glass.fill,
  borderWidth: 1,
  borderColor: glass.border,
  borderTopColor: glass.highlight,
} as const;

/** Poço: área rebaixada dentro de um cartão (campos, códigos, valores copiáveis). */
export const poco = {
  backgroundColor: 'rgba(0,0,0,0.28)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.06)',
  borderBottomColor: 'rgba(255,255,255,0.11)',
} as const;

/** Item escolhido (dia, horário, opção, filtro): esmeralda tingido, sem bloco sólido. */
export const selecao = {
  fundo: 'rgba(61,214,140,0.13)',
  borda: 'rgba(61,214,140,0.5)',
  bordaTopo: 'rgba(151,239,197,0.62)',
  texto: '#97EFC5',
} as const;

/** Gradientes da marca. */
export const gradients = {
  /** Esmeralda claro → esmeralda fundo: selos de sucesso, estados ligados e o dado atual dos gráficos. */
  primary: ['#5BE8A8', '#25C280'] as const,
  /** Face do botão principal, de cima para baixo: a mesma laca dos objetos 3D. */
  botao: ['#6CF0B4', '#3BDC94', '#22C481'] as const,
  /** Menta claro, para destaques pontuais. */
  mint: ['#E3F8EE', '#97EFC5', '#5ECDBA'] as const,
  mintLocations: [0, 0.62, 1] as const,
  /** Grafite com profundidade (cartão de saldo e blocos de destaque). */
  deep: ['#1A201E', '#0C100E'] as const,
} as const;

/**
 * Tons de destaque: esmeralda, verde-água, branco e prata. Perigo só para SOS e erros.
 */
export const accents = {
  verde: '#3DD68C',
  agua: '#3CC8B4',
  branco: '#F2F5F3',
  prata: '#A3B2AA',
  perigo: '#FF5A5F',
} as const;
export type Accent = keyof typeof accents;

/** Fundo escuro de cada tom (blocos e ícones de modalidade). */
export const deep: Record<Accent, [string, string]> = {
  verde: ['#10261D', '#0A110E'],
  agua: ['#0F2522', '#09100F'],
  branco: ['#1A1F1D', '#0C0F0E'],
  prata: ['#171B1A', '#0B0E0D'],
  perigo: ['#2E1214', '#150A0B'],
};

/** Base que aparece embaixo da face dos botões (some quando o dedo afunda o botão). */
export const base3d = { verde: '#0E7A4C', grafite: '#080B0A', claro: '#8C9C94', perigo: '#7A181D', perigoEscuro: '#1A0C0D' } as const;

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
export const kicker = { fontFamily: fonts.semi, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' } as const;

/**
 * Escala de tipo. Corpo a partir de 12 px; 11 px só em caixa alta espaçada.
 * Números de dinheiro usam algarismos de largura fixa, que não pulam quando o valor anima.
 */
export const tipo = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -1.2 },
  h1: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  h2: { fontFamily: fonts.semi, fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
  h3: { fontFamily: fonts.semi, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  corpo: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  corpoP: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
  legenda: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18 },
  rotulo: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  numero: { fontFamily: fonts.display, fontVariant: ['tabular-nums'] as ('tabular-nums')[] },
} as const;

/** Espaços em múltiplos de 4. */
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32 } as const;

/**
 * Raios: xs etiquetas e barras · sm ícones e itens pequenos · md botões, campos e opções ·
 * lg cartões · xl blocos de destaque · sheet folhas e janelas · pill cápsulas.
 */
export const radius = { xs: 8, sm: 12, md: 16, lg: 20, xl: 24, sheet: 28, pill: 999 } as const;

/**
 * Sombras (iOS e web). No Android a elevação só vai em superfícies opacas, pelo componente.
 * cartao: separa do fundo · flutuante: barra de abas, folhas e janelas · acao: luz do botão principal.
 */
export const sombra = {
  cartao: { shadowColor: '#000000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  flutuante: { shadowColor: '#000000', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
  acao: { shadowColor: '#2ED18A', shadowOpacity: 0.3, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
} as const;

/** Mantido por compatibilidade: a luz verde mínima de antes. */
export const shadow = {
  shadowColor: colors.primary,
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 6,
} as const;

/** Durações de movimento (ms): toque, troca de estado, entrada de tela e o ritmo do pulso (o mesmo das ondas da logo). */
export const tempo = { toque: 120, estado: 220, entrada: 320, pulso: 2400 } as const;
