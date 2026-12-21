import React, { useEffect, useRef, useState } from 'react';
import {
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
import Animated, { FadeIn } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { DotSphere, SphereState } from '@/components/sphere/DotSphere';
import { MarkdownText } from '@/components/ui/MarkdownText';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useChatMutation } from '@/hooks/useQueries';
import {
  GENERAL_SAMPLE_QUESTIONS,
  getLegalDomainById,
  LEGAL_DOMAINS,
} from '@/constants/legalDomains';
import { copyTextToClipboard } from '@/utils/exportDocument';
import { createId } from '@/utils/formatters';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';
import { AssistantMessage, LegalCitation } from '@/types';

function SourceLine({ citation }: { citation: LegalCitation }) {
  const { colors, typography } = useTheme();
  return (
    <Pressable
      onPress={() => {
        if (citation.sourceUrl) void Linking.openURL(citation.sourceUrl);
      }}
      accessibilityRole={citation.sourceUrl ? 'link' : 'text'}
      style={({ pressed }) => [
        styles.sourceRow,
        {
          borderBottomColor: colors.borderSubtle,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View style={styles.sourceBody}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={[typography.micro, { color: colors.accentInk, fontWeight: '600' }]}>
            {citation.law} · {citation.article}
          </Text>
          {citation.effectiveStatus === 'suresi_doldu' || citation.effectiveStatus === 'mulga' ? (
            <Text style={[typography.micro, { color: colors.warning, fontWeight: '600' }]}>
              {citation.effectiveStatus === 'mulga' ? 'Mülga / Eski' : 'Süresi doldu'}
            </Text>
          ) : citation.effectiveStatus === 'degisik' ? (
            <Text style={[typography.micro, { color: colors.success, fontWeight: '500' }]}>
              Güncel (v{citation.version ?? 2})
            </Text>
          ) : citation.effectiveStatus === 'yururlukte' ? (
            <Text style={[typography.micro, { color: colors.textTertiary }]}>
              Yürürlükte
            </Text>
          ) : null}
        </View>
        <Text numberOfLines={1} style={[typography.caption, { color: colors.textSecondary, marginTop: 1 }]}>
          {citation.title}
        </Text>
      </View>
      {citation.sourceUrl ? (
        <Feather name="external-link" size={12} color={colors.textTertiary} />
      ) : null}
    </Pressable>
  );
}

/**
 * HAKBİL 3.0 Minimal Chat Workspace:
 * - No redundant "Asistan" header bar.
 * - Single mini Dotted AI Sphere at the top utility strip (never repeated per message).
 * - Wide, calm reading column (max 740px) with flat AI typography on #080808.
 * - Full state cycle: idle → submitting → thinking → idle.
 */
export function AssistantScreen() {
  const insets = useSafeAreaInsets();
  const { colors, typography, radius } = useTheme();
  const { isDesktop, isShortHeight, pagePaddingX } = useResponsive();
  const scrollRef = useRef<ScrollView>(null);
  const submitPulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const userRole = useAppStore((s) => s.userRole);
  const userCity = useAppStore((s) => s.userCity);
  const activeDomainId = useAppStore((s) => s.activeDomainId);
  const setActiveDomain = useAppStore((s) => s.setActiveDomain);
  const pendingQuestion = useAppStore((s) => s.pendingQuestion);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);

  const conversations = useHistoryStore((s) => s.conversations);
  const savedAnswers = useHistoryStore((s) => s.savedAnswers);
  const toggleSaveAnswer = useHistoryStore((s) => s.toggleSaveAnswer);
  const activeConversationId = useHistoryStore((s) => s.activeConversationId);
  const startNewConversation = useHistoryStore((s) => s.startNewConversation);
  const appendMessage = useHistoryStore((s) => s.appendMessage);
  const replaceLastAssistantError = useHistoryStore((s) => s.replaceLastAssistantError);

  const chatMutation = useChatMutation();
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastUserQuestion, setLastUserQuestion] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [showDomainPicker, setShowDomainPicker] = useState(false);
  const [submittingPulse, setSubmittingPulse] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [expandedProofId, setExpandedProofId] = useState<string | null>(null);

  const activeDomain = getLegalDomainById(activeDomainId);
  const activeThread = conversations.find((c) => c.id === activeConversationId);
  const messages: AssistantMessage[] = activeThread?.messages ?? [];

  const sphereState: SphereState = submittingPulse
    ? 'submitting'
    : chatMutation.isPending
    ? 'thinking'
    : 'idle';

  const starterPrompts = activeDomain
    ? activeDomain.sampleQuestions.slice(0, 3)
    : GENERAL_SAMPLE_QUESTIONS.slice(0, 3);

  useEffect(() => {
    return () => {
      if (submitPulseTimer.current) clearTimeout(submitPulseTimer.current);
    };
  }, []);

  const handleSend = async (rawQuestion?: string) => {
    const question = (rawQuestion ?? input).trim();
    if (!question || chatMutation.isPending) return;

    triggerLightHaptic();
    setInput('');
    setLastUserQuestion(question);
    setShowDomainPicker(false);

    // Brief inward contraction pulse before entering thinking state
    setSubmittingPulse(true);
    setPulseKey((k) => k + 1);
    if (submitPulseTimer.current) clearTimeout(submitPulseTimer.current);
    submitPulseTimer.current = setTimeout(() => {
      setSubmittingPulse(false);
    }, 260);

    const convId = activeConversationId ?? startNewConversation(activeDomainId);
    appendMessage(
      convId,
      {
        id: createId('u'),
        role: 'user',
        content: question,
        domainId: activeDomainId,
        createdAt: new Date().toISOString(),
      },
      question,
      activeDomainId
    );

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

    try {
      const { data, isMockData } = await chatMutation.mutateAsync({
        question,
        conversation_id: convId,
        user_context: {
          role: userRole,
          city: userCity,
          legal_domain: activeDomainId ?? undefined,
        },
      });

      triggerSuccessHaptic();
      appendMessage(
        convId,
        {
          id: data.message_id || createId('a'),
          role: 'assistant',
          content: data.answer,
          domainId: activeDomainId,
          createdAt: data.created_at || new Date().toISOString(),
          citations: data.citations,
          confidence: data.confidence,
          confidenceReason: data.confidence_reason,
          evidenceChain: data.evidence_chain,
          reliability: data.reliability,
          modelUsed: data.model_used,
          promptVersion: data.prompt_version,
          latencyMs: data.latency_ms,
          abstained: data.abstained,
          followUpQuestions: data.follow_up_questions,
          isOutOfScope: data.is_out_of_scope,
          isMockResponse: isMockData,
        },
        undefined,
        activeDomainId
      );
    } catch (err) {
      triggerWarningHaptic();
      replaceLastAssistantError(
        convId,
        err instanceof Error ? err.message : 'Yanıt alınamadı. Lütfen tekrar deneyin.'
      );
    } finally {
      setSubmittingPulse(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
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

  const findPrecedingQuestion = (idx: number): string => {
    for (let i = idx - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') return messages[i].content;
    }
    return activeThread?.title ?? 'Hukuki Soru';
  };

  const hasText = input.trim().length > 0;

  return (
    <ScreenShell edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.bottom : 0}
        style={styles.flex}
      >
        {/* Ultra-minimal top strip: single Dotted AI Sphere indicator, domain link, New Chat */}
        <View
          style={[
            styles.utilityStrip,
            {
              paddingHorizontal: isDesktop ? 28 : pagePaddingX,
              borderBottomColor:
                messages.length > 0 || showDomainPicker ? colors.borderSubtle : 'transparent',
            },
          ]}
        >
          <View style={styles.stripLeft}>
            <DotSphere size={26} state={sphereState} pulseKey={pulseKey} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Hukuk alanı seç"
              onPress={() => {
                triggerSelectionHaptic();
                setShowDomainPicker((v) => !v);
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.domainLink, { opacity: pressed ? 0.65 : 1 }]}
            >
              <Text
                numberOfLines={1}
                style={[
                  typography.captionMedium,
                  { color: activeDomain ? colors.accentInk : colors.textSecondary },
                ]}
              >
                {activeDomain ? activeDomain.shortName : 'Genel Hukuk'}
              </Text>
              <Feather
                name={showDomainPicker ? 'chevron-up' : 'chevron-down'}
                size={13}
                color={activeDomain ? colors.accentInk : colors.textTertiary}
              />
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Yeni sohbet başlat"
            onPress={() => {
              triggerLightHaptic();
              startNewConversation(activeDomainId);
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.newBtn, { opacity: pressed ? 0.65 : 1 }]}
          >
            <Feather name="plus" size={15} color={colors.textSecondary} />
            <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
              Yeni sohbet
            </Text>
          </Pressable>
        </View>

        {/* Expandable minimal domain selector strip */}
        {showDomainPicker ? (
          <View
            style={[
              styles.domainDrawer,
              {
                paddingHorizontal: isDesktop ? 28 : pagePaddingX,
                backgroundColor: colors.bg,
                borderBottomColor: colors.borderSubtle,
              },
            ]}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 14, paddingVertical: 10 }}
            >
              <Pressable
                onPress={() => {
                  triggerSelectionHaptic();
                  setActiveDomain(null);
                  setShowDomainPicker(false);
                }}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: !activeDomainId ? colors.accentInk : colors.textSecondary,
                      fontWeight: !activeDomainId ? '600' : '400',
                    },
                  ]}
                >
                  Genel Hukuk
                </Text>
              </Pressable>
              {LEGAL_DOMAINS.map((d) => {
                const selected = activeDomainId === d.id;
                return (
                  <Pressable
                    key={d.id}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setActiveDomain(d.id);
                      setShowDomainPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        typography.caption,
                        {
                          color: selected ? colors.accentInk : colors.textSecondary,
                          fontWeight: selected ? '600' : '400',
                        },
                      ]}
                    >
                      {d.shortName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Clean, wide reading column */}
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollInner,
            {
              paddingHorizontal: isDesktop ? 28 : pagePaddingX,
              justifyContent: messages.length === 0 ? 'center' : 'flex-start',
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.readingCol, isDesktop && styles.readingMax]}>
            {messages.length === 0 ? (
              <Animated.View entering={FadeIn.duration(300)} style={styles.emptyWrap}>
                <DotSphere
                  size={isShortHeight ? 112 : isDesktop ? 156 : 128}
                  state={sphereState}
                  pulseKey={pulseKey}
                />
                <Text
                  style={[
                    styles.emptyTitle,
                    {
                      color: colors.textPrimary,
                      fontSize: isDesktop ? 22 : 19,
                      marginTop: 10,
                    },
                  ]}
                >
                  Size nasıl yardımcı olabilirim?
                </Text>

                <View style={styles.starterList}>
                  {starterPrompts.map((prompt) => (
                    <Pressable
                      key={prompt}
                      accessibilityRole="button"
                      onPress={() => void handleSend(prompt)}
                      style={({ pressed }) => [
                        styles.starterRow,
                        {
                          borderBottomColor: colors.borderSubtle,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Text
                        numberOfLines={2}
                        style={[typography.bodySm, { color: colors.textSecondary, flex: 1 }]}
                      >
                        {prompt}
                      </Text>
                      <Feather name="arrow-up-right" size={14} color={colors.textTertiary} />
                    </Pressable>
                  ))}
                </View>
              </Animated.View>
            ) : (
              <View style={styles.messagesCol}>
                {messages.map((msg, idx) => {
                  if (msg.role === 'user') {
                    return (
                      <Animated.View
                        key={msg.id}
                        entering={FadeIn.duration(200)}
                        style={styles.userRow}
                      >
                        <View
                          style={[
                            styles.userBubble,
                            {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                              borderRadius: 12,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              typography.body,
                              { color: colors.textPrimary, lineHeight: 23, fontSize: 15 },
                            ]}
                          >
                            {msg.content}
                          </Text>
                        </View>
                      </Animated.View>
                    );
                  }

                  if (msg.error) {
                    return (
                      <View key={msg.id} style={styles.errorBlock}>
                        <Text style={[typography.bodySmMedium, { color: colors.accentInk }]}>
                          Yanıt alınamadı
                        </Text>
                        <Text
                          style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}
                        >
                          {msg.error}
                        </Text>
                        {lastUserQuestion ? (
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => void handleSend(lastUserQuestion)}
                            style={styles.actionBtn}
                          >
                            <Feather name="rotate-cw" size={13} color={colors.textPrimary} />
                            <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                              Tekrar dene
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  }

                  const isSaved = savedAnswers.some((s) => s.messageId === msg.id);
                  const qForSave = findPrecedingQuestion(idx);

                  return (
                    <Animated.View
                      key={msg.id}
                      entering={FadeIn.duration(260)}
                      style={[styles.aiBlock, { borderBottomColor: colors.borderSubtle }]}
                    >
                      <MarkdownText content={msg.content} />

                      {msg.reliability ? (
                        <View
                          style={{
                            marginTop: 14,
                            borderTopWidth: 1,
                            borderTopColor: colors.borderSubtle,
                            paddingTop: 10,
                            gap: 6,
                          }}
                        >
                          <Pressable
                            accessibilityRole="button"
                            onPress={() =>
                              setExpandedProofId((prev) => (prev === msg.id ? null : msg.id))
                            }
                            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
                          >
                            <Text style={[typography.micro, { color: colors.textSecondary, fontWeight: '600' }]}>
                              Güvenilirlik göstergesi: {msg.reliability.level === 'yuksek' ? 'Yüksek' : msg.reliability.level === 'orta' ? 'Orta' : 'Düşük'} ({msg.reliability.score}/100)
                              {msg.evidenceChain ? ` · ${msg.evidenceChain.length} adımlı kanıt zinciri` : ''}
                            </Text>
                            <Feather
                              name={expandedProofId === msg.id ? 'chevron-up' : 'chevron-down'}
                              size={13}
                              color={colors.textTertiary}
                            />
                          </Pressable>

                          {expandedProofId === msg.id ? (
                            <View
                              style={{
                                backgroundColor: colors.surface,
                                borderColor: colors.border,
                                borderWidth: 1,
                                borderRadius: 8,
                                padding: 10,
                                gap: 6,
                              }}
                            >
                              <Text style={[typography.micro, { color: colors.textPrimary, fontWeight: '600' }]}>
                                Kaynak Değerlendirmesi
                              </Text>
                              <Text style={[typography.micro, { color: colors.textSecondary }]}>
                                • Kaynak yeterliliği: {msg.reliability.sourceSufficiency.label} ({msg.reliability.sourceSufficiency.detail})
                              </Text>
                              <Text style={[typography.micro, { color: colors.textSecondary }]}>
                                • Kaynak güncelliği: {msg.reliability.sourceCurrency.label} ({msg.reliability.sourceCurrency.detail})
                              </Text>
                              <Text style={[typography.micro, { color: colors.textSecondary }]}>
                                • Madde eşleşmesi: {msg.reliability.articleMatch.label} ({msg.reliability.articleMatch.detail})
                              </Text>
                              <Text style={[typography.micro, { color: colors.textSecondary }]}>
                                • Çelişki kontrolü: {msg.reliability.conflictCheck.label} ({msg.reliability.conflictCheck.detail})
                              </Text>
                              {msg.evidenceChain && msg.evidenceChain.length > 0 ? (
                                <View style={{ marginTop: 4, gap: 3 }}>
                                  <Text style={[typography.micro, { color: colors.textPrimary, fontWeight: '600' }]}>
                                    Hukuki Kanıt Zinciri
                                  </Text>
                                  {msg.evidenceChain.map((s) => (
                                    <Text key={s.step} style={[typography.micro, { color: colors.textTertiary }]}>
                                      {s.step}. {s.name}: {s.summary}
                                    </Text>
                                  ))}
                                </View>
                              ) : null}
                              <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 4, fontStyle: 'italic' }]}>
                                {msg.reliability.disclaimer}
                              </Text>
                              {msg.modelUsed ? (
                                <Text style={[typography.micro, { color: colors.textTertiary }]}>
                                  Model: {msg.modelUsed} {msg.latencyMs ? `· ${msg.latencyMs} ms` : ''}
                                </Text>
                              ) : null}
                            </View>
                          ) : null}
                        </View>
                      ) : null}

                      {msg.citations && msg.citations.length > 0 ? (
                        <View style={styles.sourcesBlock}>
                          <Text
                            style={[
                              typography.micro,
                              { color: colors.textTertiary, fontWeight: '600', marginBottom: 4 },
                            ]}
                          >
                            Kaynaklar
                          </Text>
                          {msg.citations.map((c, cIdx) => (
                            <SourceLine key={`${c.article}_${cIdx}`} citation={c} />
                          ))}
                        </View>
                      ) : null}

                      <View style={styles.aiActions}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleCopy(msg.id, msg.content)}
                          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.65 : 1 }]}
                        >
                          <Feather
                            name={copiedId === msg.id ? 'check' : 'copy'}
                            size={13}
                            color={copiedId === msg.id ? colors.success : colors.textTertiary}
                          />
                          <Text
                            style={[
                              typography.micro,
                              {
                                color: copiedId === msg.id ? colors.success : colors.textTertiary,
                              },
                            ]}
                          >
                            {copiedId === msg.id ? 'Kopyalandı' : 'Kopyala'}
                          </Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            triggerSelectionHaptic();
                            toggleSaveAnswer({
                              conversationId: activeThread?.id ?? '',
                              messageId: msg.id,
                              question: qForSave,
                              answer: msg.content,
                              domainId: msg.domainId,
                              citations: msg.citations,
                            });
                          }}
                          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.65 : 1 }]}
                        >
                          <Feather
                            name="bookmark"
                            size={13}
                            color={isSaved ? colors.accentInk : colors.textTertiary}
                          />
                          <Text
                            style={[
                              typography.micro,
                              { color: isSaved ? colors.accentInk : colors.textTertiary },
                            ]}
                          >
                            {isSaved ? 'Kaydedildi' : 'Kaydet'}
                          </Text>
                        </Pressable>

                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleSend(qForSave)}
                          style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.65 : 1 }]}
                        >
                          <Feather name="rotate-cw" size={13} color={colors.textTertiary} />
                          <Text style={[typography.micro, { color: colors.textTertiary }]}>
                            Yeniden oluştur
                          </Text>
                        </Pressable>
                      </View>

                      {msg.followUpQuestions && msg.followUpQuestions.length > 0 ? (
                        <View style={styles.followList}>
                          {msg.followUpQuestions.map((fq) => (
                            <Pressable
                              key={fq}
                              accessibilityRole="button"
                              onPress={() => void handleSend(fq)}
                              style={({ pressed }) => [
                                styles.followRow,
                                { opacity: pressed ? 0.65 : 1 },
                              ]}
                            >
                              <Text
                                numberOfLines={1}
                                style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}
                              >
                                {fq}
                              </Text>
                              <Feather name="arrow-right" size={12} color={colors.accentInk} />
                            </Pressable>
                          ))}
                        </View>
                      ) : null}
                    </Animated.View>
                  );
                })}

                {chatMutation.isPending ? (
                  <View style={styles.thinkingRow}>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Yanıt hazırlanıyor...
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Pinned Bottom Composer */}
        <View
          style={[
            styles.composerOuter,
            {
              paddingHorizontal: isDesktop ? 28 : pagePaddingX,
              backgroundColor: colors.bg,
            },
          ]}
        >
          <View style={[styles.composerWrap, isDesktop && styles.readingMax]}>
            <View
              style={[
                styles.composerBox,
                {
                  backgroundColor: colors.surface,
                  borderColor: focused ? colors.borderStrong : colors.border,
                  borderRadius: 12,
                },
              ]}
            >
              <TextInput
                value={input}
                onChangeText={setInput}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Hukuki sorunuzu buraya yazın..."
                placeholderTextColor={colors.textTertiary}
                multiline
                maxLength={1200}
                accessibilityLabel="Hukuki sorunuzu buraya yazın"
                style={[styles.composerInput, { color: colors.textPrimary }]}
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
                disabled={!hasText || chatMutation.isPending}
                onPress={() => void handleSend()}
                style={({ pressed }) => [
                  styles.sendBtn,
                  {
                    backgroundColor:
                      hasText && !chatMutation.isPending
                        ? colors.accent
                        : colors.surfaceElevated,
                    borderRadius: radius.sm,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Feather
                  name="arrow-up"
                  size={17}
                  color={hasText && !chatMutation.isPending ? '#F5F5F5' : colors.textTertiary}
                />
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minHeight: 0,
  },
  utilityStrip: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    flexShrink: 0,
  },
  stripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  domainLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  domainDrawer: {
    borderBottomWidth: 1,
    flexShrink: 0,
  },
  scrollInner: {
    flexGrow: 1,
    paddingTop: 18,
    paddingBottom: 24,
  },
  readingCol: {
    width: '100%',
  },
  readingMax: {
    maxWidth: 740,
    alignSelf: 'center',
    width: '100%',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  emptyTitle: {
    fontWeight: '400',
    letterSpacing: -0.35,
    textAlign: 'center',
  },
  starterList: {
    width: '100%',
    maxWidth: 460,
    marginTop: 28,
  },
  starterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  messagesCol: {
    gap: 24,
    paddingBottom: 8,
  },
  userRow: {
    alignItems: 'flex-end',
  },
  userBubble: {
    maxWidth: '82%',
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  aiBlock: {
    width: '100%',
    paddingBottom: 20,
    borderBottomWidth: 1,
  },
  sourcesBlock: {
    marginTop: 18,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  sourceBody: {
    flex: 1,
    minWidth: 0,
  },
  aiActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
    marginTop: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 28,
  },
  followList: {
    marginTop: 12,
    gap: 2,
  },
  followRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  errorBlock: {
    paddingVertical: 10,
    gap: 4,
  },
  thinkingRow: {
    paddingVertical: 6,
  },
  composerOuter: {
    paddingTop: 8,
    paddingBottom: 14,
    flexShrink: 0,
  },
  composerWrap: {
    width: '100%',
  },
  composerBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 7,
    paddingVertical: 7,
    gap: 10,
  },
  composerInput: {
    flex: 1,
    minHeight: 38,
    maxHeight: 112,
    fontSize: 15,
    lineHeight: 21,
    paddingTop: 7,
    paddingBottom: 7,
  },
  sendBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
