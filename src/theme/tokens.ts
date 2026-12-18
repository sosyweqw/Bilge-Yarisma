export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  bg: string;
  outerBg: string;
  surface: string;
  surfaceElevated: string;
  surfacePressed: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentBorder: string;
  success: string;
  successSoft: string;
  successBorder: string;
  warning: string;
  warningSoft: string;
  warningBorder: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  info: string;
  infoSoft: string;
  tabBarBg: string;
  headerBg: string;
  overlay: string;
}

export const darkColors: ThemeColors = {
  bg: '#09090B',
  outerBg: '#050507',
  surface: '#111114',
  surfaceElevated: '#18181C',
  surfacePressed: '#222227',
  border: '#25252B',
  borderStrong: '#34343D',
  textPrimary: '#F7F7F8',
  textSecondary: '#A1A1AA',
  textTertiary: '#71717A',
  textInverse: '#FFFFFF',
  accent: '#DC2626',
  accentHover: '#B91C1C',
  accentSoft: '#251214',
  accentBorder: '#5C1E22',
  success: '#22C55E',
  successSoft: '#0E2116',
  successBorder: '#1D4D30',
  warning: '#EAB308',
  warningSoft: '#241D0B',
  warningBorder: '#524115',
  danger: '#EF4444',
  dangerSoft: '#251214',
  dangerBorder: '#5C1E22',
  info: '#94A3B8',
  infoSoft: '#16181D',
  tabBarBg: '#0C0C0F',
  headerBg: '#09090B',
  overlay: 'rgba(0, 0, 0, 0.72)',
};

export const lightColors: ThemeColors = {
  bg: '#F7F7F8',
  outerBg: '#ECECEF',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F1F4',
  surfacePressed: '#E6E6EB',
  border: '#E2E2E7',
  borderStrong: '#CFCFD6',
  textPrimary: '#0E0E11',
  textSecondary: '#52525B',
  textTertiary: '#71717A',
  textInverse: '#FFFFFF',
  accent: '#B91C1C',
  accentHover: '#991B1B',
  accentSoft: '#FDF2F2',
  accentBorder: '#F2C6C6',
  success: '#15803D',
  successSoft: '#F0FDF4',
  successBorder: '#BBF7D0',
  warning: '#B45309',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  info: '#475569',
  infoSoft: '#F1F5F9',
  tabBarBg: '#FFFFFF',
  headerBg: '#F7F7F8',
  overlay: 'rgba(9, 9, 11, 0.52)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 28,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.6 },
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.4 },
  h2: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.2 },
  h3: { fontSize: 15, lineHeight: 21, fontWeight: '600' as const, letterSpacing: -0.1 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const },
  bodySm: { fontSize: 13, lineHeight: 19, fontWeight: '400' as const },
  bodySmMedium: { fontSize: 13, lineHeight: 19, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  captionMedium: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const },
  mono: { fontSize: 13, lineHeight: 19, fontWeight: '500' as const, fontVariant: ['tabular-nums'] as ('tabular-nums')[] },
} as const;

export const sizes = {
  touchMin: 44,
  buttonHeight: 48,
  buttonHeightSm: 40,
  inputHeight: 48,
  headerHeight: 56,
  tabBarHeight: 64,
  contentMaxWidth: 760,
} as const;

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 2,
  },
} as const;
