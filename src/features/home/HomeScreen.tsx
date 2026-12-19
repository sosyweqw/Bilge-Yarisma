import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { KiraBilgeLogo } from '@/components/ui/KiraBilgeLogo';
import { RoleTransitionOverlay } from '@/components/ui/RoleTransitionOverlay';
import {
  DisclaimerBanner,
  GroupedList,
  HairlineDivider,
  ListRow,
  SectionHeader,
} from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useHealthCheckMutation } from '@/hooks/useQueries';
import { motion } from '@/theme/tokens';
import { PREVIEW_DEFAULT_TUFE_RATE } from '@/utils/rentCalculator';
import { ROLE_CONFIGS } from '@/utils/roleConfig';
import { UserRole } from '@/types';
import { formatCurrencyTRY, formatDateTimeTR } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';

export function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius, sizes, isDark } = useTheme();
  const userRole = useAppStore((s) => s.userRole);
  const setUserRole = useAppStore((s) => s.setUserRole);
  const userCity = useAppStore((s) => s.userCity);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);
  const setTheme = useAppStore((s) => s.setTheme);
  const user = useAuthStore((s) => s.user);
  const roleConfig = ROLE_CONFIGS[userRole];

  const contractAnalyses = useHistoryStore((s) => s.contractAnalyses);
  const calculations = useHistoryStore((s) => s.calculations);
  const conversations = useHistoryStore((s) => s.conversations);
  const documents = useHistoryStore((s) => s.documents);

  const healthMutation = useHealthCheckMutation();
  const [question, setQuestion] = useState('');
  const [quickRentText, setQuickRentText] = useState('20000');
  const [focused, setFocused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<UserRole | null>(null);

  const handleQuickRoleCycle = () => {
    const order: UserRole[] = ['kiraci', 'ev_sahibi', 'sozlesme_oncesi'];
    const next = order[(order.indexOf(userRole) + 1) % order.length];
    triggerSelectionHaptic();
    setUserRole(next);
    setSwitchingRole(next);
  };

  const greetingName = useMemo(() => {
    if (!user?.email) return null;
    const raw = user.email.split('@')[0] ?? '';
    const cleaned = raw.replace(/[._-]/g, ' ').trim();
    if (!cleaned) return null;
    return cleaned.charAt(0).toLocaleUpperCase('tr-TR') + cleaned.slice(1);
  }, [user?.email]);

  const quickRentVal = useMemo(() => {
    const cleaned = Number(quickRentText.replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, ''));
    return Number.isFinite(cleaned) && cleaned > 0 ? cleaned : 0;
  }, [quickRentText]);

  const quickMaxRent = Math.round(quickRentVal * (1 + PREVIEW_DEFAULT_TUFE_RATE / 100));

  const handleAsk = (text?: string) => {
    const clean = (text ?? question).trim();
    if (!clean) return;
    triggerLightHaptic();
    setQuestion('');
    setPendingQuestion(clean);
    router.push('/(tabs)/assistant');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await healthMutation.mutateAsync();
    } catch {
      // Reflected in store
    } finally {
      setRefreshing(false);
    }
  };

  const recentItems = [
    ...contractAnalyses.slice(0, 2).map((a) => ({
      id: a.id,
      icon: 'file-text' as const,
      title: a.fileName,
      subtitle: `Sözleşme kontrolü · ${a.risks.length} riskli madde · ${formatDateTimeTR(a.createdAt)}`,
      onPress: () => router.push('/contracts'),
    })),
    ...calculations.slice(0, 2).map((c) => ({
      id: c.id,
      icon: 'percent' as const,
      title: `${formatCurrencyTRY(c.currentRent)} → ${formatCurrencyTRY(c.maxLegalRent)}`,
      subtitle: `Kira hesabı · %${c.appliedLimitPercent.toFixed(2).replace('.', ',')} · ${formatDateTimeTR(c.createdAt)}`,
      onPress: () => router.push('/calculator'),
    })),
    ...documents.slice(0, 1).map((d) => ({
      id: d.id,
      icon: 'edit-3' as const,
      title: d.title,
      subtitle: `Yazı taslağı · ${formatDateTimeTR(d.createdAt)}`,
      onPress: () => router.push('/documents/generator'),
    })),
    ...conversations.slice(0, 1).map((conv) => ({
      id: conv.id,
      icon: 'message-square' as const,
      title: conv.title,
      subtitle: `Soru · ${formatDateTimeTR(conv.updatedAt)}`,
      onPress: () => router.push('/(tabs)/assistant'),
    })),
  ].slice(0, 4);

  const initials = user?.email ? user.email.slice(0, 1).toUpperCase() : null;

  return (
    <ScreenShell edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: sizes.tabBarBottomClearance + Math.max(insets.bottom, 0) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accentInk}
            />
          }
        >
          {/* Friendly Top Bar */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <KiraBilgeLogo size={26} />
              <Text
                style={{
                  color: colors.textPrimary,
                  marginLeft: 9,
                  fontSize: 19,
                  lineHeight: 23,
                  letterSpacing: -0.57,
                }}
              >
                <Text style={{ fontWeight: '700' }}>Kira</Text>
                <Text style={{ fontWeight: '400' }}>Bilge</Text>
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
                onPress={() => {
                  triggerLightHaptic();
                  setTheme(isDark ? 'light' : 'dark');
                }}
                style={({ pressed }) => [
                  styles.iconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Feather name={isDark ? 'sun' : 'moon'} size={15} color={colors.textSecondary} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={user ? 'Hesabım' : 'Giriş yap'}
                onPress={() => {
                  triggerLightHaptic();
                  if (user) router.push('/(tabs)/settings');
                  else router.push({ pathname: '/auth', params: { mode: 'login' } });
                }}
                style={({ pressed }) => [
                  styles.iconCircle,
                  {
                    backgroundColor: user ? colors.accentSoft : colors.surface,
                    borderColor: user ? colors.accentBorder : colors.border,
                    borderRadius: radius.full,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                {initials ? (
                  <Text style={[typography.captionMedium, { color: colors.accentInk, fontSize: 13 }]}>
                    {initials}
                  </Text>
                ) : (
                  <Feather name="user" size={16} color={colors.textSecondary} />
                )}
              </Pressable>
            </View>
          </View>

          {/* Warm Human Greeting + Quick Role Mode Switcher */}
          <Animated.View
            entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
            style={styles.hero}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Görünüm: ${roleConfig.modeBadge}. Değiştirmek için dokunun.`}
              onPress={handleQuickRoleCycle}
              style={({ pressed }) => [
                styles.roleBadgeBtn,
                {
                  backgroundColor: colors.accentSoft,
                  borderColor: colors.accentBorder,
                  borderRadius: radius.full,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Feather name={roleConfig.optionIcon} size={12} color={colors.accentInk} />
              <Text style={[typography.micro, { color: colors.accentInk, fontWeight: '600' }]}>
                {roleConfig.modeBadge} · {userCity}
              </Text>
              <Feather name="refresh-cw" size={11} color={colors.accentInk} />
            </Pressable>

            <Text style={[typography.display, { color: colors.textPrimary, marginTop: 10 }]}>
              {greetingName ? `Merhaba ${greetingName}` : roleConfig.homeGreetingFallback}
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
              {roleConfig.homeSubtitle}
            </Text>
          </Animated.View>

          {/* Frictionless Question Composer */}
          <Animated.View
            entering={FadeInDown.delay(35).duration(motion.slowMs).easing(Easing.out(Easing.cubic))}
            style={[
              styles.composer,
              {
                backgroundColor: colors.surface,
                borderColor: focused ? colors.accentInk : colors.border,
                borderRadius: radius.lg,
              },
            ]}
          >
            <TextInput
              value={question}
              onChangeText={setQuestion}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={roleConfig.composerPlaceholder}
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={800}
              style={[styles.input, { color: colors.textPrimary }]}
              accessibilityLabel="Sorunuzu yazın"
              onKeyPress={(e) => {
                if (Platform.OS === 'web') {
                  const ne = e.nativeEvent as { key?: string; shiftKey?: boolean };
                  if (ne.key === 'Enter' && !ne.shiftKey && question.trim()) {
                    e.preventDefault();
                    handleAsk();
                  }
                }
              }}
            />
            <View style={[styles.composerFooter, { borderTopColor: colors.borderSubtle }]}>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                Yanıtlar Türk Borçlar Kanunu’na göredir
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Soruyu gönder"
                onPress={() => handleAsk()}
                disabled={!question.trim()}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    backgroundColor: question.trim() ? colors.accent : colors.surfaceElevated,
                    borderRadius: radius.sm,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.captionMedium,
                    { color: question.trim() ? colors.textInverse : colors.textTertiary },
                  ]}
                >
                  Sor
                </Text>
                <Feather
                  name="arrow-right"
                  size={14}
                  color={question.trim() ? colors.textInverse : colors.textTertiary}
                  style={{ marginLeft: 4 }}
                />
              </Pressable>
            </View>
          </Animated.View>

          {/* 1-Tap Role-Specific Question Shortcuts */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipStrip}
          >
            {roleConfig.topicChips.map((chip) => (
              <Pressable
                key={chip.label}
                accessibilityRole="button"
                onPress={() => handleAsk(chip.question)}
                style={({ pressed }) => [
                  styles.topicChip,
                  {
                    backgroundColor: pressed ? colors.surfacePressed : colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                  {chip.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Instant Mini Rent Check Widget */}
          <Animated.View
            entering={FadeInDown.delay(70).duration(motion.slowMs).easing(Easing.out(Easing.cubic))}
            style={[
              styles.quickCalcCard,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
                borderRadius: radius.lg,
              },
            ]}
          >
            <View style={styles.quickCalcTop}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {roleConfig.quickCalcTitle}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  {roleConfig.quickCalcSubtitle}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  triggerLightHaptic();
                  router.push('/calculator');
                }}
                hitSlop={8}
              >
                <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                  Detaylı aç
                </Text>
              </Pressable>
            </View>

            <View style={styles.quickCalcRow}>
              <View
                style={[
                  styles.quickInputWrap,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <TextInput
                  value={quickRentText}
                  onChangeText={setQuickRentText}
                  keyboardType="numeric"
                  placeholder="20000"
                  placeholderTextColor={colors.textTertiary}
                  accessibilityLabel="Mevcut aylık kira"
                  style={[styles.quickInput, { color: colors.textPrimary }]}
                />
                <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>₺</Text>
              </View>
              <Feather name="arrow-right" size={16} color={colors.accentInk} />
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  triggerLightHaptic();
                  router.push('/calculator');
                }}
                style={[
                  styles.quickResultBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.accentBorder,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text style={[typography.micro, { color: colors.textTertiary }]}>
                  {roleConfig.quickCalcResultLabel}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[typography.mono, { color: colors.accentInk, fontSize: 15, marginTop: 1 }]}
                >
                  {quickRentVal > 0 ? formatCurrencyTRY(quickMaxRent) : '—'}
                </Text>
              </Pressable>
            </View>
          </Animated.View>

          {/* Role-Prioritized Tools List */}
          <View style={styles.section}>
            <SectionHeader title="Öne çıkan araçlarınız" />
            <GroupedList>
              {roleConfig.toolsOrder.map((tool, idx) => (
                <React.Fragment key={tool.id}>
                  {idx > 0 ? <HairlineDivider inset={62} /> : null}
                  <ListRow
                    icon={tool.icon}
                    iconTone={idx === 0 ? 'accent' : 'default'}
                    title={tool.title}
                    subtitle={tool.subtitle}
                    onPress={() => {
                      triggerLightHaptic();
                      router.push(tool.route);
                    }}
                  />
                </React.Fragment>
              ))}
            </GroupedList>
          </View>

          {/* Recent Activity */}
          {recentItems.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Son işlemleriniz"
                actionLabel="Tümünü gör"
                onActionPress={() => router.push('/(tabs)/history')}
              />
              <GroupedList>
                {recentItems.map((item, idx) => (
                  <React.Fragment key={item.id}>
                    {idx > 0 ? <HairlineDivider inset={62} /> : null}
                    <ListRow
                      icon={item.icon}
                      title={item.title}
                      subtitle={item.subtitle}
                      onPress={() => {
                        triggerLightHaptic();
                        item.onPress();
                      }}
                    />
                  </React.Fragment>
                ))}
              </GroupedList>
            </View>
          ) : null}

          <View style={{ marginTop: 26 }}>
            <DisclaimerBanner />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <RoleTransitionOverlay
        visible={switchingRole !== null}
        role={switchingRole ?? userRole}
        durationMs={1900}
        onComplete={() => setSwitchingRole(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginBottom: 16,
  },
  roleBadgeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  composer: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 11,
  },
  input: {
    minHeight: 58,
    fontSize: 15,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  composerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    minHeight: 36,
  },
  chipStrip: {
    gap: 8,
    marginTop: 12,
    paddingRight: 8,
  },
  topicChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickCalcCard: {
    marginTop: 22,
    borderWidth: 1,
    padding: 15,
    gap: 13,
  },
  quickCalcTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickCalcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 48,
  },
  quickInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  quickResultBox: {
    flex: 1.15,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 48,
    justifyContent: 'center',
  },
  section: {
    marginTop: 24,
  },
});
