import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { triggerSelectionHaptic } from '@/utils/haptics';

const MOBILE_TAB_ORDER = ['index', 'assistant', 'law', 'documents', 'settings'] as const;

const ICON_MAP: Record<string, React.ComponentProps<typeof Feather>['name']> = {
  index: 'home',
  assistant: 'message-square',
  law: 'grid',
  documents: 'compass',
  settings: 'settings',
};

const LABEL_MAP: Record<string, string> = {
  index: 'Ana Sayfa',
  assistant: 'Sohbet',
  law: 'Hukuk',
  documents: 'Keşfet',
  settings: 'Ayarlar',
};

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isDesktop, bottomNavHeight, isCompactMobile } = useResponsive();

  if (isDesktop) return null;

  const bottomPad = Math.max(insets.bottom, 6);
  const visibleRoutes = MOBILE_TAB_ORDER.map((name) =>
    state.routes.find((r) => r.name === name)
  ).filter((r): r is NonNullable<typeof r> => Boolean(r));

  return (
    <View
      style={[
        styles.bar,
        {
          height: bottomNavHeight + bottomPad,
          paddingBottom: bottomPad,
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.tabBarBorder,
        },
      ]}
    >
      {visibleRoutes.map((route) => {
        const routeIdx = state.routes.findIndex((r) => r.key === route.key);
        const isFocused = state.index === routeIdx;
        const { options } = descriptors[route.key];
        const label =
          isCompactMobile && route.name === 'index'
            ? 'Ana'
            : LABEL_MAP[route.name] ?? options.title ?? route.name;
        const iconName = ICON_MAP[route.name] ?? 'circle';
        const tint = isFocused ? colors.accentInk : colors.textTertiary;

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
            accessibilityLabel={LABEL_MAP[route.name] ?? label}
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.65 : 1 }]}
          >
            <View
              style={[
                styles.activeBar,
                { backgroundColor: isFocused ? colors.accent : 'transparent' },
              ]}
            />
            <Feather name={iconName} size={isCompactMobile ? 17 : 18} color={tint} />
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: isFocused ? colors.textPrimary : colors.textTertiary,
                  fontWeight: isFocused ? '600' : '400',
                  fontSize: isCompactMobile ? 9.5 : 10,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    borderTopWidth: 1,
    paddingHorizontal: 4,
    flexShrink: 0,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 0,
    position: 'relative',
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    width: 22,
    height: 1.5,
  },
  label: {
    lineHeight: 12,
    letterSpacing: -0.1,
  },
});
