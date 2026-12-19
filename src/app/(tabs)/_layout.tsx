import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { FloatingTabBar } from '@/components/ui/FloatingTabBar';
import { DesktopSidebar } from '@/components/ui/DesktopSidebar';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';

export default function TabLayout() {
  const { colors } = useTheme();
  const { isDesktop, sidebarWidth } = useResponsive();

  return (
    <View style={[styles.shell, { backgroundColor: colors.bg }]}>
      {isDesktop ? <DesktopSidebar width={sidebarWidth} /> : null}
      <View style={styles.main}>
        <Tabs
          tabBar={(props) => <FloatingTabBar {...props} />}
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            sceneStyle: {
              backgroundColor: colors.bg,
            },
          }}
        >
          <Tabs.Screen name="index" options={{ title: 'Ana Sayfa' }} />
          <Tabs.Screen name="assistant" options={{ title: 'Asistan' }} />
          <Tabs.Screen name="law" options={{ title: 'Hukuk Alanları' }} />
          <Tabs.Screen name="documents" options={{ title: 'Keşfet' }} />
          <Tabs.Screen name="history" options={{ title: 'Kaydedilenler' }} />
          <Tabs.Screen name="settings" options={{ title: 'Profil' }} />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  main: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    overflow: 'hidden',
  },
});
