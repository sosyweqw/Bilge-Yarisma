import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { Easing, FadeInDown, FadeInLeft, FadeInRight } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { KiraBilgeLogo } from '@/components/ui/KiraBilgeLogo';
import { RoleTransitionOverlay } from '@/components/ui/RoleTransitionOverlay';
import { Button } from '@/components/ui/Button';
import { GroupedList, HairlineDivider } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { motion } from '@/theme/tokens';
import { ROLE_CONFIGS, ROLE_ORDER } from '@/utils/roleConfig';
import { UserRole } from '@/types';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

const STEP_LABELS = ['Hoş geldiniz', 'Size özel ayar', 'Kısa hatırlatma'] as const;
const POPULAR_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Diğer'];

export function OnboardingScreen() {
  const router = useRouter();
  const { colors, typography, radius, isDark } = useTheme();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const setUserRole = useAppStore((s) => s.setUserRole);
  const setUserCity = useAppStore((s) => s.setUserCity);
  const setTheme = useAppStore((s) => s.setTheme);

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [selectedRole, setSelectedRole] = useState<UserRole>('kiraci');
  const [city, setCity] = useState('İstanbul');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [isPreparingRole, setIsPreparingRole] = useState(false);

  const activeRoleConfig = ROLE_CONFIGS[selectedRole];

  const handleBack = () => {
    if (step === 0) return;
    triggerLightHaptic();
    setDirection('back');
    setStep((s) => (s === 2 ? 1 : 0));
  };

  const handleNext = () => {
    if (step === 0) {
      triggerLightHaptic();
      setDirection('forward');
      setStep(1);
      return;
    }
    if (step === 1) {
      triggerSelectionHaptic();
      const resolvedCity = city === 'Diğer' ? 'Türkiye' : city;
      setUserRole(selectedRole);
      setUserCity(resolvedCity);
      setIsPreparingRole(true);
    }
  };

  const handleRoleSetupDone = useCallback(() => {
    setIsPreparingRole(false);
    setDirection('forward');
    setStep(2);
  }, []);

  const handleFinish = (destination: '/(tabs)' | '/calculator' | '/contracts' = '/(tabs)') => {
    triggerSuccessHaptic();
    completeOnboarding(selectedRole, city === 'Diğer' ? 'Türkiye' : city);
    router.replace(destination);
  };

  const stepEntering =
    direction === 'forward'
      ? FadeInRight.duration(motion.normalMs).easing(Easing.out(Easing.cubic))
      : FadeInLeft.duration(motion.normalMs).easing(Easing.out(Easing.cubic));

  return (
    <ScreenShell edges={['top', 'bottom']}>
      <View style={styles.root}>
        {/* Top Bar */}
        <View style={[styles.topSection, { borderBottomColor: colors.borderSubtle }]}>
          <View style={styles.topRow}>
            <View style={styles.brandLockup}>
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
            <View style={styles.topActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
                onPress={() => {
                  triggerLightHaptic();
                  setTheme(isDark ? 'light' : 'dark');
                }}
                style={({ pressed }) => [
                  styles.themeBtn,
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
              {step < 2 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    triggerLightHaptic();
                    setDirection('forward');
                    setStep(2);
                  }}
                  hitSlop={8}
                >
                  <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
                    Atla
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={styles.progressMetaRow}>
            <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
              {step + 1} / 3 · {STEP_LABELS[step]}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            {[0, 1, 2].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.progressSegment,
                  { backgroundColor: idx <= step ? colors.accent : colors.borderStrong },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Scrollable Step Body */}
        <ScrollView
          contentContainerStyle={styles.scrollBody}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 0 ? (
            <Animated.View key="step0" entering={stepEntering} style={styles.stepContent}>
              <View
                style={[
                  styles.heroEmblem,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accentBorder,
                    borderRadius: radius.xl,
                  },
                ]}
              >
                <KiraBilgeLogo size={44} />
              </View>

              <Text style={[typography.display, { color: colors.textPrimary, marginTop: 20 }]}>
                Kira konularında yanınızda sade bir rehber.
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary, marginTop: 10 }]}>
                Kira artışı hesaplayın, sözleşmenizdeki riskleri görün, itiraz mektubunuzu
                dakikalar içinde hazırlayın.
              </Text>

              <GroupedList style={{ marginTop: 24 }}>
                {[
                  {
                    icon: 'percent' as const,
                    title: 'Yasal kira artışını hemen öğrenin',
                    desc: 'Eski kiranızı yazın, uygulanabilecek üst sınırı net olarak görün.',
                  },
                  {
                    icon: 'file-text' as const,
                    title: 'Sözleşmenizdeki tuzakları yakalayın',
                    desc: 'İmzalamadan önce riskli maddelerin ne anlama geldiğini sade dille okuyun.',
                  },
                  {
                    icon: 'shield' as const,
                    title: 'Bilgileriniz sizde kalır',
                    desc: 'TC kimlik, IBAN ve telefon numaranız cihazınızda otomatik gizlenir.',
                  },
                ].map((item, idx) => (
                  <React.Fragment key={item.title}>
                    {idx > 0 ? <HairlineDivider inset={62} /> : null}
                    <View style={styles.pointRow}>
                      <View
                        style={[
                          styles.pointIcon,
                          { backgroundColor: colors.accentSoft, borderRadius: radius.sm },
                        ]}
                      >
                        <Feather name={item.icon} size={17} color={colors.accentInk} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            typography.bodyMedium,
                            { color: colors.textPrimary, fontSize: 14.5 },
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textSecondary, marginTop: 3 },
                          ]}
                        >
                          {item.desc}
                        </Text>
                      </View>
                    </View>
                  </React.Fragment>
                ))}
              </GroupedList>
            </Animated.View>
          ) : null}

          {step === 1 ? (
            <Animated.View key="step1" entering={stepEntering} style={styles.stepContent}>
              <Text style={[typography.h1, { color: colors.textPrimary }]}>
                Sizi daha iyi tanıyalım
              </Text>
              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
                Seçiminize göre ana sayfa, sorular ve şablonlar yeniden düzenlenecek.
              </Text>

              <View style={{ gap: 10, marginTop: 20 }}>
                {ROLE_ORDER.map((roleId) => {
                  const config = ROLE_CONFIGS[roleId];
                  const selected = selectedRole === roleId;
                  return (
                    <Pressable
                      key={roleId}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedRole(roleId);
                      }}
                      style={({ pressed }) => [
                        styles.roleCard,
                        {
                          backgroundColor: pressed
                            ? colors.surfacePressed
                            : selected
                            ? colors.accentSoft
                            : colors.surface,
                          borderColor: selected ? colors.accent : colors.border,
                          borderWidth: selected ? 1.5 : 1,
                          borderRadius: radius.lg,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.pointIcon,
                          {
                            backgroundColor: selected ? colors.accent : colors.surfaceElevated,
                            borderRadius: radius.sm,
                          },
                        ]}
                      >
                        <Feather
                          name={config.optionIcon}
                          size={17}
                          color={selected ? colors.textInverse : colors.textSecondary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            typography.bodyMedium,
                            { color: colors.textPrimary, fontSize: 15 },
                          ]}
                        >
                          {config.optionTitle}
                        </Text>
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.textSecondary, marginTop: 2 },
                          ]}
                        >
                          {config.optionSubtitle}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.radioOuter,
                          { borderColor: selected ? colors.accent : colors.borderStrong },
                        ]}
                      >
                        {selected ? (
                          <View style={[styles.radioInner, { backgroundColor: colors.accent }]} />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* Live preview of what will change */}
              <Animated.View
                key={`preview_${selectedRole}`}
                entering={FadeInDown.duration(motion.fastMs)}
                style={[
                  styles.previewBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.accentBorder,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Feather name="sliders" size={14} color={colors.accentInk} />
                <Text style={[typography.caption, { color: colors.textSecondary, flex: 1, lineHeight: 18 }]}>
                  <Text style={{ color: colors.accentInk, fontWeight: '600' }}>
                    {activeRoleConfig.modeBadge}:{' '}
                  </Text>
                  {activeRoleConfig.previewSummary}
                </Text>
              </Animated.View>

              <Text
                style={[
                  typography.captionMedium,
                  { color: colors.textSecondary, marginTop: 20, marginBottom: 10 },
                ]}
              >
                Hangi şehirde yaşıyorsunuz?
              </Text>
              <View style={styles.cityGrid}>
                {POPULAR_CITIES.map((c) => {
                  const active = city === c;
                  return (
                    <Pressable
                      key={c}
                      accessibilityRole="button"
                      onPress={() => {
                        triggerSelectionHaptic();
                        setCity(c);
                      }}
                      style={[
                        styles.cityChip,
                        {
                          backgroundColor: active ? colors.accent : colors.surface,
                          borderColor: active ? colors.accent : colors.border,
                          borderRadius: radius.sm,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.captionMedium,
                          { color: active ? colors.textInverse : colors.textSecondary },
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          ) : null}

          {step === 2 ? (
            <Animated.View key="step2" entering={stepEntering} style={styles.stepContent}>
              {/* Confirmed Role Summary */}
              <View
                style={[
                  styles.roleReadyChip,
                  {
                    backgroundColor: colors.accentSoft,
                    borderColor: colors.accentBorder,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Feather name="check-circle" size={15} color={colors.accentInk} />
                <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                  {activeRoleConfig.modeBadge} · {city === 'Diğer' ? 'Türkiye' : city} hazır
                </Text>
              </View>

              <Text style={[typography.h1, { color: colors.textPrimary, marginTop: 14 }]}>
                Kısa bir hatırlatma
              </Text>
              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
                Başlamadan önce bu bilgiyi onaylayın.
              </Text>

              <View
                style={[
                  styles.legalBlock,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                    marginTop: 20,
                  },
                ]}
              >
                <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                  Genel bilgilendirme amaçlıdır
                </Text>
                <Text
                  style={[
                    typography.bodySm,
                    { color: colors.textSecondary, marginTop: 8, lineHeight: 21 },
                  ]}
                >
                  KiraBilge bir avukat yerine geçmez; size yol göstermek için Türk Borçlar Kanunu’na
                  dayalı anlaşılır özetler ve yazı taslakları sunar. Dava veya icra gibi resmi
                  süreçlerde mutlaka bir avukata danışın.
                </Text>
              </View>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: disclaimerAccepted }}
                onPress={() => {
                  triggerSelectionHaptic();
                  setDisclaimerAccepted((v) => !v);
                }}
                style={[
                  styles.consentRow,
                  {
                    borderColor: disclaimerAccepted ? colors.accent : colors.border,
                    backgroundColor: disclaimerAccepted ? colors.accentSoft : colors.surface,
                    borderRadius: radius.lg,
                  },
                ]}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: disclaimerAccepted ? colors.accent : colors.borderStrong,
                      backgroundColor: disclaimerAccepted ? colors.accent : 'transparent',
                    },
                  ]}
                >
                  {disclaimerAccepted ? (
                    <Feather name="check" size={13} color={colors.textInverse} />
                  ) : null}
                </View>
                <Text style={[typography.bodySmMedium, { color: colors.textPrimary, flex: 1 }]}>
                  Okudum, anladım ve kabul ediyorum.
                </Text>
              </Pressable>

              {disclaimerAccepted ? (
                <Animated.View
                  entering={FadeInDown.duration(motion.fastMs)}
                  style={{ marginTop: 20, gap: 8 }}
                >
                  <Text style={[typography.caption, { color: colors.textTertiary }]}>
                    Doğrudan bir araçla başlamak isterseniz:
                  </Text>
                  <View style={styles.shortcutRow}>
                    <Button
                      title="Kira Hesapla"
                      variant="secondary"
                      size="sm"
                      onPress={() => handleFinish('/calculator')}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Sözleşme Kontrol"
                      variant="secondary"
                      size="sm"
                      onPress={() => handleFinish('/contracts')}
                      style={{ flex: 1 }}
                    />
                  </View>
                </Animated.View>
              ) : null}
            </Animated.View>
          ) : null}
        </ScrollView>

        {/* Pinned Left (Geri) / Right (İleri) Footer Bar */}
        <View
          style={[
            styles.footerBar,
            {
              backgroundColor: colors.bg,
              borderTopColor: colors.borderSubtle,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Geri"
            accessibilityState={{ disabled: step === 0 }}
            disabled={step === 0}
            onPress={handleBack}
            style={({ pressed }) => [
              styles.navBtn,
              styles.backBtn,
              {
                backgroundColor: pressed ? colors.surfacePressed : colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
                opacity: step === 0 ? 0.38 : 1,
              },
            ]}
          >
            <Feather name="arrow-left" size={17} color={colors.textPrimary} />
            <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>Geri</Text>
          </Pressable>

          {step < 2 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="İleri"
              onPress={handleNext}
              style={({ pressed }) => [
                styles.navBtn,
                styles.nextBtn,
                {
                  backgroundColor: pressed ? colors.accentHover : colors.accent,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[typography.bodySmMedium, { color: colors.textInverse, fontWeight: '600' }]}>
                İleri
              </Text>
              <Feather name="arrow-right" size={17} color={colors.textInverse} />
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Başla"
              accessibilityState={{ disabled: !disclaimerAccepted }}
              disabled={!disclaimerAccepted}
              onPress={() => handleFinish('/(tabs)')}
              style={({ pressed }) => [
                styles.navBtn,
                styles.nextBtn,
                {
                  backgroundColor: disclaimerAccepted
                    ? pressed
                      ? colors.accentHover
                      : colors.accent
                    : colors.surfaceElevated,
                  borderRadius: radius.md,
                  opacity: disclaimerAccepted ? 1 : 0.5,
                },
              ]}
            >
              <Text
                style={[
                  typography.bodySmMedium,
                  {
                    color: disclaimerAccepted ? colors.textInverse : colors.textTertiary,
                    fontWeight: '600',
                  },
                ]}
              >
                Başla
              </Text>
              <Feather
                name="check"
                size={17}
                color={disclaimerAccepted ? colors.textInverse : colors.textTertiary}
              />
            </Pressable>
          )}
        </View>
      </View>

      <RoleTransitionOverlay
        visible={isPreparingRole}
        role={selectedRole}
        durationMs={2100}
        onComplete={handleRoleSetupDone}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topSection: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressMetaRow: {
    marginTop: 16,
    marginBottom: 8,
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  scrollBody: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 24,
  },
  stepContent: {
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  heroEmblem: {
    width: 72,
    height: 72,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  pointIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginTop: 14,
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityChip: {
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleReadyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  legalBlock: {
    borderWidth: 1,
    padding: 16,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    padding: 15,
    marginTop: 16,
    minHeight: 56,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: 8,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: 1,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    gap: 8,
    paddingHorizontal: 18,
  },
  backBtn: {
    flex: 1,
    borderWidth: 1,
  },
  nextBtn: {
    flex: 1.35,
  },
});
