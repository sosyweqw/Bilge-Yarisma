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
    <View style={styles.sectionRow}>
      <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 15, letterSpacing: -0.2 }]}>
        {title}
      </Text>
      {actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          onPress={onActionPress}
          style={({ pressed }) => [styles.action, { opacity: pressed ? 0.65 : 1 }]}
          hitSlop={8}
        >
          <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
            {actionLabel}
          </Text>
          <Feather name="chevron-right" size={13} color={colors.accentInk} style={{ marginLeft: 2 }} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function GroupedList({ children, style }: { children: React.ReactNode; style?: object }) {
  const { colors, radius } = useTheme();
  return (
    <View
      style={[
        styles.group,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: React.ComponentProps<typeof Feather>['name'];
  iconTone?: 'default' | 'accent' | 'danger' | 'success' | 'warning';
  trailing?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function ListRow({
  title,
  subtitle,
  icon,
  iconTone = 'default',
  trailing,
  showChevron = true,
  onPress,
  accessibilityLabel,
}: ListRowProps) {
  const { colors, typography, radius } = useTheme();

  const iconBg =
    iconTone === 'accent'
      ? colors.accentSoft
      : iconTone === 'danger'
      ? colors.dangerSoft
      : iconTone === 'success'
      ? colors.successSoft
      : iconTone === 'warning'
      ? colors.warningSoft
      : colors.surfaceElevated;

  const iconColor =
    iconTone === 'accent'
      ? colors.accentInk
      : iconTone === 'danger'
      ? colors.danger
      : iconTone === 'success'
      ? colors.success
      : iconTone === 'warning'
      ? colors.warning
      : colors.textSecondary;

  const content = (
    <>
      {icon ? (
        <View style={[styles.iconTile, { backgroundColor: iconBg, borderRadius: radius.sm }]}>
          <Feather name={icon} size={17} color={iconColor} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <Text numberOfLines={1} style={[typography.bodyMedium, { color: colors.textPrimary, fontSize: 14.5 }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
      {showChevron && onPress ? (
        <Feather name="chevron-right" size={16} color={colors.textTertiary} style={{ marginLeft: 4 }} />
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        onPress={onPress}
        style={({ pressed }) => [
          styles.listRow,
          { backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.listRow}>{content}</View>;
}

interface EmptyStateProps {
  icon: React.ComponentProps<typeof Feather>['name'];
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const { colors, typography, radius } = useTheme();
  return (
    <View
      style={[
        styles.empty,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
        },
      ]}
    >
      <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceElevated, borderRadius: radius.md }]}>
        <Feather name={icon} size={22} color={colors.textSecondary} />
      </View>
      <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 14, textAlign: 'center' }]}>
        {title}
      </Text>
      <Text
        style={[
          typography.bodySm,
          { color: colors.textSecondary, marginTop: 6, textAlign: 'center', maxWidth: 280 },
        ]}
      >
        {description}
      </Text>
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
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
    <Text numberOfLines={1} style={[typography.captionMedium, { color }]}>
      {label}
    </Text>
  );
}

interface DisclaimerBannerProps {
  text?: string;
}

export function DisclaimerBanner({ text }: DisclaimerBannerProps) {
  const { colors, typography } = useTheme();
  return (
    <View style={[styles.disclaimer, { borderTopColor: colors.borderSubtle }]}>
      <Text style={[typography.caption, { color: colors.textTertiary, lineHeight: 17.5 }]}>
        {text ??
          'KiraBilge hukuki danışmanlık vermez; içerikler genel bilgilendirme amaçlıdır. Uyuşmazlık durumlarında bir avukata veya baro adli yardım bürosuna başvurun.'}
      </Text>
    </View>
  );
}

export function HairlineDivider({ inset = 0 }: { inset?: number }) {
  const { colors } = useTheme();
  return <View style={[styles.divider, { backgroundColor: colors.borderSubtle, marginLeft: inset }]} />;
}

const styles = StyleSheet.create({
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 28,
  },
  group: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 56,
    gap: 12,
  },
  iconTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  trailing: {
    flexShrink: 0,
    marginLeft: 6,
  },
  empty: {
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: {
    borderTopWidth: 1,
    paddingTop: 14,
  },
  divider: {
    height: 1,
  },
});
