import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { HakbilLockup } from '@/components/ui/HakbilLogo';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { BRAND, openSupportEmail } from '@/constants/brand';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

interface NavEntry {
  key: string;
  label: string;
  icon: FeatherName;
  href: '/(tabs)/assistant' | '/(tabs)/history' | '/(tabs)/law' | '/(tabs)/documents' | '/(tabs)/settings';
  match: (path: string) => boolean;
}

const NAV_ITEMS: NavEntry[] = [
  {
    key: 'new',
    label: 'Yeni sohbet',
    icon: 'edit-3',
    href: '/(tabs)/assistant',
    match: () => false,
  },
  {
    key: 'history',
    label: 'Sohbet geçmişi',
    icon: 'clock',
    href: '/(tabs)/history',
    match: (p) => p.includes('/history'),
  },
  {
    key: 'law',
    label: 'Hukuk alanları',
    icon: 'grid',
    href: '/(tabs)/law',
    match: (p) => p.includes('/law'),
  },
  {
    key: 'documents',
    label: 'Keşfet',
    icon: 'compass',
    href: '/(tabs)/documents',
    match: (p) =>
      p.includes('/documents') || p.includes('/contracts') || p.includes('/calculator'),
  },
  {
    key: 'settings',
    label: 'Ayarlar',
    icon: 'settings',
    href: '/(tabs)/settings',
    match: (p) => p.includes('/settings'),
  },
];

interface DesktopSidebarProps {
  width?: number;
}

export function DesktopSidebar({ width = 208 }: DesktopSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, typography, radius, isDark } = useTheme();
  const setTheme = useAppStore((s) => s.setTheme);
  const activeDomainId = useAppStore((s) => s.activeDomainId);
  const startNewConversation = useHistoryStore((s) => s.startNewConversation);

  return (
    <View
      style={[
        styles.sidebar,
        {
          width,
          backgroundColor: colors.tabBarBg,
          borderRightColor: colors.tabBarBorder,
        },
      ]}
    >
      {/* Top logo returning to ultra-minimal Home */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="KiraBilge Ana Sayfa"
        onPress={() => {
          triggerLightHaptic();
          router.replace('/(tabs)');
        }}
        style={styles.brandHeader}
      >
        <HakbilLockup size={22} fontSize={15.5} />
      </Pressable>

      {/* Exact 5 minimalist links */}
      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);

          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => {
                triggerSelectionHaptic();
                if (item.key === 'new') {
                  startNewConversation(activeDomainId);
                }
                router.replace(item.href);
              }}
              style={({ pressed }) => [
                styles.navItem,
                {
                  backgroundColor: active
                    ? colors.surface
                    : pressed
                    ? colors.surfacePressed
                    : 'transparent',
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Feather
                name={item.icon}
                size={15}
                color={active ? colors.accentInk : colors.textSecondary}
              />
              <Text
                numberOfLines={1}
                style={[
                  typography.captionMedium,
                  {
                    color: active ? colors.textPrimary : colors.textSecondary,
                    fontWeight: active ? '600' : '400',
                    fontSize: 13.5,
                    flex: 1,
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Minimal footer */}
      <View style={[styles.footer, { borderTopColor: colors.borderSubtle }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
          onPress={() => {
            triggerLightHaptic();
            setTheme(isDark ? 'light' : 'dark');
          }}
          style={({ pressed }) => [
            styles.footerRow,
            {
              backgroundColor: pressed ? colors.surfacePressed : 'transparent',
              borderRadius: radius.sm,
            },
          ]}
        >
          <Feather name={isDark ? 'sun' : 'moon'} size={13.5} color={colors.textTertiary} />
          <Text numberOfLines={1} style={[typography.micro, { color: colors.textTertiary }]}>
            {isDark ? 'Açık tema' : 'Koyu tema'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`İletişim: ${BRAND.email}`}
          onPress={() => openSupportEmail('KiraBilge İletişim')}
          style={({ pressed }) => [
            styles.footerRow,
            {
              backgroundColor: pressed ? colors.surfacePressed : 'transparent',
              borderRadius: radius.sm,
            },
          ]}
        >
          <Feather name="mail" size={13.5} color={colors.textTertiary} />
          <Text numberOfLines={1} style={[typography.micro, { color: colors.textTertiary, flex: 1 }]}>
            {BRAND.email}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    height: '100%',
    borderRightWidth: 1,
    paddingHorizontal: 10,
    paddingTop: 20,
    paddingBottom: 14,
    justifyContent: 'space-between',
    flexShrink: 0,
  },
  brandHeader: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 20,
  },
  navList: {
    flex: 1,
    gap: 2,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    height: 38,
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    minHeight: 32,
  },
});
