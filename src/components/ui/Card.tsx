import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@/hooks/useTheme';
import { motion } from '@/theme/tokens';
import { triggerLightHaptic } from '@/utils/haptics';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  tone?: 'default' | 'elevated' | 'accent' | 'warning' | 'danger';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  padded = true,
  tone = 'default',
}: CardProps) {
  const { colors, radius, spacing } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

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
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPressIn={() => {
          scale.value = withTiming(0.986, {
            duration: motion.pressMs,
            easing: Easing.out(Easing.cubic),
          });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, {
            duration: motion.fastMs,
            easing: Easing.out(Easing.cubic),
          });
        }}
        onPress={() => {
          triggerLightHaptic();
          onPress();
        }}
        style={({ pressed }) => [
          baseStyle,
          animatedStyle,
          pressed && { backgroundColor: colors.surfacePressed },
          style,
        ]}
      >
        {children}
      </AnimatedPressable>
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
