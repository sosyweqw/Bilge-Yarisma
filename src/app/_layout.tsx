import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useTheme } from '@/hooks/useTheme';
import { motion } from '@/theme/tokens';
import { BRAND } from '@/constants/brand';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function RootNavigator() {
  const router = useRouter();
  const segments = useSegments();
  const { colors, isDark } = useTheme();

  const appHydrated = useAppStore((s) => s.hydrated);
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);
  const hydrateApp = useAppStore((s) => s.hydrate);

  const historyHydrated = useHistoryStore((s) => s.hydrated);
  const hydrateHistory = useHistoryStore((s) => s.hydrate);

  const authHydrated = useAuthStore((s) => s.hydrated);
  const hydrateAuth = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrateApp();
    void hydrateHistory();
    void hydrateAuth();
  }, [hydrateApp, hydrateHistory, hydrateAuth]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.title = `${BRAND.name} — ${BRAND.slogan}`;
      document.documentElement.lang = 'tr';
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
      document.body.style.backgroundColor = colors.bg;
      document.documentElement.style.backgroundColor = colors.bg;
    }
  }, [isDark, colors.bg]);

  useEffect(() => {
    if (!appHydrated || !historyHydrated || !authHydrated) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboardingCompleted && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboardingCompleted && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [appHydrated, historyHydrated, authHydrated, onboardingCompleted, segments, router]);

  if (!appHydrated || !historyHydrated || !authHydrated) {
    return (
      <View style={[styles.splash, { backgroundColor: colors.bg }]}>
        <ActivityIndicator size="small" color={colors.accentInk} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
          animationDuration: motion.fastMs,
        }}
      >
        <Stack.Screen name="onboarding" options={{ animation: 'fade', animationDuration: motion.normalMs }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: motion.fastMs }} />
        <Stack.Screen name="auth" />
        <Stack.Screen name="contracts/index" />
        <Stack.Screen name="calculator/index" />
        <Stack.Screen name="documents/generator" />
        <Stack.Screen name="lab/index" />
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
