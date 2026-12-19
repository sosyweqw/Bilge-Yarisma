import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import {
  DisclaimerBanner,
  GroupedList,
  HairlineDivider,
  ListRow,
  SectionHeader,
} from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { motion } from '@/theme/tokens';
import { DOCUMENT_TEMPLATES } from '@/utils/petitionTemplates';
import { ROLE_CONFIGS } from '@/utils/roleConfig';
import { triggerLightHaptic } from '@/utils/haptics';

export function DocumentsHubScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius, sizes } = useTheme();
  const userRole = useAppStore((s) => s.userRole);
  const setPendingDraftPreset = useAppStore((s) => s.setPendingDraftPreset);
  const contractCount = useHistoryStore((s) => s.contractAnalyses.length);
  const calcCount = useHistoryStore((s) => s.calculations.length);
  const docCount = useHistoryStore((s) => s.documents.length);

  const roleConfig = ROLE_CONFIGS[userRole];
  const orderedTemplates = roleConfig.templateOrder
    .map((id) => DOCUMENT_TEMPLATES.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const featuredIsContracts = roleConfig.featuredTool === 'contracts';

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar title="Belgeler" subtitle={roleConfig.documentsSubtitle} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: sizes.tabBarBottomClearance + Math.max(insets.bottom, 0) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Role-aware Featured Highlight Card */}
        <Animated.View entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              triggerLightHaptic();
              router.push(featuredIsContracts ? '/contracts' : '/calculator');
            }}
            style={({ pressed }) => [
              styles.featuredCard,
              {
                backgroundColor: pressed ? colors.surfacePressed : colors.accentSoft,
                borderColor: colors.accentBorder,
                borderRadius: radius.lg,
              },
            ]}
          >
            <View
              style={[
                styles.featuredIcon,
                { backgroundColor: colors.accent, borderRadius: radius.md },
              ]}
            >
              <Feather
                name={featuredIsContracts ? 'file-text' : 'percent'}
                size={20}
                color={colors.textInverse}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                {roleConfig.featuredTitle}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3 }]}>
                {roleConfig.featuredSubtitle} · {featuredIsContracts ? contractCount : calcCount} kayıt
              </Text>
            </View>
            <Feather name="arrow-up-right" size={18} color={colors.accentInk} />
          </Pressable>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(45).duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
          style={{ marginTop: 26 }}
        >
          <SectionHeader title="Araçlar" />
          <GroupedList>
            <ListRow
              icon={featuredIsContracts ? 'percent' : 'file-text'}
              title={featuredIsContracts ? 'Kira Artışı Hesaplayıcı' : 'Sözleşme Analizi'}
              subtitle={
                featuredIsContracts
                  ? `TBK m. 344 kapsamında yasal üst sınır · ${calcCount} kayıt`
                  : `PDF, görsel veya metinde riskli madde taraması · ${contractCount} kayıt`
              }
              onPress={() => {
                triggerLightHaptic();
                router.push(featuredIsContracts ? '/calculator' : '/contracts');
              }}
            />
            <HairlineDivider inset={62} />
            <ListRow
              icon="edit-3"
              title="Belge Oluşturucu"
              subtitle={`Düzenlenebilir ihtar ve talep taslakları · ${docCount} taslak`}
              onPress={() => {
                triggerLightHaptic();
                router.push('/documents/generator');
              }}
            />
          </GroupedList>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(85).duration(motion.slowMs).easing(Easing.out(Easing.cubic))}
          style={{ marginTop: 26 }}
        >
          <SectionHeader title={`${roleConfig.modeBadge} için öne çıkan şablonlar`} />
          <GroupedList>
            {orderedTemplates.map((tpl, idx) => (
              <React.Fragment key={tpl.id}>
                {idx > 0 ? <HairlineDivider inset={14} /> : null}
                <ListRow
                  title={tpl.title}
                  subtitle={tpl.legalBasis}
                  onPress={() => {
                    triggerLightHaptic();
                    setPendingDraftPreset({ templateId: tpl.id, fields: {} });
                    router.push('/documents/generator');
                  }}
                />
              </React.Fragment>
            ))}
          </GroupedList>
        </Animated.View>

        <View style={{ marginTop: 26 }}>
          <DisclaimerBanner />
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  featuredCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  featuredIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
