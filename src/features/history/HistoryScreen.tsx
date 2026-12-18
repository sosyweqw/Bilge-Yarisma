import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { TextInputField } from '@/components/ui/TextInputField';
import { EmptyState } from '@/components/ui/Common';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/hooks/useTheme';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { formatCurrencyTRY, formatDateTimeTR } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic } from '@/utils/haptics';
import { HistoryItemKind } from '@/types';

const FILTERS: Array<{ id: HistoryItemKind; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'assistant', label: 'Sorular' },
  { id: 'contract', label: 'Analizler' },
  { id: 'calculator', label: 'Hesaplar' },
  { id: 'document', label: 'Taslaklar' },
];

export function HistoryScreen() {
  const router = useRouter();
  const { colors, typography, radius } = useTheme();
  const conversations = useHistoryStore((s) => s.conversations);
  const contractAnalyses = useHistoryStore((s) => s.contractAnalyses);
  const calculations = useHistoryStore((s) => s.calculations);
  const documents = useHistoryStore((s) => s.documents);
  const setActiveConversation = useHistoryStore((s) => s.setActiveConversation);
  const deleteConversation = useHistoryStore((s) => s.deleteConversation);
  const deleteContractAnalysis = useHistoryStore((s) => s.deleteContractAnalysis);
  const deleteCalculation = useHistoryStore((s) => s.deleteCalculation);
  const deleteDocument = useHistoryStore((s) => s.deleteDocument);

  const [filter, setFilter] = useState<HistoryItemKind>('all');
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const unified = [
      ...conversations.map((c) => ({
        id: c.id,
        kind: 'assistant' as const,
        typeLabel: 'Soru-Cevap',
        title: c.title,
        subtitle: `${c.messages.length} mesaj`,
        createdAt: c.updatedAt,
        icon: 'message-square' as const,
        onOpen: () => {
          setActiveConversation(c.id);
          router.push('/(tabs)/assistant');
        },
        onDelete: () => deleteConversation(c.id),
      })),
      ...contractAnalyses.map((a) => ({
        id: a.id,
        kind: 'contract' as const,
        typeLabel: 'Sözleşme Analizi',
        title: a.fileName,
        subtitle: `${a.risks.length} riskli madde · ${a.piiSummary.total} veri maskelendi`,
        createdAt: a.createdAt,
        icon: 'file-text' as const,
        onOpen: () => router.push('/contracts'),
        onDelete: () => deleteContractAnalysis(a.id),
      })),
      ...calculations.map((calc) => ({
        id: calc.id,
        kind: 'calculator' as const,
        typeLabel: 'Artış Hesabı',
        title: `${formatCurrencyTRY(calc.currentRent)} → ${formatCurrencyTRY(calc.maxLegalRent)}`,
        subtitle: `%${calc.appliedLimitPercent.toFixed(2).replace('.', ',')} sınır`,
        createdAt: calc.createdAt,
        icon: 'percent' as const,
        onOpen: () => router.push('/calculator'),
        onDelete: () => deleteCalculation(calc.id),
      })),
      ...documents.map((doc) => ({
        id: doc.id,
        kind: 'document' as const,
        typeLabel: 'Taslak Belge',
        title: doc.title,
        subtitle: 'Düzenlenebilir taslak',
        createdAt: doc.createdAt,
        icon: 'edit-3' as const,
        onOpen: () => router.push('/documents/generator'),
        onDelete: () => deleteDocument(doc.id),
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
      <HeaderBar
        title="Geçmiş"
        subtitle="Sorular, analizler, hesaplamalar ve taslaklar"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextInputField
          value={search}
          onChangeText={setSearch}
          placeholder="Geçmişte ara…"
          accessibilityLabel="Geçmiş kayıtlarında ara"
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
          {FILTERS.map((f) => {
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
                    backgroundColor: active ? colors.surfaceElevated : 'transparent',
                    borderColor: active ? colors.borderStrong : colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.captionMedium,
                    { color: active ? colors.textPrimary : colors.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ marginTop: 14 }}>
          {items.length === 0 ? (
            <EmptyState
              icon="clock"
              title="Henüz kayıt yok"
              description={
                search.trim()
                  ? 'Arama kriterinize uygun bir kayıt bulunamadı.'
                  : 'Sorduğunuz sorular, sözleşme analizleriniz, artış hesaplarınız ve oluşturduğunuz taslaklar burada listelenir.'
              }
              action={
                <Button
                  title="Asistan’a Soru Sor"
                  size="sm"
                  onPress={() => router.push('/(tabs)/assistant')}
                />
              }
            />
          ) : (
            <Card padded={false}>
              {items.map((item, idx) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => {
                    triggerLightHaptic();
                    item.onOpen();
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      borderTopWidth: idx === 0 ? 0 : 1,
                      borderTopColor: colors.border,
                      backgroundColor: pressed ? colors.surfacePressed : 'transparent',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                    ]}
                  >
                    <Feather name={item.icon} size={15} color={colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                      {item.title}
                    </Text>
                    <Text numberOfLines={1} style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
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
              ))}
            </Card>
          )}
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28,
  },
  filterStrip: {
    gap: 8,
    marginTop: 12,
    paddingBottom: 2,
  },
  filterTab: {
    borderWidth: 1,
    paddingHorizontal: 13,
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
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
