import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '@/hooks/useTheme';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({ title, actionLabel, onActionPress }: SectionHeaderProps) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[typography.h3, { color: colors.textPrimary }]}>{title}</Text>
      {actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          onPress={onActionPress}
          style={styles.action}
          hitSlop={8}
        >
          <Text style={[typography.bodySmMedium, { color: colors.accent }]}>{actionLabel}</Text>
          <Feather name="chevron-right" size={14} color={colors.accent} style={{ marginLeft: 2 }} />
        </Pressable>
      ) : null}
    </View>
  );
}

interface EmptyStateProps {
  icon: React.ComponentProps<typeof Feather>['name'];
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const { colors, typography } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <View
        style={[
          styles.emptyIcon,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
        ]}
      >
        <Feather name={icon} size={22} color={colors.textSecondary} />
      </View>
      <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 12, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text
        style={[
          typography.bodySm,
          { color: colors.textSecondary, marginTop: 6, textAlign: 'center', maxWidth: 320 },
        ]}
      >
        {description}
      </Text>
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </View>
  );
}

interface StatusIndicatorProps {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral';
}

export function StatusIndicator({ label, tone }: StatusIndicatorProps) {
  const { colors, typography } = useTheme();
  const color =
    tone === 'success'
      ? colors.success
      : tone === 'warning'
      ? colors.warning
      : tone === 'danger'
      ? colors.danger
      : colors.textSecondary;

  return (
    <View style={styles.statusRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[typography.captionMedium, { color }]}>{label}</Text>
    </View>
  );
}

interface DisclaimerBannerProps {
  text?: string;
}

export function DisclaimerBanner({ text }: DisclaimerBannerProps) {
  const { colors, typography, radius } = useTheme();
  return (
    <View
      style={[
        styles.disclaimer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
      ]}
    >
      <Feather name="info" size={14} color={colors.textTertiary} style={{ marginTop: 2, marginRight: 8 }} />
      <Text style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}>
        {text ??
          'KiraBilge bir avukat değildir ve hukuki danışmanlık vermez. Genel bilgilendirme amaçlıdır; önemli kararlar öncesinde bir avukata veya baro adli yardım bürosuna danışınız.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
  },
  empty: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
