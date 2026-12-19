import React from 'react';
import { Image, ImageSourcePropType, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/hooks/useTheme';

export const BRAND_COLORS = {
  background: '#050505',
  symbolLight: '#F5F5F5',
  symbolDark: '#050505',
  secondaryDark: '#171717',
  accentRed: '#C1121F',
} as const;

interface Props {
  size?: number;
  variant?: 'accent' | 'monochrome';
  color?: string;
  accentColor?: string;
  source?: ImageSourcePropType;
}

/**
 * Official KiraBilge Brand Identity v1.0 symbol:
 * - Home: single roof pitch
 * - Knowledge: two upright pages
 * - Balance: mirrored halves with a 12-unit centered gap (100-unit mark width)
 * - Red (#C1121F): the open threshold at the bottom of the gap
 */
export function KiraBilgeLogo({
  size = 26,
  variant = 'accent',
  color,
  accentColor,
  source,
}: Props) {
  const { isDark, radius } = useTheme();

  if (source) {
    return (
      <Image
        source={source}
        accessibilityLabel="KiraBilge logosu"
        resizeMode="contain"
        style={{ width: size, height: size, borderRadius: radius.sm }}
      />
    );
  }

  const fg = color ?? (isDark ? BRAND_COLORS.symbolLight : BRAND_COLORS.symbolDark);
  const red = accentColor ?? BRAND_COLORS.accentRed;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      {/* Left mirrored half */}
      <Path d="M6 88V44L44 12V88H6Z" fill={fg} />
      {/* Right mirrored half */}
      <Path d="M56 12L94 44V88H56V12Z" fill={fg} />
      {/* Red open threshold (12-unit centered gap) */}
      {variant === 'accent' ? <Rect x="44" y="66" width="12" height="22" fill={red} /> : null}
    </Svg>
  );
}

interface WordmarkProps {
  fontSize?: number;
  color?: string;
}

/**
 * Official KiraBilge wordmark typography:
 * "Kira" in Bold 700, "Bilge" in Regular 400, -3% tracking, one word.
 */
export function KiraBilgeWordmark({ fontSize = 19, color }: WordmarkProps) {
  const { colors } = useTheme();
  const fg = color ?? colors.textPrimary;

  return (
    <Text
      style={{
        fontSize,
        lineHeight: Math.round(fontSize * 1.2),
        letterSpacing: fontSize * -0.03,
        color: fg,
      }}
    >
      <Text style={{ fontWeight: '700' }}>Kira</Text>
      <Text style={{ fontWeight: '400' }}>Bilge</Text>
    </Text>
  );
}

interface LockupProps {
  size?: number;
  fontSize?: number;
  variant?: 'accent' | 'monochrome';
}

export function KiraBilgeLockup({ size = 28, fontSize = 19, variant = 'accent' }: LockupProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <KiraBilgeLogo size={size} variant={variant} />
      <KiraBilgeWordmark fontSize={fontSize} />
    </View>
  );
}
