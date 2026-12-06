export const colors = {
  primary: '#3DFF2E',
  primaryDark: '#1FC416',
  background: '#000000',
  surface: '#0A0E0A',
  surfaceAlt: '#111811',
  border: '#1D2B1C',
  textPrimary: '#FFFFFF',
  textSecondary: '#8A9188',
  textMuted: '#4A504A',
  error: '#FF4444',
  warning: '#FFB347',
  info: '#4DA3FF',
  glow: 'rgba(61,255,46,0.15)',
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
