import { PaletteId, radius, resolveThemeColors, shadows, sizes, spacing, ThemeColors, typography } from '@/theme/tokens';
import { useAppStore } from '@/stores/useAppStore';

export interface AppTheme {
  mode: 'dark' | 'light';
  palette: PaletteId;
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  sizes: typeof sizes;
  shadows: typeof shadows;
}

export function useTheme(): AppTheme {
  const mode = useAppStore((s) => s.theme);
  const palette = useAppStore((s) => s.palette);
  const isDark = mode === 'dark';
  return {
    mode,
    palette,
    isDark,
    colors: resolveThemeColors(mode, palette),
    spacing,
    radius,
    typography,
    sizes,
    shadows,
  };
}
