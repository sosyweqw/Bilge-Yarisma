import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { TextInputField } from '@/components/ui/TextInputField';
import { EmptyState, GroupedList, HairlineDivider } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { getLegalDomainById } from '@/constants/legalDomains';
import { motion } from '@/theme/tokens';
import { formatCurrencyTRY, formatDateTimeTR } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';
import {
  ContractAnalysisResult,
  ConversationThread,
  GeneratedDocumentRecord,
  HistoryItemKind,
  RentCalculationResult,
  SavedAnswerRecord,
} from '@/types';

type UndoPayload =
  | { kind: 'assistant'; label: string; data: ConversationThread }
  | { kind: 'saved'; label: string; data: SavedAnswerRecord }
  | { kind: 'contract'; label: string; data: ContractAnalysisResult }
  | { kind: 'calculator'; label: string; data: RentCalculationResult }
  | { kind: 'document'; label: string; data: GeneratedDocumentRecord };

export function HistoryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();
  const { colors, typography, radius } = useTheme();
  const { isDesktop, pagePaddingX, isShortHeight } = useResponsive();
  const conversations = useHistoryStore((s) => s.conversations);
  const savedAnswers = useHistoryStore((s) => s.savedAnswers);
  const contractAnalyses = useHistoryStore((s) => s.contractAnalyses);
  const calculations = useHistoryStore((s) => s.calculations);
  const documents = useHistoryStore((s) => s.documents);
  const setActiveConversation = useHistoryStore((s) => s.setActiveConversation);
  const deleteConversation = useHistoryStore((s) => s.deleteConversation);
  const restoreConversation = useHistoryStore((s) => s.restoreConversation);
  const deleteSavedAnswer = useHistoryStore((s) => s.deleteSavedAnswer);
  const restoreSavedAnswer = useHistoryStore((s) => s.restoreSavedAnswer);
  const addContractAnalysis = useHistoryStore((s) => s.addContractAnalysis);
  const deleteContractAnalysis = useHistoryStore((s) => s.deleteContractAnalysis);
  const addCalculation = useHistoryStore((s) => s.addCalculation);
  const deleteCalculation = useHistoryStore((s) => s.deleteCalculation);
  const addDocument = useHistoryStore((s) => s.addDocument);
  const deleteDocument = useHistoryStore((s) => s.deleteDocument);

  const [filter, setFilter] = useState<HistoryItemKind>(
    params.filter === 'saved' ? 'saved' : 'all'
  );
  const [search, setSearch] = useState('');
  const [undoItem, setUndoItem] = useState<UndoPayload | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (params.filter === 'saved') setFilter('saved');
    else if (params.filter === 'assistant') setFilter('assistant');
  }, [params.filter]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const scheduleUndo = (payload: UndoPayload) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoItem(payload);
    undoTimerRef.current = setTimeout(() => setUndoItem(null), 4500);
  };

  const handleUndo = () => {
    if (!undoItem) return;
    triggerLightHaptic();
    if (undoItem.kind === 'assistant') restoreConversation(undoItem.data);
    if (undoItem.kind === 'saved') restoreSavedAnswer(undoItem.data);
    if (undoItem.kind === 'contract') addContractAnalysis(undoItem.data);
    if (undoItem.kind === 'calculator') addCalculation(undoItem.data);
    if (undoItem.kind === 'document') addDocument(undoItem.data);
    setUndoItem(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  const counts = {
    all:
      conversations.length +
      savedAnswers.length +
      contractAnalyses.length +
      calculations.length +
      documents.length,
    saved: savedAnswers.length,
    assistant: conversations.length,
    contract: contractAnalyses.length,
    calculator: calculations.length,
    document: documents.length,
  };

  const filters: Array<{ id: HistoryItemKind; label: string }> = [
    { id: 'all', label: `Tümü · ${counts.all}` },
    { id: 'saved', label: `Kaydedilen · ${counts.saved}` },
    { id: 'assistant', label: `Sohbet · ${counts.assistant}` },
    { id: 'contract', label: `Analiz · ${counts.contract}` },
    { id: 'calculator', label: `Hesap · ${counts.calculator}` },
    { id: 'document', label: `Taslak · ${counts.document}` },
  ];

  const items = useMemo(() => {
    const unified = [
      ...savedAnswers.map((s) => {
        const domain = getLegalDomainById(s.domainId);
        return {
          id: s.id,
          kind: 'saved' as const,
          icon: 'bookmark' as const,
          typeLabel: 'Kaydedilen Yanıt',
          title: s.question,
          subtitle: domain?.shortName ?? 'Genel Hukuk',
          createdAt: s.createdAt,
          onOpen: () => {
            if (s.conversationId) setActiveConversation(s.conversationId);
            router.push('/(tabs)/assistant');
          },
          onDelete: () => {
            deleteSavedAnswer(s.id);
            scheduleUndo({ kind: 'saved', label: s.question, data: s });
          },
        };
      }),
      ...conversations.map((c) => {
        const domain = getLegalDomainById(c.domainId);
        return {
          id: c.id,
          kind: 'assistant' as const,
          icon: 'message-square' as const,
          typeLabel: 'Sohbet',
          title: c.title,
          subtitle: `${c.messages.length} mesaj${domain ? ` · ${domain.shortName}` : ''}`,
          createdAt: c.updatedAt,
          onOpen: () => {
            setActiveConversation(c.id);
            router.push('/(tabs)/assistant');
          },
          onDelete: () => {
            deleteConversation(c.id);
            scheduleUndo({ kind: 'assistant', label: c.title, data: c });
          },
        };
      }),
      ...contractAnalyses.map((a) => ({
        id: a.id,
        kind: 'contract' as const,
        icon: 'file-text' as const,
        typeLabel: 'Analiz',
        title: a.fileName,
        subtitle: `${a.risks.length} risk`,
        createdAt: a.createdAt,
        onOpen: () => router.push('/contracts'),
        onDelete: () => {
          deleteContractAnalysis(a.id);
          scheduleUndo({ kind: 'contract', label: a.fileName, data: a });
        },
      })),
      ...calculations.map((calc) => ({
        id: calc.id,
        kind: 'calculator' as const,
        icon: 'percent' as const,
        typeLabel: 'Hesap',
        title: `${formatCurrencyTRY(calc.currentRent)} → ${formatCurrencyTRY(calc.maxLegalRent)}`,
        subtitle: `%${calc.appliedLimitPercent.toFixed(2).replace('.', ',')}`,
        createdAt: calc.createdAt,
        onOpen: () => router.push('/calculator'),
        onDelete: () => {
          deleteCalculation(calc.id);
          scheduleUndo({
            kind: 'calculator',
            label: `${formatCurrencyTRY(calc.currentRent)} hesabı`,
            data: calc,
          });
        },
      })),
      ...documents.map((doc) => ({
        id: doc.id,
        kind: 'document' as const,
        icon: 'edit-3' as const,
        typeLabel: 'Taslak',
        title: doc.title,
        subtitle: 'Düzenlenebilir',
        createdAt: doc.createdAt,
        onOpen: () => router.push('/documents/generator'),
        onDelete: () => {
          deleteDocument(doc.id);
          scheduleUndo({ kind: 'document', label: doc.title, data: doc });
        },
      })),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const q = search.trim().toLocaleLowerCase('tr-TR');
    return unified.filter((item) => {
      if (filter !== 'all' && item.kind !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLocaleLowerCase('tr-TR').includes(q) ||
        item.typeLabel.toLocaleLowerCase('tr-TR').includes(q) ||
        item.subtitle.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [
    conversations,
    savedAnswers,
    contractAnalyses,
    calculations,
    documents,
    filter,
    search,
    router,
    setActiveConversation,
    deleteConversation,
    deleteSavedAnswer,
    deleteContractAnalysis,
    deleteCalculation,
    deleteDocument,
  ]);

  return (
    <ScreenShell edges={['top']}>
      <View
        style={[
          styles.root,
          { paddingHorizontal: pagePaddingX, paddingTop: isDesktop ? 24 : isShortHeight ? 10 : 16 },
        ]}
      >
        <View style={[styles.fixedTop, isDesktop && styles.desktopMax]}>
          <View style={styles.headerRow}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              {filter === 'saved' ? 'Kaydedilenler' : 'Geçmiş ve Kayıtlar'}
            </Text>
            <Text style={[typography.caption, { color: colors.textTertiary }]}>
              {counts.all} kayıt
            </Text>
          </View>

          {undoItem ? (
            <Animated.View
              entering={FadeInDown.duration(motion.fastMs)}
              style={[
                styles.undoBanner,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Text numberOfLines={1} style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>
                “{undoItem.label}” silindi
              </Text>
              <Pressable accessibilityRole="button" onPress={handleUndo} hitSlop={8}>
                <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                  Geri al
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}

          <TextInputField
            value={search}
            onChangeText={setSearch}
            placeholder="Sohbet, kaydedilen yanıt veya taslak ara..."
            accessibilityLabel="Kaydedilenlerde ara"
            rightAdornment={
              search ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <Feather name="x" size={16} color={colors.textTertiary} />
                </Pressable>
              ) : (
                <Feather name="search" size={16} color={colors.textTertiary} />
              )
            }
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterStrip}
          >
            {filters.map((f) => {
              const active = f.id === filter;
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="button"
                  onPress={() => {
                    triggerSelectionHaptic();
                    setFilter(f.id);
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
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.listInner, isDesktop && styles.desktopMax]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}>
            {items.length === 0 ? (
              <EmptyState
                icon="bookmark"
                title={filter === 'saved' ? 'Henüz kaydedilen yanıt yok' : 'Henüz kayıt yok'}
                description={
                  search.trim()
                    ? 'Aramanıza uyan bir kayıt bulunamadı.'
                    : filter === 'saved'
                    ? 'Asistan yanıtlarının altındaki “Kaydet” düğmesiyle önemli bilgileri buraya ekleyebilirsiniz.'
                    : 'Sohbetleriniz, kaydedilen yanıtlarınız ve analizleriniz burada saklanır.'
                }
                action={
                  <Button
                    title="Soru Sor"
                    size="sm"
                    onPress={() => router.push('/(tabs)/assistant')}
                  />
                }
              />
            ) : (
              <GroupedList>
                {items.map((item, idx) => (
                  <React.Fragment key={item.id}>
                    {idx > 0 ? <HairlineDivider inset={58} /> : null}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        triggerLightHaptic();
                        item.onOpen();
                      }}
                      style={({ pressed }) => [
                        styles.row,
                        { backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
                      ]}
                    >
                      <View
                        style={[
                          styles.iconTile,
                          { backgroundColor: colors.surfaceElevated, borderRadius: radius.sm },
                        ]}
                      >
                        <Feather name={item.icon} size={15} color={colors.accentInk} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={[typography.micro, { color: colors.textSecondary, marginTop: 2 }]}>
                          {item.typeLabel} · {item.subtitle} · {formatDateTimeTR(item.createdAt)}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${item.title} kaydını sil`}
                        hitSlop={10}
                        onPress={(e) => {
                          e.stopPropagation();
                          triggerLightHaptic();
                          item.onDelete();
                        }}
                        style={styles.deleteBtn}
                      >
                        <Feather name="trash-2" size={14} color={colors.textTertiary} />
                      </Pressable>
                    </Pressable>
                  </React.Fragment>
                ))}
              </GroupedList>
            )}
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
  fixedTop: {
    flexShrink: 0,
    paddingBottom: 12,
    width: '100%',
  },
  desktopMax: {
    maxWidth: 920,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  undoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 10,
  },
  filterStrip: {
    gap: 8,
    marginTop: 10,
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
  listInner: {
    paddingBottom: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 54,
  },
  iconTile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
