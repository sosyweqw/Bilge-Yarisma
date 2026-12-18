import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { triggerLightHaptic } from '@/utils/haptics';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  tone?: 'default' | 'elevated' | 'accent' | 'warning' | 'danger';
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  padded = true,
  tone = 'default',
}: CardProps) {
  const { colors, radius, spacing } = useTheme();

  const backgroundColor =
    tone === 'elevated'
      ? colors.surfaceElevated
      : tone === 'accent'
      ? colors.accentSoft
      : tone === 'warning'
      ? colors.warningSoft
      : tone === 'danger'
      ? colors.dangerSoft
      : colors.surface;

  const borderColor =
    tone === 'accent'
      ? colors.accentBorder
      : tone === 'warning'
      ? colors.warningBorder
      : tone === 'danger'
      ? colors.dangerBorder
      : colors.border;

  const baseStyle: ViewStyle = {
    backgroundColor,
    borderColor,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: padded ? spacing.lg : 0,
  };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={() => {
          triggerLightHaptic();
          onPress();
        }}
        style={({ pressed }) => [
          baseStyle,
          pressed && { backgroundColor: colors.surfacePressed },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[baseStyle, style]}>{children}</View>;
}

export const cardStyles = StyleSheet.create({
  divider: {
    height: 1,
    width: '100%',
  },
});
