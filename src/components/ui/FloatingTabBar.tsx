import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { motion } from '@/theme/tokens';
import { triggerSelectionHaptic } from '@/utils/haptics';

const ICON_MAP: Record<string, React.ComponentProps<typeof Feather>['name']> = {
  index: 'home',
  assistant: 'message-square',
  documents: 'file-text',
  history: 'clock',
  settings: 'sliders',
};

const LABEL_MAP: Record<string, string> = {
  index: 'Ana Sayfa',
  assistant: 'Asistan',
  documents: 'Belgeler',
  history: 'Geçmiş',
  settings: 'Ayarlar',
};

const BAR_HORIZONTAL_PADDING = 6;

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, radius, sizes, shadows, isDark } = useTheme();
  const [innerWidth, setInnerWidth] = useState(0);

  const count = state.routes.length;
  const tabWidth = innerWidth > 0 ? innerWidth / count : 0;

  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (tabWidth > 0) {
      indicatorX.value = withTiming(state.index * tabWidth, {
        duration: motion.normalMs,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [state.index, tabWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
    width: tabWidth,
  }));

  const onLayoutInner = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w !== innerWidth) {
      setInnerWidth(w);
      indicatorX.value = state.index * (w / count);
    }
  };

  const bottomOffset = Math.max(insets.bottom, 12);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerOverlay,
        {
          bottom: bottomOffset,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          shadows.floating,
          {
            backgroundColor: colors.tabBarBg,
            borderColor: colors.tabBarBorder,
            borderRadius: radius.floatingBar,
            maxWidth: Platform.OS === 'web' ? sizes.contentMaxWidth - 28 : undefined,
            shadowOpacity: isDark ? 0.44 : 0.12,
          },
        ]}
      >
        <View style={styles.inner} onLayout={onLayoutInner}>
          {tabWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.indicatorWrap, indicatorStyle]}
            >
              <View
                style={[
                  styles.indicatorPill,
                  {
                    backgroundColor: colors.tabBarActiveBg,
                    borderColor: colors.accentBorder,
                    borderRadius: radius.floatingBar - 6,
                  },
                ]}
              />
            </Animated.View>
          ) : null}

          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const { options } = descriptors[route.key];
            const label = LABEL_MAP[route.name] ?? options.title ?? route.name;
            const iconName = ICON_MAP[route.name] ?? 'circle';
            const labelColor = isFocused ? colors.textPrimary : colors.textTertiary;
            const iconColor = isFocused ? colors.accentInk : colors.textTertiary;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                triggerSelectionHaptic();
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => [
                  styles.tab,
                  { opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <Feather name={iconName} size={19} color={iconColor} />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: labelColor,
                      fontWeight: isFocused ? '600' : '500',
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerOverlay: {
    position: 'absolute',
    left: 14,
    right: 14,
    alignItems: 'center',
    zIndex: 50,
  },
  bar: {
    width: '100%',
    height: 64,
    borderWidth: 1,
    paddingHorizontal: BAR_HORIZONTAL_PADDING,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  inner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  indicatorWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 2,
  },
  indicatorPill: {
    flex: 1,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    zIndex: 2,
  },
  label: {
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: -0.1,
  },
});
