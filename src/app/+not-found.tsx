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
        <Text style={[typography.display, { color: colors.textPrimary }]}>404</Text>
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8, textAlign: 'center' }]}>
          Aradığınız ekran bulunamadı.
        </Text>
        <Button
          title="Ana Sayfaya Dön"
          onPress={() => router.replace('/(tabs)')}
          style={{ marginTop: 20 }}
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
