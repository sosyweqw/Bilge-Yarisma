import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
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
import { useRentCalculationMutation } from '@/hooks/useQueries';
import { PREVIEW_DEFAULT_TUFE_RATE } from '@/utils/rentCalculator';
import {
  formatCurrencyTRY,
  formatDateTR,
  formatPercentTR,
  isValidIsoDate,
  parseTurkishNumber,
} from '@/utils/formatters';
import { triggerSuccessHaptic, triggerWarningHaptic } from '@/utils/haptics';
import { RentCalculationResult } from '@/types';

export function RentCalculatorScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const mockMode = useAppStore((s) => s.mockMode);
  const setPendingDraftPreset = useAppStore((s) => s.setPendingDraftPreset);
  const addCalculation = useHistoryStore((s) => s.addCalculation);
  const mutation = useRentCalculationMutation();

  const [currentRentText, setCurrentRentText] = useState('20000');
  const [contractStartDate, setContractStartDate] = useState('2023-07-01');
  const [increaseDate, setIncreaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [tufeText, setTufeText] = useState(String(PREVIEW_DEFAULT_TUFE_RATE).replace('.', ','));
  const [proposedRentText, setProposedRentText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RentCalculationResult | null>(null);

  const handleCalculate = async () => {
    setErrorMsg(null);
    const currentRent = parseTurkishNumber(currentRentText);
    if (!Number.isFinite(currentRent) || currentRent <= 0) {
      setErrorMsg('Lütfen geçerli bir mevcut aylık kira tutarı girin.');
      return;
    }
    if (!isValidIsoDate(contractStartDate)) {
      setErrorMsg('Sözleşme başlangıç tarihi YYYY-AA-GG formatında olmalıdır (ör. 2023-07-01).');
      return;
    }
    if (!isValidIsoDate(increaseDate)) {
      setErrorMsg('Artış tarihi YYYY-AA-GG formatında olmalıdır (ör. 2026-07-01).');
      return;
    }
    if (increaseDate < contractStartDate) {
      setErrorMsg('Artış tarihi sözleşme başlangıç tarihinden önce olamaz.');
      return;
    }

    const manualTufe = tufeText.trim() ? parseTurkishNumber(tufeText) : undefined;
    if (manualTufe !== undefined && (!Number.isFinite(manualTufe) || manualTufe < 0 || manualTufe > 300)) {
      setErrorMsg('TÜFE oranı 0 ile 300 arasında geçerli bir sayı olmalıdır.');
      return;
    }

    const proposedRent = proposedRentText.trim() ? parseTurkishNumber(proposedRentText) : undefined;
    if (proposedRent !== undefined && (!Number.isFinite(proposedRent) || proposedRent <= 0)) {
      setErrorMsg('Talep edilen kira tutarı geçerli bir pozitif sayı olmalıdır.');
      return;
    }

    try {
      const { data, isMockData } = await mutation.mutateAsync({
        currentRent,
        contractStartDate,
        increaseDate,
        manualTufeRate: manualTufe,
        proposedRent,
      });
      const fullResult: RentCalculationResult = { ...data, isMockData };
      setResult(fullResult);
      addCalculation(fullResult);
      triggerSuccessHaptic();
    } catch (err) {
      triggerWarningHaptic();
      setErrorMsg(err instanceof Error ? err.message : 'Hesaplama gerçekleştirilemedi.');
    }
  };

  const handleCreateObjectionDraft = () => {
    if (!result) return;
    setPendingDraftPreset({
      templateId: 'kira_artis_itiraz',
      fields: {
        contractDate: formatDateTR(result.contractStartDate),
        currentRent: String(result.currentRent),
        requestedRent: result.proposedRent ? String(result.proposedRent) : '',
        legalLimitPercent: String(result.appliedLimitPercent).replace('.', ','),
        legalMaxRent: String(result.maxLegalRent),
      },
    });
    router.push('/documents/generator');
  };

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Kira Artışı Hesaplayıcı"
        subtitle="TBK m. 344 · Deterministik hesaplama"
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
          <Card>
            <View style={{ gap: 14 }}>
              <TextInputField
                label="Mevcut Aylık Kira (TL)"
                value={currentRentText}
                onChangeText={setCurrentRentText}
                keyboardType="numeric"
                placeholder="Örn. 20000"
              />

              <View style={styles.row2}>
                <TextInputField
                  label="Sözleşme Başlangıcı"
                  value={contractStartDate}
                  onChangeText={setContractStartDate}
                  placeholder="YYYY-AA-GG"
                  containerStyle={{ flex: 1 }}
                />
                <TextInputField
                  label="Artış Tarihi"
                  value={increaseDate}
                  onChangeText={setIncreaseDate}
                  placeholder="YYYY-AA-GG"
                  containerStyle={{ flex: 1 }}
                />
              </View>

              <TextInputField
                label="TÜFE 12 Aylık Ortalama Oranı (%)"
                value={tufeText}
                onChangeText={setTufeText}
                keyboardType="numeric"
                placeholder="Örn. 43,23"
                helperText="Örnek modda varsayılan referans değer gösterilir. Güncel resmi oran için tuik.gov.tr duyurusunu giriniz."
              />

              <TextInputField
                label="Ev Sahibinin Talep Ettiği Kira (TL — isteğe bağlı)"
                value={proposedRentText}
                onChangeText={setProposedRentText}
                keyboardType="numeric"
                placeholder="Örn. 34000"
                helperText="Yasal üst sınırla karşılaştırma yapmak için doldurabilirsiniz."
              />
            </View>
          </Card>

          {errorMsg ? (
            <Card tone="danger" style={{ marginTop: 12 }}>
              <Text style={[typography.bodySm, { color: colors.danger }]}>{errorMsg}</Text>
            </Card>
          ) : null}

          <Button
            title={mutation.isPending ? 'Hesaplanıyor…' : 'Yasal Üst Sınırı Hesapla'}
            onPress={() => void handleCalculate()}
            loading={mutation.isPending}
            fullWidth
            style={{ marginTop: 14 }}
          />

          {result ? (
            <View style={{ marginTop: 26, gap: 12 }}>
              <SectionHeader title="Hesaplama Sonucu" />
              <Card tone="elevated">
                <View style={styles.topMeta}>
                  <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
                    Uygulanabilecek En Yüksek Kira
                  </Text>
                  <StatusIndicator
                    label={result.isMockData ? 'Örnek Mod Verisi' : 'Backend Hesabı'}
                    tone={result.isMockData ? 'warning' : 'success'}
                  />
                </View>

                <Text
                  style={[
                    styles.bigAmount,
                    { color: colors.textPrimary, marginTop: 8 },
                  ]}
                >
                  {formatCurrencyTRY(result.maxLegalRent)}
                </Text>

                <View style={[styles.metricRow, { borderTopColor: colors.border }]}>
                  <View style={styles.metricCol}>
                    <Text style={[typography.caption, { color: colors.textTertiary }]}>
                      Üst Sınır Oranı
                    </Text>
                    <Text style={[typography.mono, { color: colors.accent, marginTop: 2, fontSize: 16 }]}>
                      {formatPercentTR(result.appliedLimitPercent)}
                    </Text>
                  </View>
                  <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.metricCol}>
                    <Text style={[typography.caption, { color: colors.textTertiary }]}>
                      Maks. Artış Tutarı
                    </Text>
                    <Text style={[typography.mono, { color: colors.textPrimary, marginTop: 2, fontSize: 16 }]}>
                      +{formatCurrencyTRY(result.maxIncreaseAmount)}
                    </Text>
                  </View>
                </View>

                {result.proposedRent !== undefined ? (
                  <Card
                    tone={result.isProposalAboveLimit ? 'danger' : 'default'}
                    style={{ marginTop: 14, padding: 12 }}
                  >
                    <Text
                      style={[
                        typography.bodySmMedium,
                        { color: result.isProposalAboveLimit ? colors.danger : colors.success },
                      ]}
                    >
                      {result.isProposalAboveLimit
                        ? `Talep edilen ${formatCurrencyTRY(result.proposedRent)} (${formatPercentTR(result.proposedPercent ?? 0)}), yasal sınırı ${formatCurrencyTRY(result.differenceFromLegal ?? 0)} aşıyor.`
                        : `Talep edilen ${formatCurrencyTRY(result.proposedRent)} (${formatPercentTR(result.proposedPercent ?? 0)}) yasal üst sınırın içinde kalıyor.`}
                    </Text>
                  </Card>
                ) : null}

                <View style={{ marginTop: 14, gap: 4 }}>
                  <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                    Resmi Veri Kaynağı ve Tarih
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {result.officialDataSource}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textTertiary }]}>
                    Referans: {result.dataReferenceDate}
                  </Text>
                </View>
              </Card>

              <Card>
                <Text style={[typography.h3, { color: colors.textPrimary, marginBottom: 8 }]}>
                  Hesaplama Dökümü
                </Text>
                <View style={{ gap: 6 }}>
                  {result.breakdown.map((line, i) => (
                    <Text key={i} style={[typography.bodySm, { color: colors.textSecondary }]}>
                      {line}
                    </Text>
                  ))}
                </View>
              </Card>

              <Button
                title="Bu Hesapla İtiraz Taslağı Oluştur"
                variant="secondary"
                icon={<Feather name="edit-3" size={16} color={colors.textPrimary} />}
                onPress={handleCreateObjectionDraft}
                fullWidth
              />
            </View>
          ) : null}

          <View style={{ marginTop: 22 }}>
            <DisclaimerBanner
              text={
                mockMode
                  ? 'Örnek Mod etkin: Hesaplama deterministik kodla yapılır, ancak TÜFE oranı manuel veya örnek referanstır. Canlı kullanımda resmi TÜİK verisi FastAPI backend tarafından doğrulanır.'
                  : 'Hesaplama dil modeli tarafından değil, deterministik sunucu kodu tarafından gerçekleştirilir.'
              }
            />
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
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bigAmount: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  metricCol: {
    flex: 1,
  },
  metricDivider: {
    width: 1,
    height: 36,
    marginHorizontal: 14,
  },
});
