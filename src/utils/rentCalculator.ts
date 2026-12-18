import { RentCalculationInput, RentCalculationResult } from '@/types';
import { createId, formatCurrencyTRY, formatDateTR, formatPercentTR } from '@/utils/formatters';

/**
 * Editable reference constant used strictly in explicit Mock / Preview mode.
 * Always verify the current official TÜFE 12-month average rate on tuik.gov.tr.
 */
export const PREVIEW_DEFAULT_TUFE_RATE = 43.23;

const TEMP_CAP_START = '2022-06-11';
const TEMP_CAP_END = '2024-07-01';

/**
 * Deterministic residential rental increase calculation per 6098 sayılı TBK m. 344.
 * Calculation is never delegated to the language model.
 */
export function calculateRentIncreaseDeterministic(
  input: RentCalculationInput,
  options: { isMockData?: boolean; sourceLabel?: string; referenceDate?: string } = {}
): RentCalculationResult {
  const { currentRent, contractStartDate, increaseDate, manualTufeRate, proposedRent } = input;

  const isInTemporary25CapWindow =
    increaseDate >= TEMP_CAP_START && increaseDate < TEMP_CAP_END;

  const effectiveTufeRate =
    typeof manualTufeRate === 'number' && Number.isFinite(manualTufeRate) && manualTufeRate >= 0
      ? manualTufeRate
      : PREVIEW_DEFAULT_TUFE_RATE;

  const appliedLimitPercent = isInTemporary25CapWindow ? 25 : effectiveTufeRate;
  const maxIncreaseAmount = Math.round(currentRent * (appliedLimitPercent / 100) * 100) / 100;
  const maxLegalRent = Math.round((currentRent + maxIncreaseAmount) * 100) / 100;

  const start = new Date(`${contractStartDate}T00:00:00Z`);
  const inc = new Date(`${increaseDate}T00:00:00Z`);
  const elapsedYears =
    !Number.isNaN(start.getTime()) && !Number.isNaN(inc.getTime())
      ? (inc.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
      : 0;
  const isFiveYearEligible = elapsedYears >= 5;

  const ruleApplied = isInTemporary25CapWindow
    ? 'Geçici %25 Konut Kira Artış Sınırı (11.06.2022 – 01.07.2024 dönemi)'
    : '6098 sayılı TBK m. 344 — TÜFE 12 Aylık Ortalama Değişim Oranı Üst Sınırı';

  const officialDataSource = isInTemporary25CapWindow
    ? '7409 / 7456 sayılı Kanun geçici hükümleri (dönem sona ermiştir)'
    : options.sourceLabel ??
      (manualTufeRate !== undefined
        ? 'Kullanıcının girdiği TÜFE 12 aylık ortalama oranı (resmi doğrulama için tuik.gov.tr)'
        : 'Örnek Mod Referans Oranı — Güncel resmi veri için tuik.gov.tr kontrol edilmelidir');

  const dataReferenceDate =
    options.referenceDate ??
    (manualTufeRate !== undefined
      ? `Manuel giriş · ${formatDateTR(increaseDate)}`
      : 'Örnek Geliştirme Verisi (Güncellenmeli)');

  const breakdown: string[] = [
    `1. Mevcut aylık kira bedeli: ${formatCurrencyTRY(currentRent)}`,
    `2. Sözleşme başlangıcı: ${formatDateTR(contractStartDate)} · Artış tarihi: ${formatDateTR(increaseDate)}`,
    `3. Uygulanan kural: ${ruleApplied}`,
    `4. Yasal üst sınır oranı: ${formatPercentTR(appliedLimitPercent)}`,
    `5. Maksimum artış tutarı: ${formatCurrencyTRY(currentRent)} × ${appliedLimitPercent.toFixed(2).replace('.', ',')} / 100 = ${formatCurrencyTRY(maxIncreaseAmount)}`,
    `6. Uygulanabilecek en yüksek yeni kira: ${formatCurrencyTRY(currentRent)} + ${formatCurrencyTRY(maxIncreaseAmount)} = ${formatCurrencyTRY(maxLegalRent)}`,
  ];

  let proposedPercent: number | undefined;
  let differenceFromLegal: number | undefined;
  let isProposalAboveLimit: boolean | undefined;

  if (typeof proposedRent === 'number' && Number.isFinite(proposedRent) && proposedRent > 0) {
    proposedPercent = Math.round(((proposedRent - currentRent) / currentRent) * 10000) / 100;
    differenceFromLegal = Math.round((proposedRent - maxLegalRent) * 100) / 100;
    isProposalAboveLimit = proposedRent > maxLegalRent;
    breakdown.push(
      `7. Talep edilen kira karşılaştırması: ${formatCurrencyTRY(proposedRent)} (${formatPercentTR(proposedPercent)}) — yasal üst sınıra göre fark: ${differenceFromLegal >= 0 ? '+' : ''}${formatCurrencyTRY(differenceFromLegal)}.`
    );
  }

  if (isFiveYearEligible) {
    breakdown.push(
      'Not: Sözleşme 5 yılı doldurmuş görünmektedir. TBK m. 344/3 uyarınca taraflar anlaşamazsa kira bedelinin rayiç değerler gözetilerek tespiti için dava açılabilir.'
    );
  }

  return {
    id: createId('calc'),
    createdAt: new Date().toISOString(),
    currentRent,
    contractStartDate,
    increaseDate,
    appliedLimitPercent,
    maxIncreaseAmount,
    maxLegalRent,
    ruleApplied,
    officialDataSource,
    dataReferenceDate,
    isFiveYearEligible,
    proposedRent,
    proposedPercent,
    differenceFromLegal,
    isProposalAboveLimit,
    breakdown,
    disclaimer:
      'Bu hesaplama deterministik matematiksel formülle üretilmiş genel bilgilendirme amaçlı bir ön hesaptır. İşyeri kiraları veya özel dava süreçleri için resmi TÜİK verisi ve hukuki danışmanlık esas alınmalıdır.',
    isMockData: Boolean(options.isMockData),
  };
}
