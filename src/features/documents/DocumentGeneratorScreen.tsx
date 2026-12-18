import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { DisclaimerBanner, SectionHeader, StatusIndicator } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useDocumentDraftMutation } from '@/hooks/useQueries';
import { DOCUMENT_TEMPLATES } from '@/utils/petitionTemplates';
import { copyTextToClipboard, exportDocumentAsPdf, sharePlainText } from '@/utils/exportDocument';
import { createId } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { DocumentTemplateId } from '@/types';

export function DocumentGeneratorScreen() {
  const { colors, typography, radius } = useTheme();
  const mockMode = useAppStore((s) => s.mockMode);
  const pendingDraftPreset = useAppStore((s) => s.pendingDraftPreset);
  const setPendingDraftPreset = useAppStore((s) => s.setPendingDraftPreset);
  const addDocument = useHistoryStore((s) => s.addDocument);
  const mutation = useDocumentDraftMutation();

  const [selectedId, setSelectedId] = useState<DocumentTemplateId>('kira_artis_itiraz');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [draftText, setDraftText] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeTemplate =
    DOCUMENT_TEMPLATES.find((t) => t.id === selectedId) ?? DOCUMENT_TEMPLATES[0];

  useEffect(() => {
    if (pendingDraftPreset) {
      setSelectedId(pendingDraftPreset.templateId);
      setFields(pendingDraftPreset.fields);
      setPendingDraftPreset(null);
      setDraftText('');
    }
  }, [pendingDraftPreset, setPendingDraftPreset]);

  const handleSelectTemplate = (id: DocumentTemplateId) => {
    triggerSelectionHaptic();
    setSelectedId(id);
    setFields({});
    setDraftText('');
    setFeedbackMsg(null);
    setErrorMsg(null);
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const { data, isMockData } = await mutation.mutateAsync({
        template_id: selectedId,
        fields,
        tone: 'resmi',
      });
      setDraftText(data.content);
      addDocument({
        id: data.id || createId('doc'),
        createdAt: data.created_at || new Date().toISOString(),
        templateId: selectedId,
        title: data.title,
        content: data.content,
        isMockData,
      });
      triggerSuccessHaptic();
      setFeedbackMsg('Taslak oluşturuldu ve Geçmiş’e kaydedildi.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Taslak oluşturulamadı.');
    }
  };

  const handleCopy = async () => {
    if (!draftText) return;
    const ok = await copyTextToClipboard(draftText);
    if (ok) {
      triggerSuccessHaptic();
      setFeedbackMsg('Taslak panoya kopyalandı.');
    }
  };

  const handleShare = async () => {
    if (!draftText) return;
    triggerLightHaptic();
    await sharePlainText(activeTemplate.title, draftText);
  };

  const handleExport = async () => {
    if (!draftText) return;
    const res = await exportDocumentAsPdf(activeTemplate.title, draftText);
    if (res === 'downloaded') setFeedbackMsg('Taslak metin dosyası olarak indirildi.');
    else if (res === 'shared' || res === 'printed') setFeedbackMsg('PDF dışa aktarma tamamlandı.');
    else setErrorMsg('Dışa aktarma işlemi tamamlanamadı.');
  };

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Dilekçe Taslağı"
        subtitle="Düzenlenebilir taslak metin oluşturucu"
        showBack
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SectionHeader title="Belge Türü" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templateStrip}
          >
            {DOCUMENT_TEMPLATES.map((tpl) => {
              const active = tpl.id === selectedId;
              return (
                <Pressable
                  key={tpl.id}
                  accessibilityRole="button"
                  onPress={() => handleSelectTemplate(tpl.id)}
                  style={[
                    styles.tplBtn,
                    {
                      backgroundColor: active ? colors.accentSoft : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.bodySmMedium,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {tpl.shortTitle}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Card style={{ marginTop: 14 }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              {activeTemplate.title}
            </Text>
            <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
              {activeTemplate.legalBasis} · {activeTemplate.description}
            </Text>

            <View style={{ marginTop: 16, gap: 12 }}>
              {activeTemplate.fields.map((field) => (
                <TextInputField
                  key={field.key}
                  label={field.label}
                  value={fields[field.key] ?? ''}
                  onChangeText={(value) => setFields((prev) => ({ ...prev, [field.key]: value }))}
                  placeholder={field.placeholder}
                  keyboardType={field.keyboardType}
                  multiline={field.multiline}
                />
              ))}
            </View>
          </Card>

          {errorMsg ? (
            <Card tone="danger" style={{ marginTop: 12 }}>
              <Text style={[typography.bodySm, { color: colors.danger }]}>{errorMsg}</Text>
            </Card>
          ) : null}

          <Button
            title={mutation.isPending ? 'Oluşturuluyor…' : 'Taslak Oluştur'}
            onPress={() => void handleGenerate()}
            loading={mutation.isPending}
            fullWidth
            style={{ marginTop: 14 }}
          />

          {draftText ? (
            <View style={{ marginTop: 24, gap: 12 }}>
              <View style={styles.previewHeader}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Taslak Önizleme (Düzenlenebilir)
                </Text>
                <StatusIndicator
                  label={mockMode ? 'TASLAK · Örnek Mod' : 'TASLAK'}
                  tone="warning"
                />
              </View>

              <TextInputField
                value={draftText}
                onChangeText={setDraftText}
                multiline
                style={{ minHeight: 260, fontSize: 13.5, lineHeight: 21 }}
                accessibilityLabel="Oluşturulan taslak belge metni"
              />

              {feedbackMsg ? (
                <Text style={[typography.captionMedium, { color: colors.success }]}>
                  {feedbackMsg}
                </Text>
              ) : null}

              <View style={styles.actionGrid}>
                <Button
                  title="Kopyala"
                  variant="secondary"
                  size="sm"
                  icon={<Feather name="copy" size={14} color={colors.textPrimary} />}
                  onPress={() => void handleCopy()}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Paylaş"
                  variant="secondary"
                  size="sm"
                  icon={<Feather name="share-2" size={14} color={colors.textPrimary} />}
                  onPress={() => void handleShare()}
                  style={{ flex: 1 }}
                />
                <Button
                  title={Platform.OS === 'web' ? 'İndir' : 'PDF'}
                  variant="outline"
                  size="sm"
                  icon={<Feather name="download" size={14} color={colors.textPrimary} />}
                  onPress={() => void handleExport()}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : null}

          <View style={{ marginTop: 22 }}>
            <DisclaimerBanner text="Oluşturulan tüm belgeler yalnızca taslak niteliğindedir. Göndermeden önce tutar, tarih, adres ve kimlik bilgilerini doğrulayınız; resmi ihtarname süreçleri için noter veya avukat desteği alınız." />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 32,
  },
  templateStrip: {
    gap: 8,
    paddingBottom: 4,
  },
  tplBtn: {
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 8,
  },
});
