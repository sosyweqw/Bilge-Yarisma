import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { TextInputField } from '@/components/ui/TextInputField';
import { EmptyState, GroupedList, HairlineDivider } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { motion } from '@/theme/tokens';
import { formatCurrencyTRY, formatDateTimeTR } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';
import {
  ContractAnalysisResult,
  ConversationThread,
  GeneratedDocumentRecord,
  HistoryItemKind,
  RentCalculationResult,
} from '@/types';

type UndoPayload =
  | { kind: 'assistant'; label: string; data: ConversationThread }
  | { kind: 'contract'; label: string; data: ContractAnalysisResult }
  | { kind: 'calculator'; label: string; data: RentCalculationResult }
  | { kind: 'document'; label: string; data: GeneratedDocumentRecord };

export function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius, sizes } = useTheme();
  const conversations = useHistoryStore((s) => s.conversations);
  const contractAnalyses = useHistoryStore((s) => s.contractAnalyses);
  const calculations = useHistoryStore((s) => s.calculations);
  const documents = useHistoryStore((s) => s.documents);
  const setActiveConversation = useHistoryStore((s) => s.setActiveConversation);
  const deleteConversation = useHistoryStore((s) => s.deleteConversation);
  const restoreConversation = useHistoryStore((s) => s.restoreConversation);
  const addContractAnalysis = useHistoryStore((s) => s.addContractAnalysis);
  const deleteContractAnalysis = useHistoryStore((s) => s.deleteContractAnalysis);
  const addCalculation = useHistoryStore((s) => s.addCalculation);
  const deleteCalculation = useHistoryStore((s) => s.deleteCalculation);
  const addDocument = useHistoryStore((s) => s.addDocument);
  const deleteDocument = useHistoryStore((s) => s.deleteDocument);

  const [filter, setFilter] = useState<HistoryItemKind>('all');
  const [search, setSearch] = useState('');
  const [undoItem, setUndoItem] = useState<UndoPayload | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  const scheduleUndo = (payload: UndoPayload) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoItem(payload);
    undoTimerRef.current = setTimeout(() => {
      setUndoItem(null);
    }, 4500);
  };

  const handleUndo = () => {
    if (!undoItem) return;
    triggerLightHaptic();
    if (undoItem.kind === 'assistant') restoreConversation(undoItem.data);
    if (undoItem.kind === 'contract') addContractAnalysis(undoItem.data);
    if (undoItem.kind === 'calculator') addCalculation(undoItem.data);
    if (undoItem.kind === 'document') addDocument(undoItem.data);
    setUndoItem(null);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  const counts = {
    all: conversations.length + contractAnalyses.length + calculations.length + documents.length,
    assistant: conversations.length,
    contract: contractAnalyses.length,
    calculator: calculations.length,
    document: documents.length,
  };

  const filters: Array<{ id: HistoryItemKind; label: string }> = [
    { id: 'all', label: `Tümü · ${counts.all}` },
    { id: 'assistant', label: `Sorular · ${counts.assistant}` },
    { id: 'contract', label: `Analizler · ${counts.contract}` },
    { id: 'calculator', label: `Hesaplar · ${counts.calculator}` },
    { id: 'document', label: `Taslaklar · ${counts.document}` },
  ];

  const items = useMemo(() => {
    const unified = [
      ...conversations.map((c) => ({
        id: c.id,
        kind: 'assistant' as const,
        icon: 'message-square' as const,
        typeLabel: 'Soru',
        title: c.title,
        subtitle: `${c.messages.length} mesaj`,
        createdAt: c.updatedAt,
        onOpen: () => {
          setActiveConversation(c.id);
          router.push('/(tabs)/assistant');
        },
        onDelete: () => {
          deleteConversation(c.id);
          scheduleUndo({ kind: 'assistant', label: c.title, data: c });
        },
      })),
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
    contractAnalyses,
    calculations,
    documents,
    filter,
    search,
    router,
    setActiveConversation,
    deleteConversation,
    deleteContractAnalysis,
    deleteCalculation,
    deleteDocument,
  ]);

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar title="Geçmiş" subtitle="Tüm kayıtlı işlemleriniz" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: sizes.tabBarBottomClearance + Math.max(insets.bottom, 0) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {undoItem ? (
          <Animated.View
            entering={FadeInDown.duration(motion.fastMs)}
            style={[
              styles.undoBanner,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderStrong,
                borderRadius: radius.md,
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
          placeholder="Soru, sözleşme veya tutar ara..."
          accessibilityLabel="Geçmişte ara"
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
                    borderRadius: radius.full,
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

        <Animated.View
          entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
          style={{ marginTop: 18 }}
        >
          {items.length === 0 ? (
            <EmptyState
              icon="clock"
              title="Henüz kayıt yok"
              description={
                search.trim()
                  ? 'Aramanıza uyan bir kayıt bulunamadı.'
                  : 'Sorduğunuz sorular, hesaplar ve taslaklar otomatik olarak burada saklanır.'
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
                  {idx > 0 ? <HairlineDivider inset={62} /> : null}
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
                      <Feather name={item.icon} size={16} color={colors.accentInk} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                        {item.title}
                      </Text>
                      <Text numberOfLines={1} style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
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
                      <Feather name="trash-2" size={15} color={colors.textTertiary} />
                    </Pressable>
                  </Pressable>
                </React.Fragment>
              ))}
            </GroupedList>
          )}
        </Animated.View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  undoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 12,
  },
  filterStrip: {
    gap: 8,
    marginTop: 14,
  },
  filterTab: {
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 60,
  },
  iconTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
