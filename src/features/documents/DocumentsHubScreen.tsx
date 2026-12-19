import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import {
  GLOSSARY_ENTRIES,
  KNOWLEDGE_CATEGORIES,
  KNOWLEDGE_ITEMS,
  KnowledgeCategoryId,
  OFFICIAL_RESOURCES,
} from '@/constants/knowledgeHub';
import { getLegalDomainById } from '@/constants/legalDomains';
import { motion } from '@/theme/tokens';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';

/**
 * HAKBİL 2.0 Keşfet — Hukuki Bilgi Merkezi
 * 6 kategori: Mevzuat Özeti, Hukuki Rehberler, Haklarını Öğren, SSS, Terimler Sözlüğü, Örnek Senaryolar
 * + Mevcut pratik araçlar (Kira Artışı Hesaplayıcı, Sözleşme Analizi, Belge Oluşturucu)
 */
export function DocumentsHubScreen() {
  const router = useRouter();
  const { colors, typography, radius } = useTheme();
  const { isDesktop, isTablet, pagePaddingX, isShortHeight } = useResponsive();
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);
  const setActiveDomain = useAppStore((s) => s.setActiveDomain);

  const contractCount = useHistoryStore((s) => s.contractAnalyses.length);
  const calcCount = useHistoryStore((s) => s.calculations.length);
  const docCount = useHistoryStore((s) => s.documents.length);

  const [activeCategory, setActiveCategory] = useState<KnowledgeCategoryId | 'all'>('all');
  const isTwoCol = isDesktop || isTablet;

  const filteredItems = useMemo(() => {
    if (activeCategory === 'all') return KNOWLEDGE_ITEMS;
    if (activeCategory === 'sozluk') return [];
    return KNOWLEDGE_ITEMS.filter((i) => i.category === activeCategory);
  }, [activeCategory]);

  const showGlossary = activeCategory === 'all' || activeCategory === 'sozluk';

  const tools = [
    {
      id: 'calculator',
      icon: 'percent' as const,
      title: 'Kira Artışı Hesaplayıcı',
      meta: `TBK m. 344 · ${calcCount} kayıt`,
      route: '/calculator' as const,
    },
    {
      id: 'contracts',
      icon: 'file-text' as const,
      title: 'Sözleşme Analizi',
      meta: `Risk tarama · ${contractCount} kayıt`,
      route: '/contracts' as const,
    },
    {
      id: 'generator',
      icon: 'edit-3' as const,
      title: 'Belge Oluşturucu',
      meta: `Taslak metin · ${docCount} kayıt`,
      route: '/documents/generator' as const,
    },
  ];

  return (
    <ScreenShell edges={['top']}>
      <View
        style={[
          styles.root,
          { paddingHorizontal: pagePaddingX, paddingTop: isDesktop ? 24 : isShortHeight ? 10 : 16 },
        ]}
      >
        <View style={[styles.topArea, isDesktop && styles.desktopMax]}>
          <View style={styles.header}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>Keşfet</Text>
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
              Kaynaklı hukuki rehberler, terimler sözlüğü ve araçlar
            </Text>
          </View>

          {/* Filter Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterStrip}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerSelectionHaptic();
                setActiveCategory('all');
              }}
              style={[
                styles.filterTab,
                {
                  backgroundColor: activeCategory === 'all' ? colors.accent : colors.surface,
                  borderColor: activeCategory === 'all' ? colors.accent : colors.border,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Text
                style={[
                  typography.captionMedium,
                  { color: activeCategory === 'all' ? colors.textInverse : colors.textSecondary },
                ]}
              >
                Tümü
              </Text>
            </Pressable>
            {KNOWLEDGE_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  accessibilityRole="button"
                  onPress={() => {
                    triggerSelectionHaptic();
                    setActiveCategory(cat.id);
                  }}
                  style={[
                    styles.filterTab,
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
                    {cat.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollInner, isDesktop && styles.desktopMax]}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
            style={[styles.layout, isTwoCol ? styles.layoutRow : styles.layoutCol]}
          >
            {/* Main Column: Knowledge Items & Glossary */}
            <View style={[isTwoCol && { flex: 1.45 }, { gap: 16 }]}>
              {filteredItems.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                    Bilgi merkezi
                  </Text>
                  <View
                    style={[
                      styles.group,
                      { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                    ]}
                  >
                    {filteredItems.map((item, idx) => {
                      const domain = getLegalDomainById(item.domainId);
                      return (
                        <Pressable
                          key={item.id}
                          accessibilityRole="button"
                          onPress={() => {
                            triggerLightHaptic();
                            setActiveDomain(item.domainId);
                            setPendingQuestion(item.prompt);
                            router.push('/(tabs)/assistant');
                          }}
                          style={({ pressed }) => [
                            styles.knowledgeRow,
                            idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
                            { backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
                          ]}
                        >
                          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                            <Text style={[typography.micro, { color: colors.accentInk, fontWeight: '600' }]}>
                              {domain?.shortName ?? 'Genel Hukuk'}
                            </Text>
                            <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                              {item.title}
                            </Text>
                            <Text style={[typography.caption, { color: colors.textSecondary, lineHeight: 18 }]}>
                              {item.summary}
                            </Text>
                            <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 2 }]}>
                              {item.source}
                            </Text>
                          </View>
                          <Feather name="arrow-up-right" size={14} color={colors.accentInk} />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {showGlossary ? (
                <View style={{ gap: 8 }}>
                  <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                    Hukuki terimler sözlüğü
                  </Text>
                  <View
                    style={[
                      styles.group,
                      { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                    ]}
                  >
                    {GLOSSARY_ENTRIES.map((g, idx) => {
                      const domain = getLegalDomainById(g.domainId);
                      return (
                        <View
                          key={g.term}
                          style={[
                            styles.glossaryRow,
                            idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
                          ]}
                        >
                          <View style={styles.glossaryHead}>
                            <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                              {g.term}
                            </Text>
                            <Text style={[typography.micro, { color: colors.textTertiary }]}>
                              {domain?.shortName}
                            </Text>
                          </View>
                          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2, lineHeight: 18 }]}>
                            {g.definition}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>

            {/* Secondary Column: Practical Tools & Official Resources */}
            <View style={[isTwoCol && { flex: 0.9 }, { gap: 16 }]}>
              <View style={{ gap: 8 }}>
                <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                  Pratik araçlar
                </Text>
                <View
                  style={[
                    styles.group,
                    { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                  ]}
                >
                  {tools.map((tool, idx) => (
                    <Pressable
                      key={tool.id}
                      accessibilityRole="button"
                      onPress={() => {
                        triggerLightHaptic();
                        router.push(tool.route);
                      }}
                      style={({ pressed }) => [
                        styles.row,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
                        { backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconBox,
                          {
                            backgroundColor: idx === 0 ? colors.accentSoft : colors.surfaceElevated,
                            borderRadius: radius.sm,
                          },
                        ]}
                      >
                        <Feather
                          name={tool.icon}
                          size={15}
                          color={idx === 0 ? colors.accentInk : colors.textSecondary}
                        />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                          {tool.title}
                        </Text>
                        <Text numberOfLines={1} style={[typography.micro, { color: colors.textTertiary, marginTop: 2 }]}>
                          {tool.meta}
                        </Text>
                      </View>
                      <Feather name="chevron-right" size={14} color={colors.textTertiary} />
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                  Resmî mevzuat kaynakları
                </Text>
                <View
                  style={[
                    styles.group,
                    { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
                  ]}
                >
                  {OFFICIAL_RESOURCES.map((res, idx) => (
                    <Pressable
                      key={res.url}
                      accessibilityRole="link"
                      onPress={() => void Linking.openURL(res.url)}
                      style={({ pressed }) => [
                        styles.row,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: colors.borderSubtle },
                        { backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
                      ]}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                          {res.label}
                        </Text>
                        <Text numberOfLines={1} style={[typography.micro, { color: colors.textTertiary, marginTop: 1 }]}>
                          {res.meta}
                        </Text>
                      </View>
                      <Feather name="external-link" size={13} color={colors.accentInk} />
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </Animated.View>
        </ScrollView>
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
  header: {
    flexShrink: 0,
  },
  filterStrip: {
    gap: 8,
    paddingRight: 4,
  },
  filterTab: {
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 34,
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    minHeight: 0,
  },
  scrollInner: {
    paddingBottom: 22,
  },
  layout: {
    gap: 16,
  },
  layoutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  layoutCol: {
    flexDirection: 'column',
  },
  group: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  knowledgeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
  },
  glossaryRow: {
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  glossaryHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 50,
  },
  iconBox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
