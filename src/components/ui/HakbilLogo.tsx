import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

const LOGO_SOURCE = require('@/assets/logo.png');

export const HAKBIL_BRAND_COLORS = {
  black: '#080808',
  white: '#F5F5F5',
  red: '#C1121F',
  darkRed: '#780000',
} as const;

interface LogoProps {
  size?: number;
  variant?: 'accent' | 'monochrome' | 'orb';
  color?: string;
  accentColor?: string;
}

/**
 * KiraBilge logo rendering the official repo asset (`logo.png`).
 * Cropped tightly with a transparent exterior so it sits crisply on both
 * dark (#080808) and light backgrounds without excess white padding.
 */
export function HakbilLogo({ size = 28 }: LogoProps) {
  const { isDark } = useTheme();
  const radius = Math.round(size * 0.22);

  return (
    <View
      style={[
        styles.logoWrap,
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.16)' : 'transparent',
        },
      ]}
    >
      <Image
        source={LOGO_SOURCE}
        style={{ width: size, height: size, borderRadius: radius }}
        resizeMode="contain"
        accessibilityLabel="KiraBilge Logo"
      />
    </View>
  );
}

interface WordmarkProps {
  fontSize?: number;
  color?: string;
}

export function HakbilWordmark({ fontSize = 18, color }: WordmarkProps) {
  const { colors } = useTheme();
  const fg = color ?? colors.textPrimary;

  return (
    <Text
      numberOfLines={1}
      style={{
        fontSize,
        lineHeight: Math.round(fontSize * 1.2),
        letterSpacing: -fontSize * 0.025,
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

export function HakbilLockup({ size = 28, fontSize = 18, variant = 'accent' }: LockupProps) {
  return (
    <View style={styles.lockup}>
      <HakbilLogo size={size} variant={variant} />
      <HakbilWordmark fontSize={fontSize} />
    </View>
  );
}

const styles = StyleSheet.create({
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
