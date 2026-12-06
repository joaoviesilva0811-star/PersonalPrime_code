export const colors = {
  primary: '#39FF88',
  primaryDark: '#00C060',
  background: '#0B0D0C',
  surface: '#141716',
  surfaceAlt: '#1C1F1D',
  border: '#2A2E2B',
  textPrimary: '#FFFFFF',
  textSecondary: '#8A9188',
  textMuted: '#4A504A',
  error: '#FF4444',
  warning: '#FFB347',
  info: '#4DA3FF',
  glow: 'rgba(57,255,136,0.15)',
} as const;

export const fonts = {
  regular: 'Sora_400Regular',
  medium: 'Sora_500Medium',
  semi: 'Sora_600SemiBold',
  bold: 'Sora_700Bold',
} as const;

export const radius = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 } as const;

export const shadow = {
  shadowColor: colors.primary,
  shadowOpacity: 0.18,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 6,
} as const;
