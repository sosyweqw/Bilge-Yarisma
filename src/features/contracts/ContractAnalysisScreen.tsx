import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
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
import { useContractAnalysisMutation } from '@/hooks/useQueries';
import { maskSensitiveTurkishData } from '@/utils/piiMasker';
import { SAMPLE_CONTRACT_TEXT } from '@/utils/sampleData';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/utils/haptics';
import { ContractAnalysisResult, RiskLevel } from '@/types';

const RISK_META: Record<RiskLevel, { label: string; tone: 'danger' | 'warning' | 'success' | 'neutral' }> = {
  yuksek: { label: 'Yüksek Risk', tone: 'danger' },
  orta: { label: 'Orta Risk', tone: 'warning' },
  dusuk: { label: 'Düşük Risk', tone: 'neutral' },
  bilgi: { label: 'Bilgi Notu', tone: 'success' },
};

export function ContractAnalysisScreen() {
  const { colors, typography, radius } = useTheme();
  const mockMode = useAppStore((s) => s.mockMode);
  const addContractAnalysis = useHistoryStore((s) => s.addContractAnalysis);
  const mutation = useContractAnalysisMutation();

  const [sourceType, setSourceType] = useState<'text' | 'pdf' | 'image'>('text');
  const [rawText, setRawText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedMimeType, setSelectedMimeType] = useState<string | undefined>(undefined);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [showMaskedPreview, setShowMaskedPreview] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ContractAnalysisResult | null>(null);

  const piiResult = useMemo(() => maskSensitiveTurkishData(rawText), [rawText]);

  const handlePickPdf = async () => {
    setErrorMsg(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      setSourceType('pdf');
      setSelectedFileName(asset.name);
      setSelectedMimeType(asset.mimeType ?? 'application/pdf');
      triggerSuccessHaptic();
    } catch {
      setErrorMsg('Belge seçici açılamadı.');
    }
  };

  const handlePickGallery = async () => {
    setErrorMsg(null);
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setErrorMsg('Galeriden sözleşme görseli seçmek için izin verilmelidir.');
          return;
        }
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      setSourceType('image');
      setSelectedFileName(asset.fileName ?? 'galeri_sozlesme.jpg');
      setSelectedMimeType(asset.mimeType ?? 'image/jpeg');
      triggerSuccessHaptic();
    } catch {
      setErrorMsg('Galeri erişimi sağlanamadı.');
    }
  };

  const handleOpenCamera = async () => {
    setErrorMsg(null);
    if (Platform.OS === 'web') {
      setErrorMsg('Kamera ile tarama Android ve iOS cihazlarda desteklenir. Web önizlemesinde dosya veya metin yükleyebilirsiniz.');
      return;
    }
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg('Belge fotoğraflamak için kamera izni verilmelidir.');
        return;
      }
      const captured = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (captured.canceled || !captured.assets?.length) return;
      const asset = captured.assets[0];
      setSourceType('image');
      setSelectedFileName(asset.fileName ?? 'kamera_sozlesme.jpg');
      setSelectedMimeType(asset.mimeType ?? 'image/jpeg');
      triggerSuccessHaptic();
    } catch {
      setErrorMsg('Kamera açılamadı.');
    }
  };

  const handleLoadSample = () => {
    triggerLightHaptic();
    setSourceType('text');
    setSelectedFileName('Örnek Konut Kira Sözleşmesi');
    setRawText(SAMPLE_CONTRACT_TEXT);
    setErrorMsg(null);
  };

  const handleAnalyze = async () => {
    setErrorMsg(null);
    if (!consentAccepted) {
      setErrorMsg('Analiz öncesinde açık gizlilik ve veri işleme onayını işaretlemeniz gerekir.');
      return;
    }
    if (sourceType === 'text' && !rawText.trim()) {
      setErrorMsg('Lütfen sözleşme metnini yapıştırın veya örnek sözleşmeyi yükleyin.');
      return;
    }
    if (sourceType !== 'text' && !selectedFileName) {
      setErrorMsg('Lütfen bir PDF veya görsel belge seçin.');
      return;
    }

    try {
      const { data, isMockData } = await mutation.mutateAsync({
        text: sourceType === 'text' ? piiResult.maskedText : undefined,
        file_name: selectedFileName ?? 'Sözleşme Metni',
        source_type: sourceType,
        mime_type: selectedMimeType,
        consent_accepted: true,
        pii_already_masked: sourceType === 'text',
      });

      const fullResult: ContractAnalysisResult = {
        ...data,
        piiSummary: sourceType === 'text' ? piiResult.summary : data.piiSummary,
        isMockData,
      };
      setResult(fullResult);
      addContractAnalysis(fullResult);
      triggerSuccessHaptic();
    } catch (err) {
      triggerWarningHaptic();
      setErrorMsg(err instanceof Error ? err.message : 'Sözleşme analizi tamamlanamadı.');
    }
  };

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Sözleşme Analizi"
        subtitle={mockMode ? 'Örnek Mod · Yerel ön kontrol' : 'FastAPI + BİLGE analiz'}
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
          {/* Upload Source Buttons */}
          <SectionHeader title="Belge Kaynağı" />
          <View style={styles.sourceGrid}>
            <Card
              onPress={handlePickPdf}
              tone={sourceType === 'pdf' && selectedFileName ? 'accent' : 'default'}
              style={styles.sourceBtn}
              accessibilityLabel="PDF belge yükle"
            >
              <Feather name="file" size={18} color={colors.textPrimary} />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 6 }]}>
                PDF Seç
              </Text>
            </Card>
            <Card
              onPress={handlePickGallery}
              tone={sourceType === 'image' && selectedFileName ? 'accent' : 'default'}
              style={styles.sourceBtn}
              accessibilityLabel="Galeriden fotoğraf seç"
            >
              <Feather name="image" size={18} color={colors.textPrimary} />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 6 }]}>
                Galeri
              </Text>
            </Card>
            <Card
              onPress={handleOpenCamera}
              style={styles.sourceBtn}
              accessibilityLabel="Kamera ile tara"
            >
              <Feather name="camera" size={18} color={colors.textPrimary} />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 6 }]}>
                Kamera
              </Text>
            </Card>
          </View>

          {selectedFileName && sourceType !== 'text' ? (
            <Card tone="elevated" style={{ marginTop: 12 }}>
              <View style={styles.fileRow}>
                <Feather
                  name={sourceType === 'pdf' ? 'file-text' : 'image'}
                  size={18}
                  color={colors.accent}
                />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    {selectedFileName}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textTertiary }]}>
                    {sourceType.toUpperCase()} · Analize hazır
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Seçili dosyayı kaldır"
                  onPress={() => {
                    setSelectedFileName(null);
                    setSourceType('text');
                  }}
                >
                  <Feather name="x" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>
            </Card>
          ) : null}

          {/* Plain Text Input */}
          <View style={{ marginTop: 20 }}>
            <View style={styles.textHeader}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                veya Sözleşme Metnini Yapıştırın
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={handleLoadSample}
                hitSlop={8}
              >
                <Text style={[typography.captionMedium, { color: colors.accent }]}>
                  Örnek Yükle
                </Text>
              </Pressable>
            </View>
            <TextInputField
              value={rawText}
              onChangeText={(t) => {
                setRawText(t);
                setSourceType('text');
                if (!t.trim()) setSelectedFileName(null);
              }}
              placeholder="Sözleşme maddelerini buraya yapıştırın…"
              multiline
              style={{ minHeight: 150 }}
              accessibilityLabel="Sözleşme metni alanı"
            />
          </View>

          {/* PII Masking Preview */}
          {sourceType === 'text' && piiResult.summary.total > 0 ? (
            <Card tone="elevated" style={{ marginTop: 12 }}>
              <View style={styles.piiHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    Otomatik kişisel veri maskeleme hazır
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    {piiResult.summary.total} öğe gizlenecek (TC: {piiResult.summary.tcKimlik} · IBAN: {piiResult.summary.iban} · Tel: {piiResult.summary.phone} · E-posta: {piiResult.summary.email} · Adres: {piiResult.summary.address})
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowMaskedPreview((v) => !v)}
                  style={{ marginLeft: 8 }}
                >
                  <Text style={[typography.captionMedium, { color: colors.accent }]}>
                    {showMaskedPreview ? 'Gizle' : 'Önizle'}
                  </Text>
                </Pressable>
              </View>
              {showMaskedPreview ? (
                <Text
                  style={[
                    typography.mono,
                    { color: colors.textSecondary, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border },
                  ]}
                >
                  {piiResult.maskedText}
                </Text>
              ) : null}
            </Card>
          ) : null}

          {/* Explicit Consent */}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consentAccepted }}
            onPress={() => {
              triggerSelectionHaptic();
              setConsentAccepted((v) => !v);
            }}
            style={[
              styles.consentBox,
              {
                borderColor: consentAccepted ? colors.accent : colors.border,
                backgroundColor: colors.surface,
                borderRadius: radius.md,
              },
            ]}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: consentAccepted ? colors.accent : colors.borderStrong,
                  backgroundColor: consentAccepted ? colors.accent : 'transparent',
                },
              ]}
            >
              {consentAccepted ? <Feather name="check" size={14} color={colors.textInverse} /> : null}
            </View>
            <Text style={[typography.caption, { color: colors.textSecondary, flex: 1 }]}>
              Sözleşmenin risk ön kontrolü amacıyla işlenmesini onaylıyorum. Metin analizinde
              TC kimlik, IBAN, telefon, e-posta ve etiketli adres satırları gönderim öncesi
              otomatik maskelenir.
            </Text>
          </Pressable>

          {errorMsg ? (
            <Card tone="danger" style={{ marginTop: 12 }}>
              <Text style={[typography.bodySm, { color: colors.danger }]}>{errorMsg}</Text>
            </Card>
          ) : null}

          <Button
            title={mutation.isPending ? 'Analiz ediliyor…' : 'Sözleşmeyi Analiz Et'}
            onPress={() => void handleAnalyze()}
            loading={mutation.isPending}
            fullWidth
            style={{ marginTop: 14 }}
          />

          {/* Analysis Output */}
          {result ? (
            <View style={{ marginTop: 26, gap: 12 }}>
              <SectionHeader title="Analiz Sonucu" />
              <Card tone="elevated">
                <View style={styles.resultTop}>
                  <Text style={[typography.h3, { color: colors.textPrimary, flex: 1 }]}>
                    {result.fileName}
                  </Text>
                  <StatusIndicator
                    label={result.isMockData ? 'Örnek Mod' : 'Backend Analizi'}
                    tone={result.isMockData ? 'warning' : 'success'}
                  />
                </View>
                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                  {result.extractedClauseCount} madde incelendi · {result.risks.length} potansiyel risk · {result.piiSummary.total} kişisel veri maskelendi
                </Text>
                <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 10 }]}>
                  {result.summary}
                </Text>
              </Card>

              {result.risks.map((risk) => {
                const meta = RISK_META[risk.riskLevel];
                return (
                  <Card
                    key={risk.id}
                    tone={risk.riskLevel === 'yuksek' ? 'danger' : risk.riskLevel === 'orta' ? 'warning' : 'default'}
                  >
                    <View style={styles.resultTop}>
                      <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                        {risk.clauseNumber}
                      </Text>
                      <StatusIndicator label={meta.label} tone={meta.tone} />
                    </View>
                    <Text style={[typography.h3, { color: colors.textPrimary, marginTop: 8 }]}>
                      {risk.issueTitle}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                      {risk.clauseText}
                    </Text>
                    <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 8 }]}>
                      {risk.explanation}
                    </Text>
                    <View style={[styles.riskMeta, { borderTopColor: colors.border }]}>
                      <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                        Dayanak: {risk.legalBasis}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                        Öneri: {risk.recommendation}
                      </Text>
                    </View>
                  </Card>
                );
              })}

              {result.warnings.length > 0 ? (
                <Card>
                  <Text style={[typography.h3, { color: colors.textPrimary, marginBottom: 6 }]}>
                    Önemli Uyarılar
                  </Text>
                  {result.warnings.map((w, i) => (
                    <Text key={i} style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                      • {w}
                    </Text>
                  ))}
                </Card>
              ) : null}
            </View>
          ) : null}

          <View style={{ marginTop: 22 }}>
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
    paddingTop: 18,
    paddingBottom: 32,
  },
  sourceGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  sourceBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  piiHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  consentBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    padding: 13,
    marginTop: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  riskMeta: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
