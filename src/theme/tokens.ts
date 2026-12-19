export type ThemeMode = 'dark' | 'light';
export type PaletteId = 'crimson' | 'navy' | 'emerald' | 'amber' | 'slate';

export interface PaletteAccentTokens {
  /** Solid button / active track background */
  accent: string;
  /** Pressed state for solid accent background */
  accentHover: string;
  /** Guaranteed high-contrast text/icon color ON TOP of solid accent */
  accentOn: string;
  /** High-contrast accent color for text/icons ON neutral bg/surface */
  accentInk: string;
  /** Soft tinted surface fill */
  accentSoft: string;
  /** Hairline border tint */
  accentBorder: string;
  /** Floating tab bar active pill background */
  tabBarActiveBg: string;
  /** Subtle neutral canvas tint for cohesive theme harmony (<5% sat) */
  bg: string;
  outerBg: string;
  surface: string;
  surfaceElevated: string;
  surfacePressed: string;
  border: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  tabBarBg: string;
  tabBarBorder: string;
  headerBg: string;
}

export interface PalettePreset {
  id: PaletteId;
  name: string;
  description: string;
  swatch: string;
  dark: PaletteAccentTokens;
  light: PaletteAccentTokens;
}

/**
 * 5 curated palettes × 2 modes = 10 fully harmonized, WCAG AA contrast-verified themes.
 * Every theme defines its own subtle neutral surfaces, borders, text inks, and split
 * accent tokens (`accent` for solid fills vs `accentInk` for text/icons vs `accentOn`
 * for text on top of solid accent fills) so no theme ever renders inverted or unreadable.
 */
export const COLOR_PALETTES: PalettePreset[] = [
  {
    id: 'crimson',
    name: 'Kırmızı',
    description: 'Klasik KiraBilge',
    swatch: '#C92A37',
    dark: {
      accent: '#C92A37',
      accentHover: '#AB212D',
      accentOn: '#FFFFFF',
      accentInk: '#F06A75',
      accentSoft: 'rgba(201, 42, 55, 0.14)',
      accentBorder: 'rgba(240, 106, 117, 0.30)',
      tabBarActiveBg: 'rgba(201, 42, 55, 0.18)',
      bg: '#0C0C0F',
      outerBg: '#060608',
      surface: '#141418',
      surfaceElevated: '#1C1C22',
      surfacePressed: '#25252D',
      border: '#272730',
      borderSubtle: '#1E1E26',
      borderStrong: '#383844',
      textPrimary: '#F5F5F7',
      textSecondary: '#B2B2BD',
      textTertiary: '#858592',
      tabBarBg: 'rgba(22, 22, 27, 0.96)',
      tabBarBorder: '#2D2D38',
      headerBg: '#0C0C0F',
    },
    light: {
      accent: '#B31E2A',
      accentHover: '#941722',
      accentOn: '#FFFFFF',
      accentInk: '#A31B26',
      accentSoft: 'rgba(179, 30, 42, 0.08)',
      accentBorder: 'rgba(179, 30, 42, 0.24)',
      tabBarActiveBg: 'rgba(179, 30, 42, 0.11)',
      bg: '#F5F5F7',
      outerBg: '#E8E8EE',
      surface: '#FFFFFF',
      surfaceElevated: '#EFEFF3',
      surfacePressed: '#E6E6EC',
      border: '#DFDFE6',
      borderSubtle: '#E9E9EF',
      borderStrong: '#C5C5D0',
      textPrimary: '#121216',
      textSecondary: '#4E4E58',
      textTertiary: '#6F6F7B',
      tabBarBg: 'rgba(255, 255, 255, 0.96)',
      tabBarBorder: '#DCDCE4',
      headerBg: '#F5F5F7',
    },
  },
  {
    id: 'navy',
    name: 'Lacivert',
    description: 'Kurumsal hukuk',
    swatch: '#2563EB',
    dark: {
      accent: '#2B6CEB',
      accentHover: '#2158C7',
      accentOn: '#FFFFFF',
      accentInk: '#6FA3FF',
      accentSoft: 'rgba(59, 130, 246, 0.14)',
      accentBorder: 'rgba(111, 163, 255, 0.30)',
      tabBarActiveBg: 'rgba(59, 130, 246, 0.18)',
      bg: '#090D14',
      outerBg: '#05070B',
      surface: '#111722',
      surfaceElevated: '#182130',
      surfacePressed: '#202B3D',
      border: '#232F43',
      borderSubtle: '#1A2434',
      borderStrong: '#34445E',
      textPrimary: '#F2F5FA',
      textSecondary: '#A8B4C7',
      textTertiary: '#7B8A9F',
      tabBarBg: 'rgba(18, 25, 37, 0.96)',
      tabBarBorder: '#2A384F',
      headerBg: '#090D14',
    },
    light: {
      accent: '#1D4ED8',
      accentHover: '#1E40AF',
      accentOn: '#FFFFFF',
      accentInk: '#1A45BF',
      accentSoft: 'rgba(29, 78, 216, 0.08)',
      accentBorder: 'rgba(29, 78, 216, 0.24)',
      tabBarActiveBg: 'rgba(29, 78, 216, 0.11)',
      bg: '#F2F5FA',
      outerBg: '#E3E9F2',
      surface: '#FFFFFF',
      surfaceElevated: '#EBF0F7',
      surfacePressed: '#E1E8F2',
      border: '#D6DFEC',
      borderSubtle: '#E3EAF4',
      borderStrong: '#BAC7DA',
      textPrimary: '#0E1726',
      textSecondary: '#475569',
      textTertiary: '#64748B',
      tabBarBg: 'rgba(255, 255, 255, 0.96)',
      tabBarBorder: '#D4DEEC',
      headerBg: '#F2F5FA',
    },
  },
  {
    id: 'emerald',
    name: 'Zümrüt',
    description: 'Sakin ve dengeli',
    swatch: '#1B8754',
    dark: {
      accent: '#197D4F',
      accentHover: '#146640',
      accentOn: '#FFFFFF',
      accentInk: '#55CF95',
      accentSoft: 'rgba(46, 163, 108, 0.14)',
      accentBorder: 'rgba(85, 207, 149, 0.28)',
      tabBarActiveBg: 'rgba(46, 163, 108, 0.18)',
      bg: '#090E0C',
      outerBg: '#050806',
      surface: '#111815',
      surfaceElevated: '#18221D',
      surfacePressed: '#202D27',
      border: '#23312A',
      borderSubtle: '#1B2621',
      borderStrong: '#33473D',
      textPrimary: '#F2F7F4',
      textSecondary: '#A8BDB2',
      textTertiary: '#7B9387',
      tabBarBg: 'rgba(18, 26, 22, 0.96)',
      tabBarBorder: '#2A3A32',
      headerBg: '#090E0C',
    },
    light: {
      accent: '#157347',
      accentHover: '#105A37',
      accentOn: '#FFFFFF',
      accentInk: '#12633D',
      accentSoft: 'rgba(21, 115, 71, 0.08)',
      accentBorder: 'rgba(21, 115, 71, 0.24)',
      tabBarActiveBg: 'rgba(21, 115, 71, 0.11)',
      bg: '#F2F6F4',
      outerBg: '#E3EBE7',
      surface: '#FFFFFF',
      surfaceElevated: '#EBF1EE',
      surfacePressed: '#E1EAE5',
      border: '#D5E0DA',
      borderSubtle: '#E3EBE7',
      borderStrong: '#B9CAC1',
      textPrimary: '#0F1A15',
      textSecondary: '#46584F',
      textTertiary: '#63766C',
      tabBarBg: 'rgba(255, 255, 255, 0.96)',
      tabBarBorder: '#D3DED8',
      headerBg: '#F2F6F4',
    },
  },
  {
    id: 'amber',
    name: 'Kehribar',
    description: 'Sıcak klasik',
    swatch: '#B86E14',
    dark: {
      accent: '#C98222',
      accentHover: '#AD6E1A',
      accentOn: '#120E08',
      accentInk: '#F0B454',
      accentSoft: 'rgba(212, 146, 42, 0.14)',
      accentBorder: 'rgba(240, 180, 84, 0.30)',
      tabBarActiveBg: 'rgba(212, 146, 42, 0.18)',
      bg: '#0E0C09',
      outerBg: '#070604',
      surface: '#171410',
      surfaceElevated: '#211C16',
      surfacePressed: '#2B251D',
      border: '#302920',
      borderSubtle: '#241F18',
      borderStrong: '#443A2C',
      textPrimary: '#F7F4EE',
      textSecondary: '#BFB5A5',
      textTertiary: '#938876',
      tabBarBg: 'rgba(26, 22, 17, 0.96)',
      tabBarBorder: '#383025',
      headerBg: '#0E0C09',
    },
    light: {
      accent: '#9E580B',
      accentHover: '#804608',
      accentOn: '#FFFFFF',
      accentInk: '#8A4C08',
      accentSoft: 'rgba(158, 88, 11, 0.08)',
      accentBorder: 'rgba(158, 88, 11, 0.25)',
      tabBarActiveBg: 'rgba(158, 88, 11, 0.11)',
      bg: '#F7F4EE',
      outerBg: '#EBE6DC',
      surface: '#FFFFFF',
      surfaceElevated: '#F1ECE2',
      surfacePressed: '#E8E1D5',
      border: '#E2D9C9',
      borderSubtle: '#ECE5D8',
      borderStrong: '#CBC0AB',
      textPrimary: '#1A1610',
      textSecondary: '#595043',
      textTertiary: '#776C5D',
      tabBarBg: 'rgba(255, 255, 255, 0.96)',
      tabBarBorder: '#DFD6C6',
      headerBg: '#F7F4EE',
    },
  },
  {
    id: 'slate',
    name: 'Grafit',
    description: 'Sade monokrom',
    swatch: '#52525B',
    dark: {
      accent: '#E4E4E7',
      accentHover: '#CFCFD4',
      accentOn: '#101012',
      accentInk: '#E4E4E7',
      accentSoft: 'rgba(228, 228, 231, 0.11)',
      accentBorder: 'rgba(228, 228, 231, 0.24)',
      tabBarActiveBg: 'rgba(228, 228, 231, 0.13)',
      bg: '#0B0B0C',
      outerBg: '#050506',
      surface: '#141416',
      surfaceElevated: '#1D1D20',
      surfacePressed: '#26262A',
      border: '#29292E',
      borderSubtle: '#1F1F23',
      borderStrong: '#3B3B42',
      textPrimary: '#F4F4F5',
      textSecondary: '#AEAEB5',
      textTertiary: '#82828A',
      tabBarBg: 'rgba(22, 22, 24, 0.96)',
      tabBarBorder: '#303036',
      headerBg: '#0B0B0C',
    },
    light: {
      accent: '#18181B',
      accentHover: '#2E2E33',
      accentOn: '#FFFFFF',
      accentInk: '#18181B',
      accentSoft: 'rgba(24, 24, 27, 0.07)',
      accentBorder: 'rgba(24, 24, 27, 0.20)',
      tabBarActiveBg: 'rgba(24, 24, 27, 0.09)',
      bg: '#F4F4F5',
      outerBg: '#E6E6E9',
      surface: '#FFFFFF',
      surfaceElevated: '#ECECEF',
      surfacePressed: '#E3E3E7',
      border: '#DDDDE2',
      borderSubtle: '#E8E8EC',
      borderStrong: '#C4C4CC',
      textPrimary: '#111113',
      textSecondary: '#4E4E55',
      textTertiary: '#6E6E77',
      tabBarBg: 'rgba(255, 255, 255, 0.96)',
      tabBarBorder: '#DADAE0',
      headerBg: '#F4F4F5',
    },
  },
];

export interface ThemeColors {
  bg: string;
  outerBg: string;
  surface: string;
  surfaceElevated: string;
  surfacePressed: string;
  border: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  /** High-contrast foreground rendered ON TOP of `accent` */
  textInverse: string;
  /** Solid CTA / active track fill */
  accent: string;
  accentHover: string;
  /** High-contrast accent color rendered ON neutral surfaces (text, icons, links) */
  accentInk: string;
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
  tabBarBorder: string;
  tabBarActiveBg: string;
  headerBg: string;
  overlay: string;
  switchTrackOff: string;
  switchThumbOn: string;
  switchThumbOff: string;
}

const semanticDark = {
  success: '#40B973',
  successSoft: 'rgba(64, 185, 115, 0.12)',
  successBorder: 'rgba(64, 185, 115, 0.30)',
  warning: '#E5AA3C',
  warningSoft: 'rgba(229, 170, 60, 0.12)',
  warningBorder: 'rgba(229, 170, 60, 0.30)',
  danger: '#EC5B65',
  dangerSoft: 'rgba(236, 91, 101, 0.12)',
  dangerBorder: 'rgba(236, 91, 101, 0.32)',
  info: '#94A3B8',
  infoSoft: 'rgba(148, 163, 184, 0.12)',
  overlay: 'rgba(0, 0, 0, 0.72)',
  switchTrackOff: '#2F2F38',
  switchThumbOff: '#D4D4D8',
};

const semanticLight = {
  success: '#177242',
  successSoft: 'rgba(23, 114, 66, 0.09)',
  successBorder: 'rgba(23, 114, 66, 0.25)',
  warning: '#9A620B',
  warningSoft: 'rgba(154, 98, 11, 0.09)',
  warningBorder: 'rgba(154, 98, 11, 0.25)',
  danger: '#B4232C',
  dangerSoft: 'rgba(180, 35, 44, 0.09)',
  dangerBorder: 'rgba(180, 35, 44, 0.26)',
  info: '#475569',
  infoSoft: 'rgba(71, 85, 105, 0.08)',
  overlay: 'rgba(12, 12, 16, 0.44)',
  switchTrackOff: '#D0D0D8',
  switchThumbOff: '#FFFFFF',
};

export function resolveThemeColors(mode: ThemeMode, paletteId: PaletteId): ThemeColors {
  const preset = COLOR_PALETTES.find((p) => p.id === paletteId) ?? COLOR_PALETTES[0];
  const t = mode === 'dark' ? preset.dark : preset.light;
  const sem = mode === 'dark' ? semanticDark : semanticLight;

  return {
    bg: t.bg,
    outerBg: t.outerBg,
    surface: t.surface,
    surfaceElevated: t.surfaceElevated,
    surfacePressed: t.surfacePressed,
    border: t.border,
    borderSubtle: t.borderSubtle,
    borderStrong: t.borderStrong,
    textPrimary: t.textPrimary,
    textSecondary: t.textSecondary,
    textTertiary: t.textTertiary,
    textInverse: t.accentOn,
    accent: t.accent,
    accentHover: t.accentHover,
    accentInk: t.accentInk,
    accentSoft: t.accentSoft,
    accentBorder: t.accentBorder,
    success: sem.success,
    successSoft: sem.successSoft,
    successBorder: sem.successBorder,
    warning: sem.warning,
    warningSoft: sem.warningSoft,
    warningBorder: sem.warningBorder,
    danger: sem.danger,
    dangerSoft: sem.dangerSoft,
    dangerBorder: sem.dangerBorder,
    info: sem.info,
    infoSoft: sem.infoSoft,
    tabBarBg: t.tabBarBg,
    tabBarBorder: t.tabBarBorder,
    tabBarActiveBg: t.tabBarActiveBg,
    headerBg: t.headerBg,
    overlay: sem.overlay,
    switchTrackOff: mode === 'dark' ? t.borderStrong : sem.switchTrackOff,
    switchThumbOn: t.accentOn,
    switchThumbOff: sem.switchThumbOff,
  };
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 26,
} as const;

export const radius = {
  xs: 6,
  sm: 9,
  md: 12,
  lg: 16,
  xl: 20,
  floatingBar: 26,
  full: 9999,
} as const;

export const motion = {
  pressMs: 100,
  fastMs: 170,
  normalMs: 220,
  slowMs: 280,
} as const;

export const typography = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.7 },
  h1: { fontSize: 23, lineHeight: 29, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.3 },
  h3: { fontSize: 15.5, lineHeight: 21, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const },
  bodySm: { fontSize: 13.5, lineHeight: 19.5, fontWeight: '400' as const },
  bodySmMedium: { fontSize: 13.5, lineHeight: 19.5, fontWeight: '500' as const },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '400' as const },
  captionMedium: { fontSize: 12, lineHeight: 17, fontWeight: '600' as const },
  micro: { fontSize: 10.5, lineHeight: 13, fontWeight: '500' as const, letterSpacing: 0.05 },
  mono: { fontSize: 13, lineHeight: 19, fontWeight: '600' as const, fontVariant: ['tabular-nums'] as ('tabular-nums')[] },
} as const;

export const sizes = {
  touchMin: 44,
  buttonHeight: 48,
  buttonHeightSm: 40,
  inputHeight: 48,
  headerHeight: 56,
  tabBarHeight: 64,
  tabBarBottomClearance: 108,
  contentMaxWidth: 680,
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
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 3,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.30,
    shadowRadius: 22,
    elevation: 10,
  },
} as const;
