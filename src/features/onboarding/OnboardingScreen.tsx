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
import { HakbilLockup, HakbilLogo } from '@/components/ui/HakbilLogo';
import { RoleTransitionOverlay } from '@/components/ui/RoleTransitionOverlay';
import { Button } from '@/components/ui/Button';
import { GroupedList, HairlineDivider } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import { BRAND } from '@/constants/brand';
import { motion } from '@/theme/tokens';
import { ROLE_CONFIGS, ROLE_ORDER } from '@/utils/roleConfig';
import { UserRole } from '@/types';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

const STEP_LABELS = ['Hoş geldiniz', 'Profil seçimi', 'Onay'] as const;
const POPULAR_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Diğer'];

export function OnboardingScreen() {
  const router = useRouter();
  const { colors, typography, radius, isDark } = useTheme();
  const { isShortHeight, pagePaddingX } = useResponsive();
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
        <View
          style={[
            styles.topSection,
            { paddingHorizontal: pagePaddingX, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.topRow}>
            <HakbilLockup size={26} fontSize={18} />
            <View style={styles.topActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
                onPress={() => {
                  triggerLightHaptic();
                  setTheme(isDark ? 'light' : 'dark');
                }}
                style={[
                  styles.themeBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.sm,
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
          <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 6 }]}>
            {step + 1} / 3 · {STEP_LABELS[step]}
          </Text>
        </View>

        {/* Body */}
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollBody,
            {
              paddingHorizontal: pagePaddingX,
              justifyContent: 'center',
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 0 ? (
            <Animated.View key="step0" entering={stepEntering} style={styles.stepContent}>
              {!isShortHeight ? <HakbilLogo size={48} /> : null}

              <Text
                style={[
                  typography.display,
                  {
                    color: colors.textPrimary,
                    marginTop: isShortHeight ? 0 : 18,
                    fontSize: isShortHeight ? 24 : 28,
                    lineHeight: isShortHeight ? 30 : 34,
                  },
                ]}
              >
                {BRAND.slogan}
              </Text>
              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 8 }]}>
                Türkiye’de 15 temel hukuk alanında sade Türkçe, kaynak odaklı yapay zekâ
                hukuki bilgilendirme platformu.
              </Text>

              <GroupedList style={{ marginTop: isShortHeight ? 14 : 20 }}>
                {[
                  {
                    icon: 'message-square' as const,
                    title: 'Doğrudan genel hukuk asistanı',
                    desc: `${BRAND.modelLabel} destekli merkez asistanla kaynaklı yanıt alın.`,
                  },
                  {
                    icon: 'grid' as const,
                    title: '15 temel hukuk alanı',
                    desc: 'İş, kira, tüketici, ceza, aile, miras, icra ve daha fazlası.',
                  },
                  {
                    icon: 'shield' as const,
                    title: 'Gizlilik ve şeffaflık',
                    desc: 'Doğrulanamayan bilgi kesin gibi sunulmaz; verileriniz maskelenir.',
                  },
                ].map((item, idx) => (
                  <React.Fragment key={item.title}>
                    {idx > 0 ? <HairlineDivider inset={56} /> : null}
                    <View style={[styles.pointRow, isShortHeight && { paddingVertical: 10 }]}>
                      <View
                        style={[
                          styles.pointIcon,
                          { backgroundColor: colors.accentSoft, borderRadius: radius.sm },
                        ]}
                      >
                        <Feather name={item.icon} size={16} color={colors.accentInk} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                          {item.title}
                        </Text>
                        <Text style={[typography.micro, { color: colors.textSecondary, marginTop: 2 }]}>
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
                Size göre düzenleyelim
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                Seçiminiz ana sayfa ve önerileri belirler.
              </Text>

              <View style={{ gap: 8, marginTop: 14 }}>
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
                      style={[
                        styles.roleCard,
                        {
                          backgroundColor: selected ? colors.accentSoft : colors.surface,
                          borderColor: selected ? colors.accent : colors.border,
                          borderWidth: selected ? 1.5 : 1,
                          borderRadius: radius.md,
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
                          size={16}
                          color={selected ? colors.textInverse : colors.textSecondary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                          {config.optionTitle}
                        </Text>
                        <Text numberOfLines={1} style={[typography.micro, { color: colors.textSecondary, marginTop: 1 }]}>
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

              <Text style={[typography.captionMedium, { color: colors.textSecondary, marginTop: 14, marginBottom: 8 }]}>
                Şehir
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
              <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                {activeRoleConfig.modeBadge} · {city === 'Diğer' ? 'Türkiye' : city}
              </Text>
              <Text style={[typography.h1, { color: colors.textPrimary, marginTop: 4 }]}>
                Yasal hatırlatma
              </Text>

              <View
                style={[
                  styles.legalBlock,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    marginTop: 14,
                  },
                ]}
              >
                <Text style={[typography.bodySm, { color: colors.textSecondary, lineHeight: 21 }]}>
                  {BRAND.name} bir avukat yerine geçmez; Türk Borçlar Kanunu ve ilgili mevzuata
                  dayalı anlaşılır özetler ve taslaklar sunar. Dava veya icra süreçlerinde mutlaka
                  bir avukata danışın.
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
                    borderRadius: radius.md,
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
                <Animated.View entering={FadeInDown.duration(motion.fastMs)} style={styles.shortcutRow}>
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
                </Animated.View>
              ) : null}
            </Animated.View>
          ) : null}
        </ScrollView>

        {/* Pinned Left (Geri) / Right (İleri) Bar */}
        <View
          style={[
            styles.footerBar,
            {
              paddingHorizontal: pagePaddingX,
              backgroundColor: colors.bg,
              borderTopColor: colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.footerInner}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Geri"
              accessibilityState={{ disabled: step === 0 }}
              disabled={step === 0}
              onPress={handleBack}
              style={[
                styles.navBtn,
                styles.backBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.sm,
                  opacity: step === 0 ? 0.35 : 1,
                },
              ]}
            >
              <Feather name="arrow-left" size={16} color={colors.textPrimary} />
              <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>Geri</Text>
            </Pressable>

            {step < 2 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="İleri"
                onPress={handleNext}
                style={[
                  styles.navBtn,
                  styles.nextBtn,
                  {
                    backgroundColor: colors.accent,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <Text style={[typography.bodySmMedium, { color: colors.textInverse, fontWeight: '600' }]}>
                  İleri
                </Text>
                <Feather name="arrow-right" size={16} color={colors.textInverse} />
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Başla"
                accessibilityState={{ disabled: !disclaimerAccepted }}
                disabled={!disclaimerAccepted}
                onPress={() => handleFinish('/(tabs)')}
                style={[
                  styles.navBtn,
                  styles.nextBtn,
                  {
                    backgroundColor: disclaimerAccepted ? colors.accent : colors.surfaceElevated,
                    borderRadius: radius.sm,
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
                  size={16}
                  color={disclaimerAccepted ? colors.textInverse : colors.textTertiary}
                />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      <RoleTransitionOverlay
        visible={isPreparingRole}
        role={selectedRole}
        durationMs={1900}
        onComplete={handleRoleSetupDone}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
    minHeight: 0,
  },
  topSection: {
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexShrink: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  scrollBody: {
    flexGrow: 1,
    paddingVertical: 14,
  },
  stepContent: {
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 11,
  },
  pointIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    gap: 11,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  cityChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalBlock: {
    borderWidth: 1,
    padding: 15,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1,
    padding: 13,
    marginTop: 12,
    minHeight: 50,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  footerBar: {
    borderTopWidth: 1,
    paddingTop: 10,
    paddingBottom: 12,
    flexShrink: 0,
  },
  footerInner: {
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    gap: 7,
  },
  backBtn: {
    flex: 1,
    borderWidth: 1,
  },
  nextBtn: {
    flex: 1.35,
  },
});
