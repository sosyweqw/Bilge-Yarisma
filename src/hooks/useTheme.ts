import { darkColors, lightColors, radius, shadows, sizes, spacing, ThemeColors, typography } from '@/theme/tokens';
import { useAppStore } from '@/stores/useAppStore';

export interface AppTheme {
  mode: 'dark' | 'light';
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
  const isDark = mode === 'dark';
  return {
    mode,
    isDark,
    colors: isDark ? darkColors : lightColors,
    spacing,
    radius,
    typography,
    sizes,
    shadows,
  };
}
