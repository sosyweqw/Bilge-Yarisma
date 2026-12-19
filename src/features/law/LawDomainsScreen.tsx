import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { TextInputField } from '@/components/ui/TextInputField';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import { LEGAL_DOMAINS, LegalDomain } from '@/constants/legalDomains';
import { motion } from '@/theme/tokens';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';

export function LawDomainsScreen() {
  const router = useRouter();
  const { colors, typography, radius } = useTheme();
  const { isDesktop, isTablet, pagePaddingX, isShortHeight } = useResponsive();
  const favoriteDomains = useAppStore((s) => s.favoriteDomains);
  const toggleFavoriteDomain = useAppStore((s) => s.toggleFavoriteDomain);
  const setActiveDomain = useAppStore((s) => s.setActiveDomain);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<LegalDomain['id']>('is');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const isSplit = isDesktop || isTablet;

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return LEGAL_DOMAINS.filter((d) => {
      if (showFavoritesOnly && !favoriteDomains.includes(d.id)) return false;
      if (!q) return true;
      return (
        d.name.toLocaleLowerCase('tr-TR').includes(q) ||
        d.description.toLocaleLowerCase('tr-TR').includes(q) ||
        d.subtopics.some((s) => s.toLocaleLowerCase('tr-TR').includes(q)) ||
        d.laws.some((l) => l.code.toLocaleLowerCase('tr-TR').includes(q))
      );
    });
  }, [favoriteDomains, query, showFavoritesOnly]);

  const selected =
    filtered.find((d) => d.id === selectedId) ?? filtered[0] ?? LEGAL_DOMAINS[0];
  const isFav = favoriteDomains.includes(selected.id);

  const handleAskDomain = (domain: LegalDomain, prompt?: string) => {
    triggerLightHaptic();
    setActiveDomain(domain.id);
    if (prompt) setPendingQuestion(prompt);
    router.push('/(tabs)/assistant');
  };

  return (
    <ScreenShell edges={['top']}>
      <View
        style={[
          styles.root,
          { paddingHorizontal: pagePaddingX, paddingTop: isDesktop ? 24 : isShortHeight ? 10 : 16 },
        ]}
      >
        {/* Fixed Header & Search */}
        <View style={[styles.topArea, isDesktop && styles.desktopMax]}>
          <View style={styles.headerRow}>
            <View>
              <Text style={[typography.h1, { color: colors.textPrimary }]}>Hukuk Alanları</Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                Türkiye’de 15 temel hukuk dalında alt konular, kanunlar ve sorular
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerSelectionHaptic();
                setShowFavoritesOnly((v) => !v);
              }}
              style={[
                styles.favToggle,
                {
                  backgroundColor: showFavoritesOnly ? colors.accentSoft : colors.surface,
                  borderColor: showFavoritesOnly ? colors.accent : colors.border,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Feather
                name="star"
                size={13}
                color={showFavoritesOnly ? colors.accentInk : colors.textSecondary}
              />
              <Text
                style={[
                  typography.captionMedium,
                  { color: showFavoritesOnly ? colors.accentInk : colors.textSecondary },
                ]}
              >
                Favoriler · {favoriteDomains.length}
              </Text>
            </Pressable>
          </View>

          <TextInputField
            value={query}
            onChangeText={setQuery}
            placeholder="Alan, alt konu veya kanun ara..."
            accessibilityLabel="Hukuk alanlarında ara"
            rightAdornment={
              query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Feather name="x" size={15} color={colors.textTertiary} />
                </Pressable>
              ) : (
                <Feather name="search" size={15} color={colors.textTertiary} />
              )
            }
          />
        </View>

        {/* Split Pane (Desktop/Tablet) or Stacked (Mobile) */}
        <View style={[styles.contentArea, isSplit ? styles.splitRow : styles.splitCol, isDesktop && styles.desktopMax]}>
          {/* Domain Selector List */}
          <ScrollView
            style={isSplit ? styles.listPane : styles.mobileStripPane}
            horizontal={!isSplit}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={isSplit ? styles.listInner : styles.mobileListInner}
          >
            {filtered.map((domain) => {
              const active = domain.id === selected.id;
              const fav = favoriteDomains.includes(domain.id);
              return (
                <Pressable
                  key={domain.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setSelectedId(domain.id);
                  }}
                  style={({ pressed }) => [
                    isSplit ? styles.domainRow : styles.mobileChip,
                    {
                      backgroundColor: active
                        ? colors.accentSoft
                        : pressed
                        ? colors.surfacePressed
                        : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Feather
                    name={domain.icon}
                    size={15}
                    color={active ? colors.accentInk : colors.textSecondary}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.bodySmMedium,
                      {
                        color: active ? colors.textPrimary : colors.textSecondary,
                        flex: isSplit ? 1 : undefined,
                      },
                    ]}
                  >
                    {isSplit ? domain.name : domain.shortName}
                  </Text>
                  {isSplit && fav ? (
                    <Feather name="star" size={13} color={colors.accentInk} />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Active Domain Detail Pane (scrolls internally) */}
          <ScrollView
            style={styles.detailPane}
            contentContainerStyle={styles.detailInner}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              key={selected.id}
              entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
              style={[
                styles.detailCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              <View style={styles.detailHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View
                    style={[
                      styles.iconTile,
                      { backgroundColor: colors.accentSoft, borderRadius: radius.sm },
                    ]}
                  >
                    <Feather name={selected.icon} size={18} color={colors.accentInk} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[typography.h2, { color: colors.textPrimary }]}>
                      {selected.name}
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                  onPress={() => {
                    triggerSelectionHaptic();
                    toggleFavoriteDomain(selected.id);
                  }}
                  style={[
                    styles.iconAction,
                    {
                      backgroundColor: isFav ? colors.accentSoft : colors.surfaceElevated,
                      borderColor: isFav ? colors.accentBorder : colors.border,
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Feather
                    name="star"
                    size={15}
                    color={isFav ? colors.accentInk : colors.textSecondary}
                  />
                </Pressable>
              </View>

              <Text style={[typography.bodySm, { color: colors.textSecondary, lineHeight: 20 }]}>
                {selected.description}
              </Text>

              <Button
                title="Asistana soru sor"
                onPress={() => handleAskDomain(selected)}
                icon={<Feather name="message-square" size={15} color={colors.textInverse} />}
                size="sm"
              />

              {/* Alt konular */}
              <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                  Alt konular
                </Text>
                <View style={styles.wrapRow}>
                  {selected.subtopics.map((topic) => (
                    <Pressable
                      key={topic}
                      onPress={() => handleAskDomain(selected, `${selected.name}: ${topic} hakkında bilgi verir misin?`)}
                      style={({ pressed }) => [
                        styles.topicTag,
                        {
                          backgroundColor: pressed ? colors.surfacePressed : colors.surfaceElevated,
                          borderColor: colors.border,
                          borderRadius: radius.xs,
                        },
                      ]}
                    >
                      <Text style={[typography.micro, { color: colors.textSecondary }]}>
                        {topic}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* İlgili kanunlar */}
              <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                  İlgili kanunlar
                </Text>
                {selected.laws.map((law) => (
                  <Pressable
                    key={law.code}
                    disabled={!law.url}
                    onPress={() => {
                      if (law.url) void Linking.openURL(law.url);
                    }}
                    style={[
                      styles.lawRow,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.borderSubtle,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                        {law.code}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textPrimary, marginTop: 1 }]}>
                        {law.title}
                      </Text>
                      <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 2 }]}>
                        {law.note}
                      </Text>
                    </View>
                    {law.url ? (
                      <Feather name="external-link" size={13} color={colors.textTertiary} />
                    ) : null}
                  </Pressable>
                ))}
              </View>

              {/* Örnek sorular */}
              <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                  Örnek sorular
                </Text>
                {selected.sampleQuestions.map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => handleAskDomain(selected, q)}
                    style={({ pressed }) => [
                      styles.questionRow,
                      {
                        backgroundColor: pressed ? colors.surfacePressed : colors.surfaceElevated,
                        borderColor: colors.borderSubtle,
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <Text style={[typography.bodySm, { color: colors.textPrimary, flex: 1 }]}>
                      {q}
                    </Text>
                    <Feather name="arrow-up-right" size={14} color={colors.accentInk} />
                  </Pressable>
                ))}
              </View>

              {/* Sık sorulan sorular */}
              <View style={[styles.section, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                  Sık sorulan sorular
                </Text>
                {selected.faqs.map((faq) => (
                  <View key={faq.q} style={styles.faqItem}>
                    <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                      {faq.q}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3, lineHeight: 18 }]}>
                      {faq.a}
                    </Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          </ScrollView>
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  topArea: {
    flexShrink: 0,
    gap: 10,
    paddingBottom: 12,
    width: '100%',
  },
  desktopMax: {
    maxWidth: 1120,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  favToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 11,
    height: 34,
  },
  contentArea: {
    flex: 1,
    minHeight: 0,
    gap: 14,
  },
  splitRow: {
    flexDirection: 'row',
  },
  splitCol: {
    flexDirection: 'column',
  },
  listPane: {
    width: 280,
    flexGrow: 0,
    flexShrink: 0,
  },
  listInner: {
    gap: 6,
    paddingBottom: 18,
  },
  mobileStripPane: {
    flexGrow: 0,
    flexShrink: 0,
  },
  mobileListInner: {
    gap: 8,
    paddingRight: 6,
  },
  domainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
  },
  mobileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 38,
  },
  detailPane: {
    flex: 1,
    minHeight: 0,
  },
  detailInner: {
    paddingBottom: 20,
  },
  detailCard: {
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconTile: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAction: {
    width: 36,
    height: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 8,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  topicTag: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  lawRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    padding: 11,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
  faqItem: {
    paddingVertical: 2,
  },
});
