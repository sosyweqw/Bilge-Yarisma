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
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { MarkdownText } from '@/components/ui/MarkdownText';
import {
  DisclaimerBanner,
  GroupedList,
  HairlineDivider,
  StatusIndicator,
} from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useChatMutation } from '@/hooks/useQueries';
import { motion } from '@/theme/tokens';
import { copyTextToClipboard } from '@/utils/exportDocument';
import { createId } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/utils/haptics';
import { ROLE_CONFIGS } from '@/utils/roleConfig';
import { AssistantMessage, ConfidenceLevel, LegalCitation } from '@/types';

const CONFIDENCE_MAP: Record<ConfidenceLevel, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  yuksek: { label: 'Net dayanak', tone: 'success' },
  orta: { label: 'Genel bilgi', tone: 'warning' },
  dusuk: { label: 'Avukata danışın', tone: 'danger' },
};

function SourceRow({ citation }: { citation: LegalCitation }) {
  const { colors, typography, radius } = useTheme();
  return (
    <Pressable
      onPress={() => {
        if (citation.sourceUrl) void Linking.openURL(citation.sourceUrl);
      }}
      style={({ pressed }) => [
        styles.sourceRow,
        {
          backgroundColor: pressed ? colors.surfacePressed : colors.surfaceElevated,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
      ]}
      accessibilityRole={citation.sourceUrl ? 'link' : 'text'}
    >
      <View style={styles.sourceHeader}>
        <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
          {citation.law} · {citation.article}
        </Text>
        {citation.sourceUrl ? (
          <Feather name="external-link" size={12} color={colors.textTertiary} />
        ) : null}
      </View>
      <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 3 }]}>
        {citation.title}
      </Text>
      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 3, lineHeight: 16.5 }]}>
        {citation.excerpt}
      </Text>
    </Pressable>
  );
}

export function AssistantScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  const userRole = useAppStore((s) => s.userRole);
  const userCity = useAppStore((s) => s.userCity);
  const pendingQuestion = useAppStore((s) => s.pendingQuestion);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);

  const conversations = useHistoryStore((s) => s.conversations);
  const activeConversationId = useHistoryStore((s) => s.activeConversationId);
  const startNewConversation = useHistoryStore((s) => s.startNewConversation);
  const appendMessage = useHistoryStore((s) => s.appendMessage);
  const replaceLastAssistantError = useHistoryStore((s) => s.replaceLastAssistantError);

  const chatMutation = useChatMutation();
  const [input, setInput] = useState('');
  const roleConfig = ROLE_CONFIGS[userRole];
  const topicPrompts = roleConfig.assistantTopicPrompts;
  const topics = Object.keys(topicPrompts);
  const [selectedTopic, setSelectedTopic] = useState<string>(topics[0] ?? '');

  useEffect(() => {
    const nextTopics = Object.keys(ROLE_CONFIGS[userRole].assistantTopicPrompts);
    if (!nextTopics.includes(selectedTopic)) {
      setSelectedTopic(nextTopics[0] ?? '');
    }
  }, [userRole, selectedTopic]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastUserQuestion, setLastUserQuestion] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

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
        user_context: { role: userRole, city: userCity },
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
        err instanceof Error ? err.message : 'Yanıt alınamadı. Lütfen tekrar deneyin.'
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

  const tabBarSpace = 86 + Math.max(insets.bottom, 12);

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Asistan"
        subtitle={roleConfig.assistantSubtitle}
        rightAction={
          messages.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Yeni sohbet başlat"
              onPress={() => {
                triggerLightHaptic();
                startNewConversation();
              }}
              style={({ pressed }) => [
                styles.newChatBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.surfacePressed : colors.surface,
                  borderRadius: radius.sm,
                },
              ]}
            >
              <Feather name="plus" size={15} color={colors.textPrimary} />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginLeft: 4 }]}>
                Yeni
              </Text>
            </Pressable>
          ) : null
        }
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {messages.length === 0 ? (
            <Animated.View
              entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
              style={styles.emptyWrap}
            >
              <Text style={[typography.h1, { color: colors.textPrimary }]}>
                {roleConfig.assistantEmptyTitle}
              </Text>
              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
                {roleConfig.modeBadge} için seçilmiş konulardan birine dokunun veya sorunuzu yazın.
              </Text>

              {/* Topic Tabs */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.topicStrip}
              >
                {topics.map((topic) => {
                  const active = selectedTopic === topic;
                  return (
                    <Pressable
                      key={topic}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setSelectedTopic(topic);
                      }}
                      style={[
                        styles.topicTab,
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
                        {topic}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <GroupedList style={{ marginTop: 14 }}>
                {(topicPrompts[selectedTopic] ?? []).map((q, idx) => (
                  <React.Fragment key={q}>
                    {idx > 0 ? <HairlineDivider inset={14} /> : null}
                    <Pressable
                      onPress={() => void handleSend(q)}
                      style={({ pressed }) => [
                        styles.promptRow,
                        { backgroundColor: pressed ? colors.surfacePressed : 'transparent' },
                      ]}
                    >
                      <Text style={[typography.bodySm, { color: colors.textPrimary, flex: 1 }]}>
                        {q}
                      </Text>
                      <Feather name="arrow-right" size={15} color={colors.accentInk} />
                    </Pressable>
                  </React.Fragment>
                ))}
              </GroupedList>

              <View style={styles.quickToolRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/calculator')}
                  style={[
                    styles.quickToolBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Feather name="percent" size={15} color={colors.accentInk} />
                  <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                    Kira hesapla
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/contracts')}
                  style={[
                    styles.quickToolBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Feather name="file-text" size={15} color={colors.accentInk} />
                  <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                    Sözleşme kontrol
                  </Text>
                </Pressable>
              </View>

              <View style={{ marginTop: 22 }}>
                <DisclaimerBanner />
              </View>
            </Animated.View>
          ) : (
            <View style={{ gap: 16 }}>
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <Animated.View
                      key={msg.id}
                      entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
                      style={styles.userBubbleWrap}
                    >
                      <View
                        style={[
                          styles.userBubble,
                          {
                            backgroundColor: colors.accent,
                            borderRadius: radius.lg,
                          },
                        ]}
                      >
                        <Text style={[typography.body, { color: colors.textInverse }]}>
                          {msg.content}
                        </Text>
                      </View>
                    </Animated.View>
                  );
                }

                if (msg.error) {
                  return (
                    <View
                      key={msg.id}
                      style={[
                        styles.errorBlock,
                        {
                          backgroundColor: colors.dangerSoft,
                          borderColor: colors.dangerBorder,
                          borderRadius: radius.lg,
                        },
                      ]}
                    >
                      <Text style={[typography.bodySmMedium, { color: colors.danger }]}>
                        Yanıt alınamadı
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                        {msg.error}
                      </Text>
                      {lastUserQuestion ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleSend(lastUserQuestion)}
                          style={[styles.inlineAction, { marginTop: 10 }]}
                        >
                          <Feather name="rotate-cw" size={13} color={colors.textPrimary} />
                          <Text style={[typography.captionMedium, { color: colors.textPrimary, marginLeft: 5 }]}>
                            Tekrar dene
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  );
                }

                const confMeta = msg.confidence ? CONFIDENCE_MAP[msg.confidence] : undefined;

                return (
                  <Animated.View
                    key={msg.id}
                    entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
                    style={[
                      styles.assistantCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: radius.lg,
                      },
                    ]}
                  >
                    <View style={[styles.assistantMeta, { borderBottomColor: colors.borderSubtle }]}>
                      <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                        KiraBilge
                      </Text>
                      {confMeta ? (
                        <StatusIndicator label={confMeta.label} tone={confMeta.tone} />
                      ) : null}
                    </View>

                    <View style={{ marginTop: 12 }}>
                      <MarkdownText content={msg.content} />
                    </View>

                    {msg.citations && msg.citations.length > 0 ? (
                      <View style={{ marginTop: 14, gap: 8 }}>
                        <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
                          İlgili kanun maddeleri
                        </Text>
                        {msg.citations.map((c, idx) => (
                          <SourceRow key={`${c.article}_${idx}`} citation={c} />
                        ))}
                      </View>
                    ) : null}

                    <View style={[styles.msgActions, { borderTopColor: colors.borderSubtle }]}>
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
                          accessibilityLabel="Yeniden sor"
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
                      <View style={[styles.followUpList, { borderTopColor: colors.borderSubtle }]}>
                        <Text style={[typography.micro, { color: colors.textTertiary, marginBottom: 4 }]}>
                          Şunları da sorabilirsiniz
                        </Text>
                        {msg.followUpQuestions.map((fq) => (
                          <Pressable
                            key={fq}
                            onPress={() => void handleSend(fq)}
                            style={({ pressed }) => [
                              styles.followUpRow,
                              { opacity: pressed ? 0.65 : 1 },
                            ]}
                          >
                            <Text style={[typography.caption, { color: colors.accentInk, flex: 1 }]}>
                              {fq}
                            </Text>
                            <Feather name="arrow-right" size={13} color={colors.accentInk} />
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </Animated.View>
                );
              })}

              {chatMutation.isPending ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color={colors.accentInk} />
                  <Text style={[typography.bodySm, { color: colors.textSecondary, marginLeft: 10 }]}>
                    Yanıt hazırlanıyor...
                  </Text>
                </View>
              ) : null}
            </View>
          )}
        </ScrollView>

        <View
          style={[
            styles.composerOuter,
            {
              backgroundColor: colors.bg,
              borderTopColor: colors.borderSubtle,
              paddingBottom: tabBarSpace,
            },
          ]}
        >
          <View
            style={[
              styles.composerInner,
              {
                backgroundColor: colors.surface,
                borderColor: focused ? colors.accentInk : colors.border,
                borderRadius: radius.lg,
              },
            ]}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Sorunuzu yazın..."
              placeholderTextColor={colors.textTertiary}
              multiline
              maxLength={1000}
              style={[styles.composerInput, { color: colors.textPrimary }]}
              accessibilityLabel="Mesaj yazın"
              onKeyPress={(e) => {
                if (Platform.OS === 'web') {
                  const ne = e.nativeEvent as { key?: string; shiftKey?: boolean };
                  if (ne.key === 'Enter' && !ne.shiftKey && input.trim()) {
                    e.preventDefault();
                    void handleSend();
                  }
                }
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mesajı gönder"
              disabled={!input.trim() || chatMutation.isPending}
              onPress={() => void handleSend()}
              style={({ pressed }) => [
                styles.sendIconBtn,
                {
                  backgroundColor:
                    input.trim() && !chatMutation.isPending ? colors.accent : colors.surfaceElevated,
                  borderRadius: radius.md,
                  opacity: pressed ? 0.85 : 1,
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
    paddingHorizontal: 11,
    minHeight: 34,
    borderWidth: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 20,
    flexGrow: 1,
  },
  emptyWrap: {
    paddingTop: 6,
  },
  topicStrip: {
    gap: 8,
    marginTop: 16,
  },
  topicTab: {
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  quickToolRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  quickToolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    minHeight: 44,
  },
  userBubbleWrap: {
    alignItems: 'flex-end',
  },
  userBubble: {
    maxWidth: '86%',
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  assistantCard: {
    borderWidth: 1,
    padding: 15,
  },
  assistantMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  sourceRow: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  sourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  msgActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  inlineAction: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 30,
  },
  followUpList: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 2,
  },
  followUpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    gap: 8,
  },
  errorBlock: {
    borderWidth: 1,
    padding: 15,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  composerOuter: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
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
    maxHeight: 108,
    fontSize: 15,
    lineHeight: 21,
    paddingTop: 7,
    paddingBottom: 7,
  },
  sendIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
