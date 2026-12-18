import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { KiraBilgeLogo } from '@/components/ui/KiraBilgeLogo';
import { Card } from '@/components/ui/Card';
import { DisclaimerBanner, SectionHeader, StatusIndicator } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useHealthCheckMutation } from '@/hooks/useQueries';
import { SUGGESTED_QUESTIONS } from '@/utils/sampleData';
import { formatCurrencyTRY, formatDateTimeTR } from '@/utils/formatters';
import { triggerLightHaptic } from '@/utils/haptics';

const ROLE_LABELS = {
  kiraci: 'Kiracı görünümü',
  ev_sahibi: 'Ev sahibi görünümü',
  sozlesme_oncesi: 'Sözleşme hazırlığı',
};

export function HomeScreen() {
  const router = useRouter();
  const { colors, typography, radius } = useTheme();
  const userRole = useAppStore((s) => s.userRole);
  const userCity = useAppStore((s) => s.userCity);
  const mockMode = useAppStore((s) => s.mockMode);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);

  const contractAnalyses = useHistoryStore((s) => s.contractAnalyses);
  const calculations = useHistoryStore((s) => s.calculations);
  const conversations = useHistoryStore((s) => s.conversations);
  const documents = useHistoryStore((s) => s.documents);

  const healthMutation = useHealthCheckMutation();
  const [question, setQuestion] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const handleAsk = (text?: string) => {
    const clean = (text ?? question).trim();
    if (!clean) return;
    triggerLightHaptic();
    setQuestion('');
    setPendingQuestion(clean);
    router.push('/(tabs)/assistant');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await healthMutation.mutateAsync();
    } catch {
      // Status displayed via store
    } finally {
      setRefreshing(false);
    }
  };

  const recentItems = [
    ...contractAnalyses.slice(0, 2).map((a) => ({
      id: a.id,
      type: 'Sözleşme Analizi',
      title: a.fileName,
      meta: `${a.risks.length} riskli madde · ${formatDateTimeTR(a.createdAt)}`,
      onPress: () => router.push('/contracts'),
      icon: 'file-text' as const,
    })),
    ...calculations.slice(0, 2).map((c) => ({
      id: c.id,
      type: 'Artış Hesabı',
      title: `${formatCurrencyTRY(c.currentRent)} → ${formatCurrencyTRY(c.maxLegalRent)}`,
      meta: `%${c.appliedLimitPercent.toFixed(2).replace('.', ',')} sınır · ${formatDateTimeTR(c.createdAt)}`,
      onPress: () => router.push('/calculator'),
      icon: 'percent' as const,
    })),
    ...documents.slice(0, 1).map((d) => ({
      id: d.id,
      type: 'Taslak Belge',
      title: d.title,
      meta: formatDateTimeTR(d.createdAt),
      onPress: () => router.push('/(tabs)/history'),
      icon: 'edit-3' as const,
    })),
    ...conversations.slice(0, 1).map((conv) => ({
      id: conv.id,
      type: 'Asistan Sorusu',
      title: conv.title,
      meta: formatDateTimeTR(conv.updatedAt),
      onPress: () => router.push('/(tabs)/assistant'),
      icon: 'message-square' as const,
    })),
  ].slice(0, 4);

  return (
    <ScreenShell edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent}
            />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <KiraBilgeLogo size={26} color={colors.textPrimary} accentColor={colors.accent} />
              <Text style={[typography.h2, { color: colors.textPrimary, marginLeft: 10 }]}>
                KiraBilge
              </Text>
            </View>
            <StatusIndicator
              label={mockMode ? 'Örnek Mod' : 'Backend Modu'}
              tone={mockMode ? 'warning' : 'neutral'}
            />
          </View>

          {/* Greeting */}
          <Animated.View entering={FadeInDown.duration(220)} style={styles.hero}>
            <Text style={[typography.caption, { color: colors.textTertiary }]}>
              {ROLE_LABELS[userRole]} · {userCity}
            </Text>
            <Text style={[typography.display, { color: colors.textPrimary, marginTop: 6 }]}>
              Kira hukuku sorunuzu sorun
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
              6098 sayılı Türk Borçlar Kanunu çerçevesinde artış, depozito, tahliye ve sözleşme
              maddeleri hakkında bilgilendirme alın.
            </Text>
          </Animated.View>

          {/* Main AI Input */}
          <View
            style={[
              styles.askBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderRadius: radius.lg,
              },
            ]}
          >
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="Örn. Ev sahibi kirayı %60 artırmak istiyor, yasal mı?"
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={800}
              style={[styles.askInput, { color: colors.textPrimary }]}
              accessibilityLabel="Kira hukuku sorusu girin"
              onSubmitEditing={() => handleAsk()}
            />
            <View style={styles.askFooter}>
              <Text style={[typography.caption, { color: colors.textTertiary }]}>
                {mockMode ? 'Örnek mod yanıtı' : 'BİLGE · RAG destekli'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Soruyu gönder"
                onPress={() => handleAsk()}
                disabled={!question.trim()}
                style={[
                  styles.sendBtn,
                  {
                    backgroundColor: question.trim() ? colors.accent : colors.surfaceElevated,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.bodySmMedium,
                    { color: question.trim() ? colors.textInverse : colors.textTertiary },
                  ]}
                >
                  Sor
                </Text>
                <Feather
                  name="arrow-up"
                  size={15}
                  color={question.trim() ? colors.textInverse : colors.textTertiary}
                  style={{ marginLeft: 4 }}
                />
              </Pressable>
            </View>
          </View>

          {/* Quick Tools Grid */}
          <View style={styles.section}>
            <SectionHeader title="Araçlar" />
            <View style={styles.toolsGrid}>
              <Card
                onPress={() => router.push('/contracts')}
                style={styles.toolCard}
                accessibilityLabel="Sözleşme Analizi aracını aç"
              >
                <View style={[styles.toolIcon, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                  <Feather name="file-text" size={18} color={colors.textPrimary} />
                </View>
                <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 12 }]}>
                  Sözleşme Analizi
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                  Riskli madde taraması · PII maskeleme
                </Text>
              </Card>

              <Card
                onPress={() => router.push('/calculator')}
                style={styles.toolCard}
                accessibilityLabel="Kira Artışı Hesaplayıcı aracını aç"
              >
                <View style={[styles.toolIcon, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                  <Feather name="percent" size={18} color={colors.accent} />
                </View>
                <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 12 }]}>
                  Artış Hesaplayıcı
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                  TBK m. 344 · deterministik hesap
                </Text>
              </Card>
            </View>

            <Card
              onPress={() => router.push('/documents/generator')}
              style={{ marginTop: 10 }}
              accessibilityLabel="Dilekçe ve İhtarname Taslağı oluşturucuyu aç"
            >
              <View style={styles.wideToolRow}>
                <View style={[styles.toolIcon, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                  <Feather name="edit-3" size={18} color={colors.textPrimary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.h3, { color: colors.textPrimary }]}>
                    Dilekçe ve İhtarname Taslağı
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    Depozito iadesi, kira artışına itiraz ve tamirat bildirimi şablonları
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.textTertiary} />
              </View>
            </Card>
          </View>

          {/* Suggested Questions */}
          <View style={styles.section}>
            <SectionHeader title="Örnek Sorular" />
            <Card padded={false}>
              {SUGGESTED_QUESTIONS.map((q, index) => (
                <Pressable
                  key={q}
                  accessibilityRole="button"
                  accessibilityLabel={q}
                  onPress={() => handleAsk(q)}
                  style={({ pressed }) => [
                    styles.questionRow,
                    {
                      borderTopWidth: index === 0 ? 0 : 1,
                      borderTopColor: colors.border,
                      backgroundColor: pressed ? colors.surfacePressed : 'transparent',
                    },
                  ]}
                >
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary, flex: 1 }]}>
                    {q}
                  </Text>
                  <Feather
                    name="arrow-up-right"
                    size={16}
                    color={colors.textTertiary}
                    style={{ marginLeft: 12 }}
                  />
                </Pressable>
              ))}
            </Card>
          </View>

          {/* Recent Analyses */}
          {recentItems.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader
                title="Son İşlemler"
                actionLabel="Tümü"
                onActionPress={() => router.push('/(tabs)/history')}
              />
              <Card padded={false}>
                {recentItems.map((item, idx) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={item.onPress}
                    style={({ pressed }) => [
                      styles.recentRow,
                      {
                        borderTopWidth: idx === 0 ? 0 : 1,
                        borderTopColor: colors.border,
                        backgroundColor: pressed ? colors.surfacePressed : 'transparent',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.recentIcon,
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
                        {item.type} · {item.meta}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={16} color={colors.textTertiary} />
                  </Pressable>
                ))}
              </Card>
            </View>
          ) : null}

          <View style={{ marginTop: 24 }}>
            <DisclaimerBanner />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hero: {
    marginBottom: 18,
  },
  askBox: {
    borderWidth: 1,
    padding: 14,
  },
  askInput: {
    minHeight: 72,
    fontSize: 15,
    lineHeight: 22,
    textAlignVertical: 'top',
  },
  askFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(161,161,170,0.18)',
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    minHeight: 38,
  },
  section: {
    marginTop: 26,
  },
  toolsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  toolCard: {
    flex: 1,
  },
  toolIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wideToolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 50,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 56,
  },
  recentIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
