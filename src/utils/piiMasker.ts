import { PiiMaskSummary } from '@/types';

export interface PiiMaskResult {
  maskedText: string;
  summary: PiiMaskSummary;
}

/**
 * Deterministic client-side masking for sensitive Turkish personal data
 * before any contract text leaves the device.
 */
export function maskSensitiveTurkishData(input: string): PiiMaskResult {
  let maskedText = input;
  const summary: PiiMaskSummary = {
    tcKimlik: 0,
    iban: 0,
    phone: 0,
    email: 0,
    address: 0,
    total: 0,
  };

  // Turkish IBAN: TR + 24 digits (with optional spaces)
  maskedText = maskedText.replace(
    /\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/gi,
    () => {
      summary.iban += 1;
      return '[IBAN_GİZLENDİ]';
    }
  );

  // Turkish Identity Number (TC Kimlik No): 11 digits starting with 1-9
  maskedText = maskedText.replace(
    /(?<!\d)[1-9]\d{10}(?!\d)/g,
    () => {
      summary.tcKimlik += 1;
      return '[TC_KİMLİK_GİZLENDİ]';
    }
  );

  // Email addresses
  maskedText = maskedText.replace(
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    () => {
      summary.email += 1;
      return '[EPOSTA_GİZLENDİ]';
    }
  );

  // Turkish phone numbers (+90 5xx / 05xx / 5xx xxx xx xx)
  maskedText = maskedText.replace(
    /(?:\+90|0090|0)?\s?\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g,
    () => {
      summary.phone += 1;
      return '[TELEFON_GİZLENDİ]';
    }
  );

  // Explicitly labeled address lines (e.g. "Adres: ...")
  maskedText = maskedText.replace(
    /^(\s*(?:açık\s+adres|adres|ikametgah|tebligat\s+adresi)\s*[:\-]\s*)(.+)$/gim,
    (_, label: string) => {
      summary.address += 1;
      return `${label}[ADRES_GİZLENDİ]`;
    }
  );

  summary.total =
    summary.tcKimlik +
    summary.iban +
    summary.phone +
    summary.email +
    summary.address;

  return { maskedText, summary };
}
