import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { triggerLightHaptic } from '@/utils/haptics';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'md' | 'sm';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  fullWidth?: boolean;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  accessibilityLabel,
  fullWidth = false,
}: ButtonProps) {
  const { colors, radius, sizes } = useTheme();
  const isDisabled = disabled || loading;

  const getBg = (pressed: boolean) => {
    if (variant === 'primary') return pressed ? colors.accentHover : colors.accent;
    if (variant === 'danger') return pressed ? colors.accentSoft : colors.dangerSoft;
    if (variant === 'secondary') return pressed ? colors.surfacePressed : colors.surfaceElevated;
    if (variant === 'outline') return pressed ? colors.surfaceElevated : 'transparent';
    return pressed ? colors.surfaceElevated : 'transparent';
  };

  const getBorder = () => {
    if (variant === 'outline') return colors.borderStrong;
    if (variant === 'danger') return colors.dangerBorder;
    if (variant === 'secondary') return colors.border;
    return 'transparent';
  };

  const getTextColor = () => {
    if (variant === 'primary') return colors.textInverse;
    if (variant === 'danger') return colors.danger;
    return colors.textPrimary;
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={() => {
        triggerLightHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: size === 'md' ? sizes.buttonHeight : sizes.buttonHeightSm,
          borderRadius: radius.md,
          backgroundColor: getBg(pressed),
          borderColor: getBorder(),
          borderWidth: variant === 'outline' || variant === 'secondary' || variant === 'danger' ? 1 : 0,
          opacity: isDisabled ? 0.5 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
          paddingHorizontal: size === 'md' ? 18 : 14,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={getTextColor()} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: getTextColor(),
                fontSize: size === 'md' ? 15 : 13,
              },
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 8,
  },
  label: {
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
