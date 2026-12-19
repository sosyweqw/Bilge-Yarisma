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
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { DisclaimerBanner, SectionHeader } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useDocumentDraftMutation } from '@/hooks/useQueries';
import { motion } from '@/theme/tokens';
import { DOCUMENT_TEMPLATES } from '@/utils/petitionTemplates';
import { copyTextToClipboard, exportDocumentAsPdf, sharePlainText } from '@/utils/exportDocument';
import { createId } from '@/utils/formatters';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { DocumentTemplateId } from '@/types';

const SAMPLE_FIELDS: Record<DocumentTemplateId, Record<string, string>> = {
  kira_artis_itiraz: {
    tenantName: 'Ayşe Yılmaz',
    landlordName: 'Mehmet Demir',
    propertyAddress: 'Kadıköy / İstanbul',
    contractDate: '01.07.2023',
    currentRent: '20000',
    requestedRent: '34000',
    legalLimitPercent: '43,23',
    legalMaxRent: '28646',
  },
  depozito_iade: {
    tenantName: 'Ayşe Yılmaz',
    landlordName: 'Mehmet Demir',
    propertyAddress: 'Beşiktaş / İstanbul',
    evacuationDate: '15.12.2026',
    depositAmount: '40000',
    ibanNote: 'TR00 0000 0000 0000 0000 0000 00',
  },
  tamirat_bildirim: {
    tenantName: 'Ayşe Yılmaz',
    landlordName: 'Mehmet Demir',
    propertyAddress: 'Çankaya / Ankara',
    issueDescription: 'Kombi ana kartı arızalandığı için evde ısınma ve sıcak su sağlanamıyor.',
    deadlineDays: '7',
  },
  tespit_on_ihtar: {
    senderName: 'Mehmet Demir',
    recipientName: 'Ayşe Yılmaz',
    propertyAddress: 'Bornova / İzmir',
    contractDate: '01.09.2020',
    currentRent: '16000',
    proposedRent: '24000',
  },
};

export function DocumentGeneratorScreen() {
  const insets = useSafeAreaInsets();
  const { colors, typography, radius } = useTheme();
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

  const handleFillSample = () => {
    triggerLightHaptic();
    setFields(SAMPLE_FIELDS[selectedId]);
    setErrorMsg(null);
    setFeedbackMsg('Örnek bilgiler dolduruldu. İstediğiniz alanı düzenleyebilirsiniz.');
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
      setFeedbackMsg('Taslak hazırlandı ve Geçmiş bölümüne kaydedildi.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Taslak oluşturulamadı.');
    }
  };

  const handleCopy = async () => {
    if (!draftText) return;
    const ok = await copyTextToClipboard(draftText);
    if (ok) {
      triggerSuccessHaptic();
      setFeedbackMsg('Metin kopyalandı. İstediğiniz yere yapıştırabilirsiniz.');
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
    if (res === 'downloaded') setFeedbackMsg('Dosya indirildi.');
    else if (res === 'shared' || res === 'printed') setFeedbackMsg('PDF hazırlandı.');
    else setErrorMsg('Dışa aktarma tamamlanamadı.');
  };

  return (
    <ScreenShell edges={['top']} maxWidth={920}>
      <HeaderBar
        title="Hazır Yazı Oluştur"
        subtitle="Birkaç bilgiyle mektubunuzu hazırlayın"
        showBack
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: 36 + Math.max(insets.bottom, 12) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SectionHeader title="1. Hangi yazıyı hazırlamak istiyorsunuz?" />
          <View style={styles.tplGrid}>
            {DOCUMENT_TEMPLATES.map((tpl) => {
              const active = tpl.id === selectedId;
              return (
                <Pressable
                  key={tpl.id}
                  accessibilityRole="button"
                  onPress={() => handleSelectTemplate(tpl.id)}
                  style={({ pressed }) => [
                    styles.tplCard,
                    {
                      backgroundColor: pressed
                        ? colors.surfacePressed
                        : active
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: active ? colors.accent : colors.border,
                      borderRadius: radius.md,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.bodySmMedium,
                      { color: active ? colors.accentInk : colors.textPrimary },
                    ]}
                  >
                    {tpl.shortTitle}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}
                  >
                    {tpl.description}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ marginTop: 22 }}>
            <View style={styles.step2Header}>
              <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 15 }]}>
                2. Bilgileri doldurun
              </Text>
              <Pressable accessibilityRole="button" onPress={handleFillSample} hitSlop={8}>
                <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                  Örnek doldur
                </Text>
              </Pressable>
            </View>

            <Card style={{ gap: 12 }}>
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
              {Object.keys(fields).length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setFields({});
                    setDraftText('');
                    setFeedbackMsg(null);
                  }}
                  style={styles.clearLink}
                >
                  <Text style={[typography.caption, { color: colors.textTertiary }]}>
                    Alanları temizle
                  </Text>
                </Pressable>
              ) : null}
            </Card>
          </View>

          {errorMsg ? (
            <Text style={[typography.captionMedium, { color: colors.danger, marginTop: 10 }]}>
              {errorMsg}
            </Text>
          ) : null}

          <Button
            title={mutation.isPending ? 'Hazırlanıyor...' : 'Taslağı Oluştur'}
            onPress={() => void handleGenerate()}
            loading={mutation.isPending}
            fullWidth
            style={{ marginTop: 16 }}
          />

          {draftText ? (
            <Animated.View
              entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
              style={{ marginTop: 26, gap: 12 }}
            >
              <View style={styles.previewHeader}>
                <Text style={[typography.h3, { color: colors.textPrimary, fontSize: 15 }]}>
                  3. Hazır taslağınız
                </Text>
                <Text style={[typography.captionMedium, { color: colors.warning }]}>
                  Düzenlenebilir taslak
                </Text>
              </View>

              <Card>
                <TextInputField
                  value={draftText}
                  onChangeText={setDraftText}
                  multiline
                  style={{ minHeight: 240, fontSize: 13.5, lineHeight: 21 }}
                  accessibilityLabel="Düzenlenebilir taslak belge"
                />
              </Card>

              {feedbackMsg ? (
                <View
                  style={[
                    styles.toast,
                    {
                      backgroundColor: colors.successSoft,
                      borderColor: colors.successBorder,
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Feather name="check" size={14} color={colors.success} />
                  <Text style={[typography.captionMedium, { color: colors.success, flex: 1 }]}>
                    {feedbackMsg}
                  </Text>
                </View>
              ) : null}

              <View style={styles.actionGrid}>
                <Button
                  title="Kopyala"
                  variant="primary"
                  size="sm"
                  icon={<Feather name="copy" size={13} color={colors.textInverse} />}
                  onPress={() => void handleCopy()}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Paylaş"
                  variant="secondary"
                  size="sm"
                  icon={<Feather name="share-2" size={13} color={colors.textPrimary} />}
                  onPress={() => void handleShare()}
                  style={{ flex: 1 }}
                />
                <Button
                  title={Platform.OS === 'web' ? 'İndir' : 'PDF'}
                  variant="outline"
                  size="sm"
                  icon={<Feather name="download" size={13} color={colors.textPrimary} />}
                  onPress={() => void handleExport()}
                  style={{ flex: 1 }}
                />
              </View>
            </Animated.View>
          ) : null}

          <View style={{ marginTop: 24 }}>
            <DisclaimerBanner text="Hazırlanan metin bir taslaktır. Göndermeden önce ad, tarih ve tutar bilgilerini kontrol edin; resmi ihtar için noter veya avukata danışın." />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  tplGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tplCard: {
    width: '48.2%',
    flexGrow: 1,
    borderWidth: 1,
    padding: 13,
  },
  step2Header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  clearLink: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  actionGrid: {
    flexDirection: 'row',
    gap: 8,
  },
});
