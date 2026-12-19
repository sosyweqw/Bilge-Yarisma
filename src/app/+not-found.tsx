import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';

export default function NotFoundScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  return (
    <ScreenShell edges={['top', 'bottom']}>
      <View style={styles.wrap}>
        <Text style={[typography.mono, { color: colors.textTertiary, fontSize: 13 }]}>404</Text>
        <Text style={[typography.h1, { color: colors.textPrimary, marginTop: 8 }]}>
          Sayfa bulunamadı
        </Text>
        <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6, textAlign: 'center' }]}>
          Aradığınız ekran mevcut değil.
        </Text>
        <Button
          title="Ana Sayfaya Dön"
          onPress={() => router.replace('/(tabs)')}
          style={{ marginTop: 22 }}
        />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
