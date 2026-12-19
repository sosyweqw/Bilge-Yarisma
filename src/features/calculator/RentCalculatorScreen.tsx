import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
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
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { DisclaimerBanner, HairlineDivider } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useRentCalculationMutation } from '@/hooks/useQueries';
import { motion } from '@/theme/tokens';
import {
  calculateRentIncreaseDeterministic,
  PREVIEW_DEFAULT_TUFE_RATE,
} from '@/utils/rentCalculator';
import {
  formatCurrencyTRY,
  formatDateTR,
  formatPercentTR,
  parseTurkishNumber,
} from '@/utils/formatters';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';
import { RentCalculationResult } from '@/types';

const RENT_PRESETS = [15000, 20000, 25000, 35000, 50000];
const TR_MONTHS = [
  'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz',
  'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara',
];
const TR_MONTHS_LONG = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function buildIso(year: number, monthIndex: number) {
  return `${year}-${pad2(monthIndex + 1)}-01`;
}

function parseYearMonth(iso: string): { year: number; month: number } {
  const parts = iso.split('-');
  const y = Number(parts[0]) || 2023;
  const m = Math.max(0, Math.min(11, (Number(parts[1]) || 1) - 1));
  return { year: y, month: m };
}

export function RentCalculatorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius } = useTheme();
  const setPendingDraftPreset = useAppStore((s) => s.setPendingDraftPreset);
  const setPendingQuestion = useAppStore((s) => s.setPendingQuestion);
  const addCalculation = useHistoryStore((s) => s.addCalculation);
  const mutation = useRentCalculationMutation();

  const now = new Date();
  const [currentRentText, setCurrentRentText] = useState('20000');
  const [startYear, setStartYear] = useState(Math.max(2018, now.getFullYear() - 2));
  const [startMonth, setStartMonth] = useState(now.getMonth());
  const [incYear, setIncYear] = useState(now.getFullYear());
  const [incMonth, setIncMonth] = useState(now.getMonth());
  const [showDatePicker, setShowDatePicker] = useState<'start' | 'inc' | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [tufeText, setTufeText] = useState(String(PREVIEW_DEFAULT_TUFE_RATE).replace('.', ','));
  const [proposedRentText, setProposedRentText] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<RentCalculationResult | null>(null);

  const contractStartDate = buildIso(startYear, startMonth);
  const increaseDate = buildIso(incYear, incMonth);

  const currentRentVal = parseTurkishNumber(currentRentText);
  const tufeVal = tufeText.trim() ? parseTurkishNumber(tufeText) : PREVIEW_DEFAULT_TUFE_RATE;
  const proposedVal = proposedRentText.trim() ? parseTurkishNumber(proposedRentText) : undefined;

  const liveResult = useMemo(() => {
    if (!Number.isFinite(currentRentVal) || currentRentVal <= 0) return null;
    if (increaseDate < contractStartDate) return null;
    const safeTufe =
      Number.isFinite(tufeVal) && tufeVal >= 0 && tufeVal <= 300
        ? tufeVal
        : PREVIEW_DEFAULT_TUFE_RATE;
    const safeProposed =
      proposedVal !== undefined && Number.isFinite(proposedVal) && proposedVal > 0
        ? proposedVal
        : undefined;
    return calculateRentIncreaseDeterministic(
      {
        currentRent: currentRentVal,
        contractStartDate,
        increaseDate,
        manualTufeRate: safeTufe,
        proposedRent: safeProposed,
      },
      { isMockData: true }
    );
  }, [currentRentVal, contractStartDate, increaseDate, tufeVal, proposedVal]);

  const activeResult = savedResult ?? liveResult;

  const adjustRent = (delta: number) => {
    triggerLightHaptic();
    const base = Number.isFinite(currentRentVal) && currentRentVal > 0 ? currentRentVal : 20000;
    const next = Math.max(1000, base + delta);
    setCurrentRentText(String(Math.round(next)));
    setSavedResult(null);
    setSavedNotice(null);
  };

  const handleSaveCalculation = async () => {
    setErrorMsg(null);
    setSavedNotice(null);
    if (!Number.isFinite(currentRentVal) || currentRentVal <= 0) {
      setErrorMsg('Lütfen geçerli bir kira tutarı girin.');
      return;
    }
    if (increaseDate < contractStartDate) {
      setErrorMsg('Zam tarihi sözleşme başlangıcından önce olamaz.');
      return;
    }
    if (!Number.isFinite(tufeVal) || tufeVal < 0 || tufeVal > 300) {
      setErrorMsg('TÜFE oranı 0 ile 300 arasında olmalıdır.');
      return;
    }

    try {
      const { data, isMockData } = await mutation.mutateAsync({
        currentRent: currentRentVal,
        contractStartDate,
        increaseDate,
        manualTufeRate: tufeVal,
        proposedRent: proposedVal && proposedVal > 0 ? proposedVal : undefined,
      });
      const fullResult: RentCalculationResult = { ...data, isMockData };
      setSavedResult(fullResult);
      addCalculation(fullResult);
      triggerSuccessHaptic();
      setSavedNotice('Hesaplama Geçmiş’e kaydedildi.');
    } catch (err) {
      triggerWarningHaptic();
      setErrorMsg(err instanceof Error ? err.message : 'Hesaplama tamamlanamadı.');
    }
  };

  const handleCreateObjectionDraft = () => {
    if (!activeResult) return;
    triggerLightHaptic();
    setPendingDraftPreset({
      templateId: 'kira_artis_itiraz',
      fields: {
        contractDate: formatDateTR(activeResult.contractStartDate),
        currentRent: String(activeResult.currentRent),
        requestedRent: activeResult.proposedRent ? String(activeResult.proposedRent) : '',
        legalLimitPercent: String(activeResult.appliedLimitPercent).replace('.', ','),
        legalMaxRent: String(activeResult.maxLegalRent),
      },
    });
    router.push('/documents/generator');
  };

  const handleAskAssistant = () => {
    if (!activeResult) return;
    triggerLightHaptic();
    const q = activeResult.isProposalAboveLimit && activeResult.proposedRent
      ? `Mevcut kiram ${formatCurrencyTRY(activeResult.currentRent)}. Ev sahibim ${formatCurrencyTRY(activeResult.proposedRent)} istiyor. Yasal üst sınır ${formatCurrencyTRY(activeResult.maxLegalRent)} görünüyor, nasıl itiraz edebilirim?`
      : `Mevcut kiram ${formatCurrencyTRY(activeResult.currentRent)}, sözleşmem ${TR_MONTHS_LONG[startMonth]} ${startYear} başlangıçlı. Kira artışı haklarım nelerdir?`;
    setPendingQuestion(q);
    router.push('/(tabs)/assistant');
  };

  const maxBarValue = activeResult
    ? Math.max(activeResult.maxLegalRent, activeResult.proposedRent ?? 0, activeResult.currentRent)
    : 1;

  const yearChoices = Array.from({ length: 10 }, (_, i) => now.getFullYear() - 8 + i);
  const incYearChoices = [now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <ScreenShell edges={['top']} maxWidth={920}>
      <HeaderBar
        title="Kira Artışı Hesapla"
        subtitle="Anında sonuç · TBK m. 344"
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
          {/* Step 1: Rent Amount with Stepper & Presets */}
          <Card style={{ gap: 14 }}>
            <Text style={[typography.bodySmMedium, { color: colors.textSecondary }]}>
              Şu anki aylık kiranız
            </Text>

            <View style={styles.stepperRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="1000 lira azalt"
                onPress={() => adjustRent(-1000)}
                style={({ pressed }) => [
                  styles.stepBtn,
                  {
                    backgroundColor: pressed ? colors.surfacePressed : colors.surfaceElevated,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Feather name="minus" size={18} color={colors.textPrimary} />
              </Pressable>

              <View
                style={[
                  styles.rentInputBox,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <TextInput
                  value={currentRentText}
                  onChangeText={(t) => {
                    setCurrentRentText(t);
                    setSavedResult(null);
                    setSavedNotice(null);
                  }}
                  keyboardType="numeric"
                  placeholder="20000"
                  placeholderTextColor={colors.textTertiary}
                  accessibilityLabel="Mevcut aylık kira tutarı"
                  style={[styles.rentInput, { color: colors.textPrimary }]}
                />
                <Text style={[typography.h3, { color: colors.textTertiary }]}>₺</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="1000 lira artır"
                onPress={() => adjustRent(1000)}
                style={({ pressed }) => [
                  styles.stepBtn,
                  {
                    backgroundColor: pressed ? colors.surfacePressed : colors.surfaceElevated,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Feather name="plus" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetStrip}
            >
              {RENT_PRESETS.map((amt) => {
                const active = Math.round(currentRentVal) === amt;
                return (
                  <Pressable
                    key={amt}
                    accessibilityRole="button"
                    onPress={() => {
                      triggerSelectionHaptic();
                      setCurrentRentText(String(amt));
                      setSavedResult(null);
                      setSavedNotice(null);
                    }}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: active ? colors.accent : colors.surfaceElevated,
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
                      {(amt / 1000).toFixed(0)}.000 ₺
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <HairlineDivider />

            {/* Optional Landlord Proposed Rent */}
            <TextInputField
              label="Ev sahibinin istediği kira (isteğe bağlı)"
              value={proposedRentText}
              onChangeText={(t) => {
                setProposedRentText(t);
                setSavedResult(null);
                setSavedNotice(null);
              }}
              keyboardType="numeric"
              placeholder="Örn: 34000 — farkı hemen görelim"
            />
          </Card>

          {/* LIVE RESULT HERO CARD */}
          {activeResult ? (
            <Animated.View
              entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
              style={{ marginTop: 14 }}
            >
              <Card
                tone="accent"
                style={{ gap: 14 }}
              >
                <View style={styles.resultTop}>
                  <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
                    Uygulanabilecek en yüksek kira
                  </Text>
                  <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                    {formatPercentTR(activeResult.appliedLimitPercent)} sınır
                  </Text>
                </View>

                <View>
                  <Text style={[styles.bigAmount, { color: colors.textPrimary }]}>
                    {formatCurrencyTRY(activeResult.maxLegalRent)}
                  </Text>
                  <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    Aylık en fazla +{formatCurrencyTRY(activeResult.maxIncreaseAmount)} artış
                  </Text>
                </View>

                {/* Visual Comparison Bars */}
                <View style={{ gap: 9, marginTop: 2 }}>
                  <View style={styles.barGroup}>
                    <View style={styles.barLabelRow}>
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>Mevcut kira</Text>
                      <Text style={[typography.captionMedium, { color: colors.textPrimary }]}>
                        {formatCurrencyTRY(activeResult.currentRent)}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.max(8, (activeResult.currentRent / maxBarValue) * 100)}%`,
                            backgroundColor: colors.textTertiary,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <View style={styles.barGroup}>
                    <View style={styles.barLabelRow}>
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>Yasal sınır</Text>
                      <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                        {formatCurrencyTRY(activeResult.maxLegalRent)}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${Math.max(8, (activeResult.maxLegalRent / maxBarValue) * 100)}%`,
                            backgroundColor: colors.accent,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  {activeResult.proposedRent !== undefined ? (
                    <View style={styles.barGroup}>
                      <View style={styles.barLabelRow}>
                        <Text style={[typography.caption, { color: colors.textSecondary }]}>İstenen kira</Text>
                        <Text
                          style={[
                            typography.captionMedium,
                            { color: activeResult.isProposalAboveLimit ? colors.danger : colors.success },
                          ]}
                        >
                          {formatCurrencyTRY(activeResult.proposedRent)}
                        </Text>
                      </View>
                      <View style={[styles.barTrack, { backgroundColor: colors.surface }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              width: `${Math.max(8, (activeResult.proposedRent / maxBarValue) * 100)}%`,
                              backgroundColor: activeResult.isProposalAboveLimit
                                ? colors.danger
                                : colors.success,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ) : null}
                </View>

                {activeResult.proposedRent !== undefined ? (
                  <View
                    style={[
                      styles.diffBanner,
                      {
                        backgroundColor: colors.surface,
                        borderColor: activeResult.isProposalAboveLimit
                          ? colors.dangerBorder
                          : colors.successBorder,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.bodySmMedium,
                        { color: activeResult.isProposalAboveLimit ? colors.danger : colors.success },
                      ]}
                    >
                      {activeResult.isProposalAboveLimit
                        ? `Yasal sınırın aylık ${formatCurrencyTRY(activeResult.differenceFromLegal ?? 0)} üzerinde`
                        : 'İstenen kira yasal sınır içinde'}
                    </Text>
                    {activeResult.isProposalAboveLimit ? (
                      <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                        Bu da yılda toplam {formatCurrencyTRY((activeResult.differenceFromLegal ?? 0) * 12)} fazla ödeme demektir.
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {activeResult.isFiveYearEligible ? (
                  <Text style={[typography.caption, { color: colors.warning, lineHeight: 18 }]}>
                    Sözleşmeniz 5 yılı doldurmuş görünüyor. Bu durumda ev sahibi emsal kiralara göre kira tespit davası açabilir.
                  </Text>
                ) : null}

                {/* Direct Action Buttons */}
                <View style={styles.resultActions}>
                  <Button
                    title="İtiraz Yazısı Hazırla"
                    variant="primary"
                    size="sm"
                    onPress={handleCreateObjectionDraft}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Asistana Sor"
                    variant="secondary"
                    size="sm"
                    onPress={handleAskAssistant}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            </Animated.View>
          ) : null}

          {/* Easy Visual Date Picker Cards */}
          <Card style={{ marginTop: 14, gap: 12 }}>
            <Text style={[typography.bodySmMedium, { color: colors.textSecondary }]}>
              Sözleşme ve zam tarihleri
            </Text>

            <View style={styles.dateRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  triggerLightHaptic();
                  setShowDatePicker((p) => (p === 'start' ? null : 'start'));
                }}
                style={[
                  styles.dateBox,
                  {
                    backgroundColor: showDatePicker === 'start' ? colors.accentSoft : colors.surfaceElevated,
                    borderColor: showDatePicker === 'start' ? colors.accent : colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text style={[typography.micro, { color: colors.textTertiary }]}>Başlangıç</Text>
                <Text style={[typography.bodySmMedium, { color: colors.textPrimary, marginTop: 2 }]}>
                  {TR_MONTHS_LONG[startMonth]} {startYear}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  triggerLightHaptic();
                  setShowDatePicker((p) => (p === 'inc' ? null : 'inc'));
                }}
                style={[
                  styles.dateBox,
                  {
                    backgroundColor: showDatePicker === 'inc' ? colors.accentSoft : colors.surfaceElevated,
                    borderColor: showDatePicker === 'inc' ? colors.accent : colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                <Text style={[typography.micro, { color: colors.textTertiary }]}>Zam tarihi</Text>
                <Text style={[typography.bodySmMedium, { color: colors.textPrimary, marginTop: 2 }]}>
                  {TR_MONTHS_LONG[incMonth]} {incYear}
                </Text>
              </Pressable>
            </View>

            {showDatePicker ? (
              <Animated.View
                entering={FadeInDown.duration(motion.fastMs)}
                style={[styles.pickerPanel, { borderTopColor: colors.borderSubtle }]}
              >
                <Text style={[typography.caption, { color: colors.textTertiary, marginBottom: 6 }]}>
                  {showDatePicker === 'start' ? 'Başlangıç yılı' : 'Zam yılı'}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {(showDatePicker === 'start' ? yearChoices : incYearChoices).map((y) => {
                    const active = showDatePicker === 'start' ? startYear === y : incYear === y;
                    return (
                      <Pressable
                        key={y}
                        onPress={() => {
                          triggerSelectionHaptic();
                          if (showDatePicker === 'start') setStartYear(y);
                          else setIncYear(y);
                          setSavedResult(null);
                        }}
                        style={[
                          styles.miniChip,
                          {
                            backgroundColor: active ? colors.accent : colors.surfaceElevated,
                            borderColor: active ? colors.accent : colors.border,
                            borderRadius: radius.sm,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.captionMedium,
                            { color: active ? colors.textInverse : colors.textSecondary },
                          ]}
                        >
                          {y}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 12, marginBottom: 6 }]}>
                  Ay seçin
                </Text>
                <View style={styles.monthGrid}>
                  {TR_MONTHS.map((m, idx) => {
                    const active = showDatePicker === 'start' ? startMonth === idx : incMonth === idx;
                    return (
                      <Pressable
                        key={m}
                        onPress={() => {
                          triggerSelectionHaptic();
                          if (showDatePicker === 'start') setStartMonth(idx);
                          else setIncMonth(idx);
                          setShowDatePicker(null);
                          setSavedResult(null);
                        }}
                        style={[
                          styles.monthChip,
                          {
                            backgroundColor: active ? colors.accent : colors.surfaceElevated,
                            borderColor: active ? colors.accent : colors.border,
                            borderRadius: radius.sm,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.captionMedium,
                            { color: active ? colors.textInverse : colors.textSecondary },
                          ]}
                        >
                          {m}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Animated.View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerLightHaptic();
                setShowAdvanced((v) => !v);
              }}
              style={[styles.expandToggle, { borderTopColor: colors.borderSubtle }]}
            >
              <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
                TÜFE oranını elle değiştir (%{tufeText})
              </Text>
              <Feather
                name={showAdvanced ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={colors.textTertiary}
              />
            </Pressable>

            {showAdvanced ? (
              <TextInputField
                label="TÜFE 12 aylık ortalama (%)"
                value={tufeText}
                onChangeText={(t) => {
                  setTufeText(t);
                  setSavedResult(null);
                }}
                keyboardType="numeric"
                placeholder="43,23"
                helperText="Güncel resmi oranı tuik.gov.tr adresinden kontrol edebilirsiniz."
              />
            ) : null}
          </Card>

          {errorMsg ? (
            <Text style={[typography.captionMedium, { color: colors.danger, marginTop: 10 }]}>
              {errorMsg}
            </Text>
          ) : null}

          {savedNotice ? (
            <Text style={[typography.captionMedium, { color: colors.success, marginTop: 10 }]}>
              {savedNotice}
            </Text>
          ) : null}

          <Button
            title={mutation.isPending ? 'Kaydediliyor...' : 'Hesabı Geçmişe Kaydet'}
            variant="secondary"
            loading={mutation.isPending}
            onPress={() => void handleSaveCalculation()}
            fullWidth
            style={{ marginTop: 14 }}
          />

          <View style={{ marginTop: 22 }}>
            <DisclaimerBanner text="Bu hesaplama otomatik matematiksel formülle yapılır. Güncel resmi TÜFE oranını göndermeden önce tuik.gov.tr üzerinden kontrol etmenizi öneririz." />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

// Keep unused helper reference suppressed cleanly for future ISO editing
void parseYearMonth;

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 48,
    height: 50,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rentInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 50,
  },
  rentInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  presetStrip: {
    gap: 8,
  },
  presetChip: {
    borderWidth: 1,
    paddingHorizontal: 13,
    minHeight: 34,
    justifyContent: 'center',
  },
  resultTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  bigAmount: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  barGroup: {
    gap: 4,
  },
  barLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  diffBanner: {
    borderWidth: 1,
    padding: 12,
  },
  resultActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBox: {
    flex: 1,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  pickerPanel: {
    paddingTop: 12,
    borderTopWidth: 1,
  },
  miniChip: {
    borderWidth: 1,
    paddingHorizontal: 13,
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  monthChip: {
    width: '23%',
    flexGrow: 1,
    borderWidth: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    minHeight: 34,
  },
});
