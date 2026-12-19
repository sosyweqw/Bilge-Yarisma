import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { KiraBilgeLogo } from '@/components/ui/KiraBilgeLogo';
import { useTheme } from '@/hooks/useTheme';
import { ROLE_CONFIGS } from '@/utils/roleConfig';
import { UserRole } from '@/types';
import { triggerSuccessHaptic } from '@/utils/haptics';

interface RoleTransitionOverlayProps {
  visible: boolean;
  role: UserRole;
  durationMs?: number;
  onComplete: () => void;
}

export function RoleTransitionOverlay({
  visible,
  role,
  durationMs = 2050,
  onComplete,
}: RoleTransitionOverlayProps) {
  const { colors, typography, radius } = useTheme();
  const config = ROLE_CONFIGS[role];
  const [activeStep, setActiveStep] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      setActiveStep(0);
      progress.value = 0;
      return;
    }

    setActiveStep(0);
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: durationMs - 180,
      easing: Easing.out(Easing.cubic),
    });

    const t1 = setTimeout(() => setActiveStep(1), Math.round(durationMs * 0.3));
    const t2 = setTimeout(() => setActiveStep(2), Math.round(durationMs * 0.6));
    const t3 = setTimeout(() => {
      setActiveStep(3);
      triggerSuccessHaptic();
    }, Math.round(durationMs * 0.86));
    const done = setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(done);
    };
  }, [visible, role, durationMs, onComplete, progress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent>
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(180)}
        style={[styles.backdrop, { backgroundColor: colors.bg }]}
      >
        <View style={styles.inner}>
          {/* Emblem */}
          <Animated.View
            entering={FadeInDown.duration(260).easing(Easing.out(Easing.cubic))}
            style={[
              styles.emblemWrap,
              {
                backgroundColor: colors.accentSoft,
                borderColor: colors.accentBorder,
                borderRadius: radius.xl,
              },
            ]}
          >
            <KiraBilgeLogo size={42} />
            <View
              style={[
                styles.roleCornerIcon,
                {
                  backgroundColor: colors.accent,
                  borderColor: colors.bg,
                  borderRadius: radius.full,
                },
              ]}
            >
              <Feather name={config.optionIcon} size={13} color={colors.textInverse} />
            </View>
          </Animated.View>

          <Text
            style={[
              typography.captionMedium,
              { color: colors.accentInk, marginTop: 22, letterSpacing: 0.3 },
            ]}
          >
            {config.modeBadge.toLocaleUpperCase('tr-TR')}
          </Text>

          <Text
            style={[
              typography.h1,
              { color: colors.textPrimary, marginTop: 6, textAlign: 'center' },
            ]}
          >
            {config.setupTitle}
          </Text>

          <Text
            style={[
              typography.bodySm,
              {
                color: colors.textSecondary,
                marginTop: 8,
                textAlign: 'center',
                maxWidth: 320,
              },
            ]}
          >
            {config.setupSubtitle}
          </Text>

          {/* Animated Progress Bar */}
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: colors.accent },
                progressStyle,
              ]}
            />
          </View>

          {/* Concrete Changes Checklist */}
          <View
            style={[
              styles.stepsCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.lg,
              },
            ]}
          >
            {config.setupSteps.map((label, idx) => {
              const completed = activeStep > idx;
              const current = activeStep === idx;
              return (
                <View key={label} style={styles.stepRow}>
                  <View
                    style={[
                      styles.stepDot,
                      {
                        backgroundColor: completed
                          ? colors.accent
                          : current
                          ? colors.accentSoft
                          : colors.surfaceElevated,
                        borderColor: completed || current ? colors.accent : colors.borderStrong,
                      },
                    ]}
                  >
                    {completed ? (
                      <Feather name="check" size={12} color={colors.textInverse} />
                    ) : (
                      <View
                        style={[
                          styles.innerDot,
                          {
                            backgroundColor: current ? colors.accentInk : colors.textTertiary,
                          },
                        ]}
                      />
                    )}
                  </View>
                  <Text
                    style={[
                      typography.bodySm,
                      {
                        flex: 1,
                        color: completed || current ? colors.textPrimary : colors.textTertiary,
                        fontWeight: current || completed ? '500' : '400',
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  emblemWrap: {
    width: 82,
    height: 82,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  roleCornerIcon: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 28,
    height: 28,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 24,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  stepsCard: {
    width: '100%',
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 20,
    gap: 13,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
