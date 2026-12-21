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
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import {
  DisclaimerBanner,
  GroupedList,
  HairlineDivider,
  SectionHeader,
  StatusIndicator,
} from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useContractAnalysisMutation } from '@/hooks/useQueries';
import { motion } from '@/theme/tokens';
import { maskSensitiveTurkishData } from '@/utils/piiMasker';
import { SAMPLE_CONTRACT_TEXT } from '@/utils/sampleData';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';
import { ContractAnalysisResult, RiskLevel } from '@/types';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_DOC_EXTENSIONS = ['.pdf', '.txt'];
const ALLOWED_IMG_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function readAssetAsBase64(uri: string, webFile?: Blob): Promise<string> {
  if (Platform.OS === 'web') {
    const blob = webFile ?? (await (await fetch(uri)).blob());
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error('Dosya tarayıcıda okunamadı.'));
      reader.readAsDataURL(blob);
    });
  }
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
}

const RISK_META: Record<RiskLevel, { label: string; tone: 'danger' | 'warning' | 'success' | 'neutral' }> = {
  yuksek: { label: 'Yüksek risk', tone: 'danger' },
  orta: { label: 'Orta risk', tone: 'warning' },
  dusuk: { label: 'Düşük risk', tone: 'neutral' },
  bilgi: { label: 'Bilgi', tone: 'success' },
};

export function ContractAnalysisScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius } = useTheme();
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);
  const addContractAnalysis = useHistoryStore((s) => s.addContractAnalysis);
  const mutation = useContractAnalysisMutation();

  const [sourceType, setSourceType] = useState<'text' | 'pdf' | 'image'>('text');
  const [rawText, setRawText] = useState('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileSize, setSelectedFileSize] = useState<number | null>(null);
  const [selectedMimeType, setSelectedMimeType] = useState<string | undefined>(undefined);
  const [selectedFileBase64, setSelectedFileBase64] = useState<string | undefined>(undefined);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [showMaskedPreview, setShowMaskedPreview] = useState(false);
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ContractAnalysisResult | null>(null);

  const piiResult = useMemo(() => maskSensitiveTurkishData(rawText), [rawText]);
  const hasInput = sourceType === 'text' ? Boolean(rawText.trim()) : Boolean(selectedFileName && selectedFileBase64);
  const activeStep = result ? 3 : hasInput && consentAccepted ? 2 : 1;

  const clearSelectedFile = () => {
    setSelectedFileName(null);
    setSelectedFileSize(null);
    setSelectedMimeType(undefined);
    setSelectedFileBase64(undefined);
    setSourceType('text');
  };

  const handlePickPdf = async () => {
    setErrorMsg(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      const lowerName = (asset.name || '').toLowerCase();
      const validExt = ALLOWED_DOC_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
      const mime = asset.mimeType ?? (lowerName.endsWith('.txt') ? 'text/plain' : 'application/pdf');
      if (!validExt && mime !== 'application/pdf' && mime !== 'text/plain') {
        setErrorMsg('Yalnızca PDF (.pdf) veya düz metin (.txt) dosyası yükleyebilirsiniz.');
        return;
      }
      if (asset.size && asset.size > MAX_FILE_BYTES) {
        setErrorMsg(`Dosya boyutu çok büyük (${formatFileSize(asset.size)}). En fazla 5 MB yüklenebilir.`);
        return;
      }

      const webBlob = (asset as unknown as { file?: Blob }).file;
      const base64 = await readAssetAsBase64(asset.uri, webBlob);
      const estimatedBytes = asset.size ?? Math.round((base64.length * 3) / 4);
      if (estimatedBytes > MAX_FILE_BYTES) {
        setErrorMsg('Dosya boyutu 5 MB sınırını aşıyor.');
        return;
      }

      setSourceType('pdf');
      setSelectedFileName(asset.name);
      setSelectedFileSize(estimatedBytes);
      setSelectedMimeType(mime);
      setSelectedFileBase64(base64);
      setResult(null);
      triggerSuccessHaptic();
    } catch {
      setErrorMsg('Dosya okunamadı. Lütfen geçerli bir PDF veya metin dosyası seçin.');
    }
  };

  const handlePickGallery = async () => {
    setErrorMsg(null);
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setErrorMsg('Fotoğraf seçmek için galeri izni gerekiyor.');
          return;
        }
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        base64: true,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      const name = asset.fileName ?? 'galeri_sozlesme.jpg';
      const lowerName = name.toLowerCase();
      const mime = asset.mimeType ?? 'image/jpeg';
      if (!ALLOWED_IMG_EXTENSIONS.some((ext) => lowerName.endsWith(ext)) && !mime.startsWith('image/')) {
        setErrorMsg('Desteklenmeyen görsel türü. JPG, PNG veya WebP seçin.');
        return;
      }
      const base64 = asset.base64 ?? (await readAssetAsBase64(asset.uri));
      const estimatedBytes = asset.fileSize ?? Math.round((base64.length * 3) / 4);
      if (estimatedBytes > MAX_FILE_BYTES) {
        setErrorMsg('Görsel boyutu 5 MB sınırını aşıyor.');
        return;
      }

      setSourceType('image');
      setSelectedFileName(name);
      setSelectedFileSize(estimatedBytes);
      setSelectedMimeType(mime);
      setSelectedFileBase64(base64);
      setResult(null);
      setErrorMsg(
        'Bilgi: Fotoğraftan otomatik metin okuma (OCR) bu sürümde sunucuda etkin değil. Metin tabanlı PDF/.txt yükleyebilir veya maddeleri aşağıdaki alana yapıştırabilirsiniz.'
      );
      triggerLightHaptic();
    } catch {
      setErrorMsg('Galeri açılamadı.');
    }
  };

  const handleOpenCamera = async () => {
    setErrorMsg(null);
    if (Platform.OS === 'web') {
      setErrorMsg('Kamera çekimi telefon uygulamasında çalışır. Buradan PDF veya metin yükleyebilirsiniz.');
      return;
    }
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg('Fotoğraf çekmek için kamera izni gerekiyor.');
        return;
      }
      const captured = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
        base64: true,
      });
      if (captured.canceled || !captured.assets?.length) return;
      const asset = captured.assets[0];
      const base64 = asset.base64 ?? (await readAssetAsBase64(asset.uri));
      setSourceType('image');
      setSelectedFileName(asset.fileName ?? 'kamera_sozlesme.jpg');
      setSelectedFileSize(asset.fileSize ?? Math.round((base64.length * 3) / 4));
      setSelectedMimeType(asset.mimeType ?? 'image/jpeg');
      setSelectedFileBase64(base64);
      setResult(null);
      setErrorMsg(
        'Bilgi: Fotoğraftan otomatik metin okuma (OCR) bu sürümde sunucuda etkin değil. En doğru sonuç için metin tabanlı PDF yükleyin veya metni yapıştırın.'
      );
      triggerLightHaptic();
    } catch {
      setErrorMsg('Kamera açılamadı.');
    }
  };

  const handleLoadSample = () => {
    triggerLightHaptic();
    clearSelectedFile();
    setSourceType('text');
    setSelectedFileName('Örnek Konut Kira Sözleşmesi');
    setRawText(SAMPLE_CONTRACT_TEXT);
    setConsentAccepted(true);
    setErrorMsg(null);
    setResult(null);
  };

  const handleAnalyze = async () => {
    setErrorMsg(null);
    if (!hasInput) {
      setErrorMsg('Önce bir sözleşme dosyası (PDF/TXT) seçin veya metin yapıştırın.');
      return;
    }
    if (!consentAccepted) {
      setErrorMsg('Devam etmek için aşağıdaki gizlilik onayını işaretleyin.');
      return;
    }

    setLoadingStage(
      sourceType === 'pdf'
        ? 'PDF metni çıkarılıyor ve kişisel bilgiler gizleniyor...'
        : 'Kişisel bilgiler gizleniyor ve mevzuatla karşılaştırılıyor...'
    );
    try {
      const { data, isMockData } = await mutation.mutateAsync({
        text: sourceType === 'text' ? piiResult.maskedText : undefined,
        file_name: selectedFileName ?? 'Sözleşme Metni',
        source_type: sourceType,
        mime_type: selectedMimeType,
        file_base64: sourceType !== 'text' ? selectedFileBase64 : undefined,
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
      setErrorMsg(err instanceof Error ? err.message : 'Analiz tamamlanamadı.');
    } finally {
      setLoadingStage(null);
    }
  };

  const highCount = result?.risks.filter((r) => r.riskLevel === 'yuksek').length ?? 0;
  const medCount = result?.risks.filter((r) => r.riskLevel === 'orta').length ?? 0;
  const otherCount = (result?.risks.length ?? 0) - highCount - medCount;

  return (
    <ScreenShell edges={['top']} maxWidth={920}>
      <HeaderBar
        title="Sözleşme Kontrolü"
        subtitle="Riskli maddeleri saniyeler içinde bulun"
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
          {/* Clear 3-step visual flow */}
          <View style={styles.stepStrip}>
            {[
              { n: 1, label: 'Belge ekle' },
              { n: 2, label: 'Onayla' },
              { n: 3, label: 'Riskleri gör' },
            ].map((s, idx) => {
              const done = activeStep > s.n || (s.n === 3 && Boolean(result));
              const current = activeStep === s.n;
              return (
                <React.Fragment key={s.n}>
                  {idx > 0 ? (
                    <View
                      style={[
                        styles.stepLine,
                        { backgroundColor: done ? colors.accent : colors.border },
                      ]}
                    />
                  ) : null}
                  <View style={styles.stepItem}>
                    <View
                      style={[
                        styles.stepDot,
                        {
                          backgroundColor: done || current ? colors.accent : colors.surfaceElevated,
                          borderColor: done || current ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.micro,
                          { color: done || current ? colors.textInverse : colors.textTertiary, fontWeight: '700' },
                        ]}
                      >
                        {s.n}
                      </Text>
                    </View>
                    <Text
                      style={[
                        typography.caption,
                        { color: current || done ? colors.textPrimary : colors.textTertiary },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </View>
                </React.Fragment>
              );
            })}
          </View>

          {/* Try sample in 1 tap */}
          {!hasInput && !result ? (
            <Pressable
              accessibilityRole="button"
              onPress={handleLoadSample}
              style={({ pressed }) => [
                styles.sampleBanner,
                {
                  backgroundColor: pressed ? colors.surfacePressed : colors.accentSoft,
                  borderColor: colors.accentBorder,
                  borderRadius: radius.lg,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                  Elinizde sözleşme yok mu?
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  Örnek bir sözleşme yükleyip kontrolü tek dokunuşla deneyin
                </Text>
              </View>
              <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                Dene →
              </Text>
            </Pressable>
          ) : null}

          <View style={styles.sourceStrip}>
            <Card
              onPress={handlePickPdf}
              tone={sourceType === 'pdf' && selectedFileName ? 'accent' : 'default'}
              style={styles.sourceBtn}
              accessibilityLabel="PDF yükle"
            >
              <Feather
                name="file"
                size={19}
                color={sourceType === 'pdf' && selectedFileName ? colors.accentInk : colors.textSecondary}
              />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 7 }]}>
                PDF Seç
              </Text>
            </Card>
            <Card
              onPress={handlePickGallery}
              tone={sourceType === 'image' && selectedFileName ? 'accent' : 'default'}
              style={styles.sourceBtn}
              accessibilityLabel="Fotoğraf seç"
            >
              <Feather
                name="image"
                size={19}
                color={sourceType === 'image' && selectedFileName ? colors.accentInk : colors.textSecondary}
              />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 7 }]}>
                Fotoğraf
              </Text>
            </Card>
            <Card
              onPress={handleOpenCamera}
              style={styles.sourceBtn}
              accessibilityLabel="Kamera ile çek"
            >
              <Feather name="camera" size={19} color={colors.textSecondary} />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, marginTop: 7 }]}>
                Kamera
              </Text>
            </Card>
          </View>

          {selectedFileName && sourceType !== 'text' ? (
            <View
              style={[
                styles.fileBanner,
                { borderColor: colors.accentBorder, backgroundColor: colors.accentSoft, borderRadius: radius.md },
              ]}
            >
              <Feather
                name={sourceType === 'pdf' ? 'file-text' : 'image'}
                size={16}
                color={colors.accentInk}
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                  {selectedFileName}
                </Text>
                <Text style={[typography.micro, { color: colors.textSecondary, marginTop: 1 }]}>
                  {sourceType === 'pdf' ? 'PDF / Metin Belgesi' : 'Görsel Dosya'}
                  {selectedFileSize ? ` · ${formatFileSize(selectedFileSize)}` : ''}
                  {' · Maks. 5 MB'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dosyayı kaldır"
                onPress={clearSelectedFile}
                hitSlop={8}
              >
                <Feather name="x" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
          ) : null}

          <Card style={{ marginTop: 14 }}>
            <View style={styles.textHeader}>
              <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                Ya da metni buraya yapıştırın
              </Text>
              {rawText ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setRawText('');
                    clearSelectedFile();
                    setResult(null);
                    setErrorMsg(null);
                  }}
                  hitSlop={8}
                >
                  <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                    Temizle
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <TextInputField
              value={rawText}
              onChangeText={(t) => {
                setRawText(t);
                if (t.trim()) {
                  setSourceType('text');
                  setSelectedFileBase64(undefined);
                  setSelectedFileSize(null);
                } else {
                  setSelectedFileName(null);
                }
              }}
              placeholder="Sözleşme maddelerini buraya yapıştırabilirsiniz..."
              multiline
              style={{ minHeight: 136 }}
              accessibilityLabel="Sözleşme metni"
            />
          </Card>

          {sourceType === 'text' && piiResult.summary.total > 0 ? (
            <View
              style={[
                styles.piiBar,
                { borderColor: colors.successBorder, backgroundColor: colors.successSoft, borderRadius: radius.md },
              ]}
            >
              <View style={styles.piiHeader}>
                <Feather name="shield" size={15} color={colors.success} />
                <Text style={[typography.caption, { color: colors.textPrimary, flex: 1 }]}>
                  {piiResult.summary.total} kişisel bilgi otomatik gizlendi (TC, IBAN, telefon).
                </Text>
                <Pressable onPress={() => setShowMaskedPreview((v) => !v)} hitSlop={8}>
                  <Text style={[typography.captionMedium, { color: colors.success }]}>
                    {showMaskedPreview ? 'Gizle' : 'Gör'}
                  </Text>
                </Pressable>
              </View>
              {showMaskedPreview ? (
                <Text
                  style={[
                    typography.mono,
                    {
                      color: colors.textSecondary,
                      marginTop: 10,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: colors.successBorder,
                      fontSize: 12,
                    },
                  ]}
                >
                  {piiResult.maskedText}
                </Text>
              ) : null}
            </View>
          ) : null}

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consentAccepted }}
            onPress={() => {
              triggerSelectionHaptic();
              setConsentAccepted((v) => !v);
            }}
            style={[
              styles.consentRow,
              {
                backgroundColor: consentAccepted ? colors.accentSoft : colors.surface,
                borderColor: consentAccepted ? colors.accent : colors.border,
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
              {consentAccepted ? <Feather name="check" size={13} color={colors.textInverse} /> : null}
            </View>
            <Text style={[typography.caption, { color: colors.textPrimary, flex: 1, lineHeight: 17.5 }]}>
              Sözleşmenin kontrol edilmesini onaylıyorum. TC kimlik, IBAN ve telefon numaralarım
              otomatik gizlenir; yüklenen belge sunucuda kalıcı olarak saklanmaz.
            </Text>
          </Pressable>

          {loadingStage ? (
            <View
              style={[
                styles.fileBanner,
                { borderColor: colors.borderStrong, backgroundColor: colors.surfaceElevated, borderRadius: radius.md },
              ]}
            >
              <Feather name="loader" size={15} color={colors.accentInk} />
              <Text style={[typography.captionMedium, { color: colors.textPrimary, flex: 1 }]}>
                {loadingStage}
              </Text>
            </View>
          ) : null}

          {errorMsg ? (
            <View
              style={[
                styles.fileBanner,
                { borderColor: colors.dangerBorder, backgroundColor: colors.dangerSoft, borderRadius: radius.md },
              ]}
            >
              <Feather name="alert-circle" size={16} color={colors.danger} />
              <Text style={[typography.captionMedium, { color: colors.danger, flex: 1, lineHeight: 18 }]}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          <Button
            title={mutation.isPending ? 'Kontrol ediliyor...' : 'Sözleşmeyi Kontrol Et'}
            onPress={() => void handleAnalyze()}
            loading={mutation.isPending}
            fullWidth
            style={{ marginTop: 14 }}
          />

          {result ? (
            <Animated.View
              entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
              style={{ marginTop: 26 }}
            >
              <SectionHeader title="Kontrol Sonucu" />

              {result.isMockData ? (
                <View
                  style={[
                    styles.fileBanner,
                    {
                      borderColor: colors.warningBorder,
                      backgroundColor: colors.warningSoft,
                      borderRadius: radius.md,
                      marginTop: 0,
                      marginBottom: 12,
                    },
                  ]}
                >
                  <Feather name="info" size={15} color={colors.warning} />
                  <Text style={[typography.captionMedium, { color: colors.warning, flex: 1 }]}>
                    Örnek Mod yanıtıdır. Canlı yapay zekâ analizi için Profil → Sunucu ayarlarından Örnek Mod’u kapatın ve sunucuda GROQ_API_KEY tanımlayın.
                  </Text>
                </View>
              ) : null}

              {/* Quick Summary Count Strip */}
              <View style={styles.summaryStrip}>
                <View style={[styles.countBox, { backgroundColor: colors.dangerSoft, borderColor: colors.dangerBorder, borderRadius: radius.md }]}>
                  <Text style={[typography.h2, { color: colors.danger }]}>{highCount}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>Yüksek risk</Text>
                </View>
                <View style={[styles.countBox, { backgroundColor: colors.warningSoft, borderColor: colors.warningBorder, borderRadius: radius.md }]}>
                  <Text style={[typography.h2, { color: colors.warning }]}>{medCount}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>Orta risk</Text>
                </View>
                <View style={[styles.countBox, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}>
                  <Text style={[typography.h2, { color: colors.textPrimary }]}>{otherCount}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>Not / Bilgi</Text>
                </View>
              </View>

              <Card style={{ marginTop: 12, gap: 6 }}>
                <View style={styles.resultTop}>
                  <Text numberOfLines={1} style={[typography.bodyMedium, { color: colors.textPrimary, flex: 1 }]}>
                    {result.fileName}
                  </Text>
                  <Text style={[typography.micro, { color: colors.textTertiary }]}>
                    {result.extractedClauseCount} madde
                  </Text>
                </View>
                <Text style={[typography.bodySm, { color: colors.textSecondary, lineHeight: 20 }]}>
                  {result.summary}
                </Text>
              </Card>

              {/* Separated Risky / Uncertain Clauses */}
              {result.risks.some((r) => r.riskLevel === 'yuksek' || r.riskLevel === 'orta') ? (
                <View style={{ marginTop: 18 }}>
                  <SectionHeader title="Riskli ve Dikkat Gerektiren Maddeler" />
                  <GroupedList>
                    {result.risks
                      .filter((r) => r.riskLevel === 'yuksek' || r.riskLevel === 'orta')
                      .map((risk, idx) => {
                        const meta = RISK_META[risk.riskLevel];
                        return (
                          <React.Fragment key={risk.id}>
                            {idx > 0 ? <HairlineDivider inset={14} /> : null}
                            <View style={styles.riskItem}>
                              <View style={styles.resultTop}>
                                <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                                  {risk.clauseNumber}
                                </Text>
                                <StatusIndicator label={meta.label} tone={meta.tone} />
                              </View>
                              <Text style={[typography.bodyMedium, { color: colors.textPrimary, marginTop: 6 }]}>
                                {risk.issueTitle}
                              </Text>
                              {risk.clauseText ? (
                                <Text
                                  style={[
                                    typography.caption,
                                    {
                                      color: colors.textTertiary,
                                      marginTop: 5,
                                      fontStyle: 'italic',
                                    },
                                  ]}
                                >
                                  “{risk.clauseText}”
                                </Text>
                              ) : null}
                              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6, lineHeight: 20 }]}>
                                {risk.explanation}
                              </Text>
                              {risk.legalBasis ? (
                                <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 6 }]}>
                                  Mevzuat dayanağı: {risk.legalBasis}
                                </Text>
                              ) : null}
                              <Text style={[typography.captionMedium, { color: colors.accentInk, marginTop: 8 }]}>
                                Öneri: {risk.recommendation}
                              </Text>
                              <Pressable
                                accessibilityRole="button"
                                onPress={() => {
                                  triggerLightHaptic();
                                  setPendingQuestion(
                                    `Sözleşmemdeki "${risk.issueTitle}" maddesi hakkında ne yapmalıyım? (${risk.legalBasis})`
                                  );
                                  router.push('/(tabs)/assistant');
                                }}
                                style={styles.askClauseBtn}
                              >
                                <Feather name="message-square" size={13} color={colors.accentInk} />
                                <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                                  Bu maddeyi asistana sor
                                </Text>
                              </Pressable>
                            </View>
                          </React.Fragment>
                        );
                      })}
                  </GroupedList>
                </View>
              ) : null}

              {/* Separated Low-Risk / Informational Clauses */}
              {result.risks.some((r) => r.riskLevel === 'dusuk' || r.riskLevel === 'bilgi') ? (
                <View style={{ marginTop: 18 }}>
                  <SectionHeader title="Diğer Tespitler ve Bilgi Notları" />
                  <GroupedList>
                    {result.risks
                      .filter((r) => r.riskLevel === 'dusuk' || r.riskLevel === 'bilgi')
                      .map((risk, idx) => {
                        const meta = RISK_META[risk.riskLevel];
                        return (
                          <React.Fragment key={risk.id}>
                            {idx > 0 ? <HairlineDivider inset={14} /> : null}
                            <View style={styles.riskItem}>
                              <View style={styles.resultTop}>
                                <Text style={[typography.captionMedium, { color: colors.textTertiary }]}>
                                  {risk.clauseNumber}
                                </Text>
                                <StatusIndicator label={meta.label} tone={meta.tone} />
                              </View>
                              <Text style={[typography.bodyMedium, { color: colors.textPrimary, marginTop: 6 }]}>
                                {risk.issueTitle}
                              </Text>
                              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 5 }]}>
                                {risk.explanation}
                              </Text>
                              {risk.legalBasis ? (
                                <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 5 }]}>
                                  Dayanak: {risk.legalBasis}
                                </Text>
                              ) : null}
                              <Text style={[typography.captionMedium, { color: colors.accentInk, marginTop: 7 }]}>
                                Öneri: {risk.recommendation}
                              </Text>
                            </View>
                          </React.Fragment>
                        );
                      })}
                  </GroupedList>
                </View>
              ) : null}

              {result.warnings?.length ? (
                <Card style={{ marginTop: 14, gap: 6 }}>
                  <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                    Uyarılar ve gizlilik notu
                  </Text>
                  {result.warnings.map((w, i) => (
                    <Text key={`${i}_${w.slice(0, 12)}`} style={[typography.micro, { color: colors.textSecondary, lineHeight: 17 }]}>
                      • {w}
                    </Text>
                  ))}
                </Card>
              ) : null}
            </Animated.View>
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
    paddingTop: 16,
  },
  stepStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  stepItem: {
    alignItems: 'center',
    gap: 5,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 6,
    marginBottom: 18,
  },
  sampleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 14,
    gap: 12,
    marginBottom: 14,
  },
  sourceStrip: {
    flexDirection: 'row',
    gap: 10,
  },
  sourceBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
  },
  fileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginTop: 12,
  },
  textHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  piiBar: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 12,
  },
  piiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    padding: 13,
    marginTop: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  summaryStrip: {
    flexDirection: 'row',
    gap: 8,
  },
  countBox: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 2,
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  riskItem: {
    padding: 15,
  },
  askClauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    minHeight: 30,
  },
});
