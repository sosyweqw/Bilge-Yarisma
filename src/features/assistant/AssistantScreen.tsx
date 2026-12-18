import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { DisclaimerBanner, StatusIndicator } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useChatMutation } from '@/hooks/useQueries';
import { SUGGESTED_QUESTIONS } from '@/utils/sampleData';
import { copyTextToClipboard } from '@/utils/exportDocument';
import { createId } from '@/utils/formatters';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/utils/haptics';
import { AssistantMessage, ConfidenceLevel, LegalCitation } from '@/types';

const CONFIDENCE_MAP: Record<ConfidenceLevel, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  yuksek: { label: 'Güven düzeyi: Yüksek', tone: 'success' },
  orta: { label: 'Güven düzeyi: Orta', tone: 'warning' },
  dusuk: { label: 'Güven düzeyi: Düşük — Avukata danışın', tone: 'danger' },
};

function SourceCard({ citation }: { citation: LegalCitation }) {
  const { colors, typography, radius } = useTheme();
  return (
    <Pressable
      onPress={() => {
        if (citation.sourceUrl) {
          void Linking.openURL(citation.sourceUrl);
        }
      }}
      style={[
        styles.sourceCard,
        {
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
      ]}
      accessibilityRole={citation.sourceUrl ? 'link' : 'text'}
    >
      <View style={styles.sourceHeader}>
        <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
          {citation.law} · {citation.article}
        </Text>
        {citation.sourceUrl ? (
          <Feather name="external-link" size={12} color={colors.textTertiary} />
        ) : null}
      </View>
      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2, fontWeight: '600' }]}>
        {citation.title}
      </Text>
      <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
        {citation.excerpt}
      </Text>
    </Pressable>
  );
}

export function AssistantScreen() {
  const { colors, typography, radius } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  const userRole = useAppStore((s) => s.userRole);
  const userCity = useAppStore((s) => s.userCity);
  const mockMode = useAppStore((s) => s.mockMode);
  const pendingQuestion = useAppStore((s) => s.pendingQuestion);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);

  const conversations = useHistoryStore((s) => s.conversations);
  const activeConversationId = useHistoryStore((s) => s.activeConversationId);
  const startNewConversation = useHistoryStore((s) => s.startNewConversation);
  const appendMessage = useHistoryStore((s) => s.appendMessage);
  const replaceLastAssistantError = useHistoryStore((s) => s.replaceLastAssistantError);

  const chatMutation = useChatMutation();
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastUserQuestion, setLastUserQuestion] = useState<string | null>(null);

  const activeThread = conversations.find((c) => c.id === activeConversationId);
  const messages: AssistantMessage[] = activeThread?.messages ?? [];

  const handleSend = async (rawQuestion?: string) => {
    const question = (rawQuestion ?? input).trim();
    if (!question || chatMutation.isPending) return;

    triggerLightHaptic();
    setInput('');
    setLastUserQuestion(question);

    const convId = activeConversationId ?? startNewConversation();
    appendMessage(
      convId,
      {
        id: createId('u'),
        role: 'user',
        content: question,
        createdAt: new Date().toISOString(),
      },
      question
    );

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const { data, isMockData } = await chatMutation.mutateAsync({
        question,
        conversation_id: convId,
        user_context: {
          role: userRole,
          city: userCity,
        },
      });

      triggerSuccessHaptic();
      appendMessage(convId, {
        id: data.message_id || createId('a'),
        role: 'assistant',
        content: data.answer,
        createdAt: data.created_at || new Date().toISOString(),
        citations: data.citations,
        confidence: data.confidence,
        confidenceReason: data.confidence_reason,
        followUpQuestions: data.follow_up_questions,
        isOutOfScope: data.is_out_of_scope,
        isMockResponse: isMockData,
      });
    } catch (err) {
      triggerWarningHaptic();
      replaceLastAssistantError(
        convId,
        err instanceof Error
          ? err.message
          : 'Yanıt alınırken bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  };

  useEffect(() => {
    if (pendingQuestion) {
      const q = pendingQuestion;
      setPendingQuestion(null);
      void handleSend(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQuestion]);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      triggerSuccessHaptic();
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    }
  };

  const handleNewChat = () => {
    triggerLightHaptic();
    startNewConversation();
  };

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Asistan"
        subtitle={mockMode ? 'Örnek Mod · Yerel önizleme yanıtları' : 'KiraBilge · Konut kira hukuku'}
        rightAction={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Yeni konuşma başlat"
            onPress={handleNewChat}
            style={[
              styles.newChatBtn,
              { borderColor: colors.border, backgroundColor: colors.surfaceElevated, borderRadius: radius.md },
            ]}
          >
            <Feather name="plus" size={16} color={colors.textPrimary} />
            <Text style={[typography.captionMedium, { color: colors.textPrimary, marginLeft: 4 }]}>
              Yeni
            </Text>
          </Pressable>
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {mockMode ? (
            <View
              style={[
                styles.mockNotice,
                {
                  backgroundColor: colors.warningSoft,
                  borderColor: colors.warningBorder,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.warning }]}>
                Örnek Mod aktif: Yanıtlar canlı BİLGE modelinden değil, geliştirme önizleme
                şablonlarından gelir. Ayarlar’dan FastAPI backend URL’inizi ekleyebilirsiniz.
              </Text>
            </View>
          ) : null}

          {messages.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={[typography.h1, { color: colors.textPrimary }]}>
                Size nasıl yardımcı olabilirim?
              </Text>
              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
                Kira artışı, depozito iadesi, tahliye koşulları veya bakım giderleri hakkında
                kaynaklı bilgilendirme alabilirsiniz.
              </Text>

              <View style={{ marginTop: 20, gap: 8 }}>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <Card key={q} onPress={() => void handleSend(q)} style={styles.promptCard}>
                    <View style={styles.promptRow}>
                      <Text style={[typography.bodySmMedium, { color: colors.textPrimary, flex: 1 }]}>
                        {q}
                      </Text>
                      <Feather name="arrow-right" size={15} color={colors.textTertiary} />
                    </View>
                  </Card>
                ))}
              </View>

              <View style={{ marginTop: 20 }}>
                <DisclaimerBanner />
              </View>
            </View>
          ) : (
            <View style={{ gap: 16 }}>
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <View key={msg.id} style={styles.userBubbleWrap}>
                      <View
                        style={[
                          styles.userBubble,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.borderStrong,
                            borderRadius: radius.lg,
                          },
                        ]}
                      >
                        <Text style={[typography.body, { color: colors.textPrimary }]}>
                          {msg.content}
                        </Text>
                      </View>
                    </View>
                  );
                }

                if (msg.error) {
                  return (
                    <Card key={msg.id} tone="danger">
                      <Text style={[typography.h3, { color: colors.danger }]}>Yanıt alınamadı</Text>
                      <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 4 }]}>
                        {msg.error}
                      </Text>
                      {lastUserQuestion ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleSend(lastUserQuestion)}
                          style={[styles.inlineAction, { marginTop: 10 }]}
                        >
                          <Feather name="rotate-cw" size={14} color={colors.textPrimary} />
                          <Text style={[typography.bodySmMedium, { color: colors.textPrimary, marginLeft: 6 }]}>
                            Tekrar Dene
                          </Text>
                        </Pressable>
                      ) : null}
                    </Card>
                  );
                }

                const confMeta = msg.confidence ? CONFIDENCE_MAP[msg.confidence] : undefined;

                return (
                  <Card key={msg.id} style={styles.assistantCard}>
                    <View style={styles.assistantMeta}>
                      <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                        KiraBilge{msg.isMockResponse ? ' · Örnek Mod' : ''}
                      </Text>
                      {confMeta ? (
                        <StatusIndicator label={confMeta.label} tone={confMeta.tone} />
                      ) : null}
                    </View>

                    <View style={{ marginTop: 10 }}>
                      <MarkdownText content={msg.content} />
                    </View>

                    {msg.confidenceReason ? (
                      <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 10 }]}>
                        {msg.confidenceReason}
                      </Text>
                    ) : null}

                    {msg.citations && msg.citations.length > 0 ? (
                      <View style={{ marginTop: 14 }}>
                        <Text style={[typography.captionMedium, { color: colors.textSecondary, marginBottom: 8 }]}>
                          Dayanak Mevzuat ({msg.citations.length})
                        </Text>
                        <View style={{ gap: 8 }}>
                          {msg.citations.map((c, idx) => (
                            <SourceCard key={`${c.article}_${idx}`} citation={c} />
                          ))}
                        </View>
                      </View>
                    ) : null}

                    <View style={[styles.msgActions, { borderTopColor: colors.border }]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Yanıtı kopyala"
                        onPress={() => void handleCopy(msg.id, msg.content)}
                        style={styles.inlineAction}
                      >
                        <Feather
                          name={copiedId === msg.id ? 'check' : 'copy'}
                          size={14}
                          color={copiedId === msg.id ? colors.success : colors.textSecondary}
                        />
                        <Text
                          style={[
                            typography.captionMedium,
                            {
                              color: copiedId === msg.id ? colors.success : colors.textSecondary,
                              marginLeft: 5,
                            },
                          ]}
                        >
                          {copiedId === msg.id ? 'Kopyalandı' : 'Kopyala'}
                        </Text>
                      </Pressable>

                      {lastUserQuestion ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Yanıtı yeniden oluştur"
                          onPress={() => void handleSend(lastUserQuestion)}
                          style={styles.inlineAction}
                        >
                          <Feather name="rotate-cw" size={14} color={colors.textSecondary} />
                          <Text style={[typography.captionMedium, { color: colors.textSecondary, marginLeft: 5 }]}>
                            Yeniden sor
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>

                    {msg.followUpQuestions && msg.followUpQuestions.length > 0 ? (
                      <View style={{ marginTop: 12, gap: 6 }}>
                        <Text style={[typography.caption, { color: colors.textTertiary }]}>
                          İlgili devam soruları
                        </Text>
                        {msg.followUpQuestions.map((fq) => (
                          <Pressable
                            key={fq}
                            onPress={() => void handleSend(fq)}
                            style={[
                              styles.followUp,
                              {
                                borderColor: colors.border,
                                backgroundColor: colors.surfaceElevated,
                                borderRadius: radius.sm,
                              },
                            ]}
                          >
                            <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>
                              {fq}
                            </Text>
                            <Feather name="chevron-right" size={13} color={colors.textTertiary} />
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </Card>
                );
              })}

              {chatMutation.isPending ? (
                <Card>
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={colors.accent} />
                    <Text style={[typography.bodySm, { color: colors.textSecondary, marginLeft: 10 }]}>
                      İlgili mevzuat kontrol ediliyor ve yanıt hazırlanıyor…
                    </Text>
                  </View>
                </Card>
              ) : null}
            </View>
          )}
        </ScrollView>

        {/* Bottom Composer */}
        <View
          style={[
            styles.composer,
            {
              backgroundColor: colors.headerBg,
              borderTopColor: colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.composerInner,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderStrong,
                borderRadius: radius.lg,
              },
            ]}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Kira hukuku sorunuzu yazın…"
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={1000}
              style={[styles.composerInput, { color: colors.textPrimary }]}
              accessibilityLabel="Mesaj yazın"
              onSubmitEditing={() => void handleSend()}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mesajı gönder"
              disabled={!input.trim() || chatMutation.isPending}
              onPress={() => void handleSend()}
              style={[
                styles.sendIconBtn,
                {
                  backgroundColor:
                    input.trim() && !chatMutation.isPending ? colors.accent : colors.surfacePressed,
                  borderRadius: radius.md,
                },
              ]}
            >
              <Feather
                name="arrow-up"
                size={18}
                color={input.trim() && !chatMutation.isPending ? colors.textInverse : colors.textTertiary}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    minHeight: 34,
    borderWidth: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    flexGrow: 1,
  },
  mockNotice: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  emptyWrap: {
    paddingTop: 10,
  },
  promptCard: {
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  userBubbleWrap: {
    alignItems: 'flex-end',
  },
  userBubble: {
    maxWidth: '88%',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  assistantCard: {
    padding: 16,
  },
  assistantMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sourceCard: {
    borderWidth: 1,
    padding: 11,
  },
  sourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  msgActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
  },
  followUp: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 8,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  composer: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  composerInner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  composerInput: {
    flex: 1,
    minHeight: 36,
    maxHeight: 110,
    fontSize: 15,
    lineHeight: 21,
    paddingTop: 6,
    paddingBottom: 6,
  },
  sendIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
