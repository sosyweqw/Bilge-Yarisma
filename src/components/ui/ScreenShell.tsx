import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';

interface ScreenShellProps {
  children: React.ReactNode;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
}

/**
 * Responsive screen wrapper.
 * Full-bleed edge-to-edge on Android/iOS phones, cleanly framed centered layout on wide web viewports.
 */
export function ScreenShell({ children, edges = ['top'] }: ScreenShellProps) {
  const { colors, sizes } = useTheme();
  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.outer,
        {
          backgroundColor: Platform.OS === 'web' ? colors.outerBg : colors.bg,
        },
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            backgroundColor: colors.bg,
            maxWidth: Platform.OS === 'web' ? sizes.contentMaxWidth : undefined,
            borderColor: Platform.OS === 'web' ? colors.border : 'transparent',
          },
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
    alignItems: 'center',
  },
  inner: {
    flex: 1,
    width: '100%',
    borderLeftWidth: Platform.OS === 'web' ? 1 : 0,
    borderRightWidth: Platform.OS === 'web' ? 1 : 0,
  },
});
