import React, { useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HakbilLockup } from '@/components/ui/HakbilLogo';
import { DotSphere, SphereState } from '@/components/sphere/DotSphere';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { getLegalDomainById } from '@/constants/legalDomains';
import { LegalDomainId } from '@/types';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';

const QUIET_CATEGORIES: ReadonlyArray<{ id: LegalDomainId; label: string }> = [
  { id: 'is', label: 'İş Hukuku' },
  { id: 'ceza', label: 'Ceza Hukuku' },
  { id: 'aile', label: 'Aile Hukuku' },
  { id: 'tuketici', label: 'Tüketici Hukuku' },
  { id: 'kira', label: 'Kira Hukuku' },
];

export function HomeScreen() {
  const router = useRouter();
  const { colors, typography, radius } = useTheme();
  const { height, isDesktop, isShortHeight, isCompactMobile, pagePaddingX } = useResponsive();

  const activeDomainId = useAppStore((s) => s.activeDomainId);
  const setActiveDomain = useAppStore((s) => s.setActiveDomain);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);
  const user = useAuthStore((s) => s.user);

  const [question, setQuestion] = useState('');
  const [focused, setFocused] = useState(false);
  const [sphereState, setSphereState] = useState<SphereState>('idle');
  const [pulseKey, setPulseKey] = useState(0);
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeDomain = getLegalDomainById(activeDomainId);
  const hasText = question.trim().length > 0;
  const initials = user?.email ? user.email.slice(0, 1).toUpperCase() : null;

  const sphereSize = useMemo(() => {
    if (isDesktop) {
      return Math.round(Math.max(220, Math.min(316, height * 0.36)));
    }
    if (isShortHeight) return 140;
    if (isCompactMobile) return 168;
    return Math.round(Math.max(180, Math.min(244, height * 0.28)));
  }, [height, isCompactMobile, isDesktop, isShortHeight]);

  const handleOpenProfile = () => {
    triggerLightHaptic();
    if (user) {
      router.push('/(tabs)/settings');
    } else {
      router.push({ pathname: '/auth', params: { mode: 'login' } });
    }
  };

  const handleSelectCategory = (id: LegalDomainId) => {
    triggerSelectionHaptic();
    setPulseKey((k) => k + 1);
    setActiveDomain(activeDomainId === id ? null : id);
  };

  const handleOpenAssistant = () => {
    triggerLightHaptic();
    router.push('/(tabs)/assistant');
  };

  const handleSubmit = () => {
    const clean = question.trim();
    if (!clean) {
      handleOpenAssistant();
      return;
    }
    if (submitTimerRef.current) {
      clearTimeout(submitTimerRef.current);
    }

    triggerLightHaptic();
    setSphereState('submitting');
    setPulseKey((k) => k + 1);
    setQuestion('');
    setPendingQuestion(clean);

    submitTimerRef.current = setTimeout(() => {
      setSphereState('idle');
      router.push('/(tabs)/assistant');
    }, 240);
  };

  return (
    <ScreenShell edges={['top']}>
      <View
        style={[
          styles.page,
          {
            paddingHorizontal: isDesktop ? 32 : pagePaddingX,
            paddingTop: isDesktop ? 20 : isShortHeight ? 10 : 14,
            paddingBottom: isDesktop ? 28 : isShortHeight ? 12 : 18,
          },
        ]}
      >
        {/* Minimal top bar: logo on mobile/tablet (desktop sidebar already shows it), profile icon on right */}
        <View style={styles.topBar}>
          {isDesktop ? (
            <View />
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="KiraBilge Ana Sayfa"
              onPress={() => {
                triggerSelectionHaptic();
                setActiveDomain(null);
              }}
              hitSlop={8}
            >
              <HakbilLockup size={22} fontSize={15.5} />
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={user ? 'Profil' : 'Giriş yap'}
            onPress={handleOpenProfile}
            hitSlop={8}
            style={({ pressed }) => [
              styles.profileBtn,
              {
                borderColor: user ? colors.accentBorder : colors.border,
                backgroundColor: user ? colors.accentSoft : 'transparent',
                borderRadius: radius.sm,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            {initials ? (
              <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                {initials}
              </Text>
            ) : (
              <Feather name="user" size={16} color={colors.textSecondary} />
            )}
          </Pressable>
        </View>

        {/* Centerpiece: Dotted AI Sphere + Prompt + Question Input */}
        <Animated.View
          entering={FadeIn.duration(360).easing(Easing.out(Easing.cubic))}
          style={styles.center}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="KiraBilge sohbet ekranını aç"
            onPress={handleOpenAssistant}
            style={styles.sphereTap}
          >
            <DotSphere size={sphereSize} state={sphereState} pulseKey={pulseKey} />
          </Pressable>

          <Text
            style={[
              styles.headline,
              {
                color: colors.textPrimary,
                fontSize: isDesktop ? 26 : isShortHeight ? 19 : 22,
                lineHeight: isDesktop ? 32 : isShortHeight ? 24 : 28,
                marginTop: isShortHeight ? 6 : 12,
                marginBottom: activeDomain ? 6 : isShortHeight ? 16 : 22,
              },
            ]}
          >
            Size nasıl yardımcı olabilirim?
          </Text>

          {activeDomain ? (
            <View style={[styles.domainIndicator, { marginBottom: isShortHeight ? 12 : 16 }]}>
              <Text style={[typography.caption, { color: colors.accentInk }]}>
                {activeDomain.name}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Seçili hukuk alanını kaldır"
                onPress={() => {
                  triggerSelectionHaptic();
                  setActiveDomain(null);
                }}
                hitSlop={10}
              >
                <Feather name="x" size={13} color={colors.textSecondary} />
              </Pressable>
            </View>
          ) : null}

          <View
            style={[
              styles.composer,
              {
                maxWidth: isDesktop ? 640 : undefined,
                backgroundColor: colors.surface,
                borderColor: focused ? colors.borderStrong : colors.border,
                borderRadius: 12,
              },
            ]}
          >
            <TextInput
              value={question}
              onChangeText={setQuestion}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Hukuki sorunuzu buraya yazın..."
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={1200}
              accessibilityLabel="Hukuki sorunuzu buraya yazın"
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  minHeight: isDesktop ? 44 : 42,
                  maxHeight: 112,
                },
              ]}
              onKeyPress={(e) => {
                if (Platform.OS === 'web') {
                  const ne = e.nativeEvent as { key?: string; shiftKey?: boolean };
                  if (ne.key === 'Enter' && !ne.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Soruyu gönder"
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.sendBtn,
                {
                  backgroundColor: hasText ? colors.accent : colors.surfaceElevated,
                  borderRadius: 8,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Feather
                name="arrow-up"
                size={17}
                color={hasText ? '#F5F5F5' : colors.textTertiary}
              />
            </Pressable>
          </View>
        </Animated.View>

        {/* Bottom quiet legal category links — ONLY 6 understated links */}
        <View style={styles.bottomLinks}>
          <View style={styles.linksRow}>
            {QUIET_CATEGORIES.map((cat, idx) => {
              const selected = activeDomainId === cat.id;
              return (
                <React.Fragment key={cat.id}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => handleSelectCategory(cat.id)}
                    hitSlop={6}
                    style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
                  >
                    <Text
                      style={[
                        typography.caption,
                        {
                          color: selected ? colors.accentInk : colors.textSecondary,
                          fontWeight: selected ? '600' : '400',
                        },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                  {idx < QUIET_CATEGORIES.length ? (
                    <Text style={[typography.micro, { color: colors.borderStrong }]}>·</Text>
                  ) : null}
                </React.Fragment>
              );
            })}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerLightHaptic();
                router.push('/(tabs)/law');
              }}
              hitSlop={6}
              style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
            >
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                Diğer Hukuk Alanları
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
    flexShrink: 0,
  },
  profileBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 0,
    width: '100%',
    paddingBottom: 12,
  },
  sphereTap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headline: {
    fontWeight: '400',
    letterSpacing: -0.45,
    textAlign: 'center',
  },
  domainIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  composer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 8,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15.5,
    lineHeight: 22,
    paddingTop: 8,
    paddingBottom: 8,
    minWidth: 0,
  },
  sendBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginBottom: 2,
  },
  bottomLinks: {
    flexShrink: 0,
    alignItems: 'center',
    paddingTop: 8,
  },
  linksRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 10,
    rowGap: 6,
    maxWidth: 760,
  },
});
