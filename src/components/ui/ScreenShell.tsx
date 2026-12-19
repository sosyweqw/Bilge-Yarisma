import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';

interface ScreenShellProps {
  children: React.ReactNode;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
  maxWidth?: number;
}

export function ScreenShell({ children, edges = ['top'], maxWidth }: ScreenShellProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.outer,
        {
          backgroundColor: colors.bg,
        },
      ]}
    >
      <View
        style={[
          styles.inner,
          maxWidth ? { maxWidth, alignSelf: 'center' } : undefined,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
  },
  inner: {
    flex: 1,
    width: '100%',
    overflow: 'hidden',
  },
});
