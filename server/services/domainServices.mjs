import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { getPrimaryModelId, isGroqConfigured } from '../config/models.mjs';
import { callGroqChat, GroqApiError } from './groqClient.mjs';
import { searchLegislation } from '../rag/searchEngine.mjs';

const MAX_CONTRACT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB decoded max
const PREVIEW_DEFAULT_TUFE_RATE = 43.23;
const TEMP_CAP_START = '2022-06-11';
const TEMP_CAP_END = '2024-07-01';

const ALLOWED_PDF_MIMES = new Set(['application/pdf', 'text/plain', 'application/octet-stream']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function httpError(message, status = 400, code = 'BAD_REQUEST') {
  return Object.assign(new Error(message), { status, code });
}

function formatTRY(value) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDateTR(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

function formatPercentTR(val) {
  return `%${Number(val).toFixed(2).replace('.', ',')}`;
}

export function maskSensitiveTurkishDataServer(input) {
  let maskedText = typeof input === 'string' ? input : '';
  const summary = { tcKimlik: 0, iban: 0, phone: 0, email: 0, address: 0, total: 0 };

  maskedText = maskedText.replace(/\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/gi, () => {
    summary.iban += 1;
    return '[IBAN_GİZLENDİ]';
  });
  maskedText = maskedText.replace(/(?<!\d)[1-9]\d{10}(?!\d)/g, () => {
    summary.tcKimlik += 1;
    return '[TC_KİMLİK_GİZLENDİ]';
  });
  maskedText = maskedText.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => {
    summary.email += 1;
    return '[EPOSTA_GİZLENDİ]';
  });
  maskedText = maskedText.replace(
    /(?:\+90|0090|0)?\s?\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b/g,
    () => {
      summary.phone += 1;
      return '[TELEFON_GİZLENDİ]';
    }
  );
  maskedText = maskedText.replace(
    /^(\s*(?:açık\s+adres|adres|ikametgah|tebligat\s+adresi)\s*[:\-]\s*)(.+)$/gim,
    (_, label) => {
      summary.address += 1;
      return `${label}[ADRES_GİZLENDİ]`;
    }
  );

  summary.total = summary.tcKimlik + summary.iban + summary.phone + summary.email + summary.address;
  return { maskedText, summary };
}

function decodePdfLiteralString(raw) {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length) {
      i += 1;
      const next = raw[i];
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === 'b') out += '\b';
      else if (next === 'f') out += '\f';
      else if (/[0-7]/.test(next)) {
        let oct = next;
        for (let k = 0; k < 2 && i + 1 < raw.length && /[0-7]/.test(raw[i + 1]); k += 1) {
          i += 1;
          oct += raw[i];
        }
        out += String.fromCharCode(parseInt(oct, 8));
      } else {
        out += next;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function decodePdfHexString(hex) {
  const clean = hex.replace(/\s+/g, '');
  if (!clean || clean.length % 2 === 1) return '';
  const buf = Buffer.from(clean, 'hex');
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    // UTF-16BE
    let text = '';
    for (let i = 2; i + 1 < buf.length; i += 2) {
      text += String.fromCharCode((buf[i] << 8) | buf[i + 1]);
    }
    return text;
  }
  return buf.toString('latin1');
}

function extractTextFromPdfOperators(chunkText) {
  const parts = [];
  // Match text-showing blocks inside BT ... ET
  const btRegex = /BT([\s\S]*?)ET/g;
  let btMatch;
  while ((btMatch = btRegex.exec(chunkText)) !== null) {
    const block = btMatch[1];
    // Literal strings (...)Tj or TJ arrays
    const tokenRegex = /\(((?:\\.|[^\\()])*)\)\s*Tj|\[((?:\\.|[^\]])*?)\]\s*TJ|<([0-9A-Fa-f\s]+)>\s*Tj/g;
    let tm;
    while ((tm = tokenRegex.exec(block)) !== null) {
      if (tm[1] !== undefined) {
        parts.push(decodePdfLiteralString(tm[1]));
      } else if (tm[2] !== undefined) {
        const inner = tm[2];
        const innerRegex = /\(((?:\\.|[^\\()])*)\)|<([0-9A-Fa-f\s]+)>/g;
        let im;
        let line = '';
        while ((im = innerRegex.exec(inner)) !== null) {
          if (im[1] !== undefined) line += decodePdfLiteralString(im[1]);
          else if (im[2] !== undefined) line += decodePdfHexString(im[2]);
        }
        if (line) parts.push(line);
      } else if (tm[3] !== undefined) {
        parts.push(decodePdfHexString(tm[3]));
      }
    }
    parts.push('\n');
  }
  return parts.join(' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
}

/**
 * Pure-Node PDF text extraction (FlateDecode inflate + Tj/TJ operator decoding).
 * Zero disk writes — keeps sensitive contracts purely in memory.
 */
export function extractTextFromPdfBuffer(buffer) {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
    throw httpError('Seçilen dosya geçerli bir PDF belgesi değil.', 400, 'INVALID_PDF');
  }

  const rawLatin = buffer.toString('latin1');
  const extractedSegments = [];

  // Inflate FlateDecode streams safely
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  let inflatedCount = 0;
  while ((match = streamRegex.exec(rawLatin)) !== null && inflatedCount < 120) {
    const streamBytes = Buffer.from(match[1], 'latin1');
    let decoded = '';
    try {
      decoded = zlib.inflateSync(streamBytes).toString('latin1');
      inflatedCount += 1;
    } catch {
      decoded = match[1];
    }
    const seg = extractTextFromPdfOperators(decoded);
    if (seg && seg.length > 3) extractedSegments.push(seg);
  }

  if (extractedSegments.length === 0) {
    const direct = extractTextFromPdfOperators(rawLatin);
    if (direct && direct.length > 10) extractedSegments.push(direct);
  }

  const combined = extractedSegments.join('\n\n').replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F\u0400-\u04FF]/g, ' ').trim();
  // Require meaningful readable letter count
  const letterCount = (combined.match(/[A-Za-zÇĞİÖŞÜçğıöşü]/g) || []).length;
  if (letterCount < 25) {
    throw httpError(
      'Bu PDF dosyasından seçilebilir metin çıkarılamadı (taranmış görsel PDF olabilir). Lütfen metin tabanlı bir PDF yükleyin veya sözleşme maddelerini metin kutusuna yapıştırın.',
      422,
      'PDF_TEXT_EMPTY'
    );
  }
  return combined.slice(0, 30000);
}

export function calculateRentIncreaseServer(input) {
  const currentRent = Number(input?.currentRent);
  const contractStartDate = typeof input?.contractStartDate === 'string' ? input.contractStartDate.trim() : '';
  const increaseDate = typeof input?.increaseDate === 'string' ? input.increaseDate.trim() : '';
  const rawTufe = input?.manualTufeRate;
  const rawProposed = input?.proposedRent;

  if (!Number.isFinite(currentRent) || currentRent <= 0 || currentRent > 50_000_000) {
    throw httpError('Geçerli bir mevcut kira tutarı girin.', 400, 'INVALID_RENT');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(contractStartDate) || !/^\d{4}-\d{2}-\d{2}$/.test(increaseDate)) {
    throw httpError('Tarihler YYYY-MM-DD biçiminde olmalıdır.', 400, 'INVALID_DATE');
  }
  if (increaseDate < contractStartDate) {
    throw httpError('Artış tarihi sözleşme başlangıç tarihinden önce olamaz.', 400, 'DATE_ORDER');
  }

  const hasManualTufe = rawTufe !== undefined && rawTufe !== null && rawTufe !== '';
  const manualTufe = hasManualTufe ? Number(rawTufe) : undefined;
  if (manualTufe !== undefined && (!Number.isFinite(manualTufe) || manualTufe < 0 || manualTufe > 300)) {
    throw httpError('TÜFE oranı 0 ile 300 arasında olmalıdır.', 400, 'INVALID_TUFE');
  }

  const hasProposed = rawProposed !== undefined && rawProposed !== null && rawProposed !== '';
  const proposedRent = hasProposed ? Number(rawProposed) : undefined;
  if (proposedRent !== undefined && (!Number.isFinite(proposedRent) || proposedRent <= 0)) {
    throw httpError('Talep edilen kira tutarı pozitif bir sayı olmalıdır.', 400, 'INVALID_PROPOSED');
  }

  const isInTemporary25CapWindow = increaseDate >= TEMP_CAP_START && increaseDate < TEMP_CAP_END;
  const effectiveTufeRate = manualTufe !== undefined ? manualTufe : PREVIEW_DEFAULT_TUFE_RATE;
  const appliedLimitPercent = isInTemporary25CapWindow ? 25 : effectiveTufeRate;
  const maxIncreaseAmount = Math.round(currentRent * (appliedLimitPercent / 100) * 100) / 100;
  const maxLegalRent = Math.round((currentRent + maxIncreaseAmount) * 100) / 100;

  const start = new Date(`${contractStartDate}T00:00:00Z`);
  const inc = new Date(`${increaseDate}T00:00:00Z`);
  const elapsedYears = (inc.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  const isFiveYearEligible = elapsedYears >= 5;

  const ruleApplied = isInTemporary25CapWindow
    ? 'Geçici %25 Konut Kira Artış Sınırı (11.06.2022 – 01.07.2024 dönemi)'
    : '6098 sayılı TBK m. 344 — TÜFE 12 Aylık Ortalama Değişim Oranı Üst Sınırı';

  const officialDataSource = isInTemporary25CapWindow
    ? '7409 / 7456 sayılı Kanun geçici hükümleri (dönem sona ermiştir)'
    : manualTufe !== undefined
    ? 'Kullanıcının girdiği TÜFE 12 aylık ortalama oranı (resmi doğrulama için tuik.gov.tr)'
    : 'Sunucu referans oranı — Güncel resmi veri için tuik.gov.tr kontrol edilmelidir';

  const dataReferenceDate =
    manualTufe !== undefined
      ? `Manuel giriş · ${formatDateTR(increaseDate)}`
      : `Referans oran · ${formatDateTR(increaseDate)}`;

  const breakdown = [
    `1. Mevcut aylık kira bedeli: ${formatTRY(currentRent)}`,
    `2. Sözleşme başlangıcı: ${formatDateTR(contractStartDate)} · Artış tarihi: ${formatDateTR(increaseDate)}`,
    `3. Uygulanan kural: ${ruleApplied}`,
    `4. Yasal üst sınır oranı: ${formatPercentTR(appliedLimitPercent)}`,
    `5. Maksimum artış tutarı: ${formatTRY(currentRent)} × ${appliedLimitPercent.toFixed(2).replace('.', ',')} / 100 = ${formatTRY(maxIncreaseAmount)}`,
    `6. Uygulanabilecek en yüksek yeni kira: ${formatTRY(currentRent)} + ${formatTRY(maxIncreaseAmount)} = ${formatTRY(maxLegalRent)}`,
  ];

  let proposedPercent;
  let differenceFromLegal;
  let isProposalAboveLimit;

  if (proposedRent !== undefined) {
    proposedPercent = Math.round(((proposedRent - currentRent) / currentRent) * 10000) / 100;
    differenceFromLegal = Math.round((proposedRent - maxLegalRent) * 100) / 100;
    isProposalAboveLimit = proposedRent > maxLegalRent;
    breakdown.push(
      `7. Talep edilen kira karşılaştırması: ${formatTRY(proposedRent)} (${formatPercentTR(proposedPercent)}) — yasal üst sınıra göre fark: ${differenceFromLegal >= 0 ? '+' : ''}${formatTRY(differenceFromLegal)}.`
    );
  }

  if (isFiveYearEligible) {
    breakdown.push(
      'Not: Sözleşme 5 yılı doldurmuş görünmektedir. TBK m. 344/3 uyarınca taraflar anlaşamazsa kira bedelinin rayiç değerler gözetilerek tespiti için dava açılabilir.'
    );
  }

  return {
    id: `calc_${crypto.randomBytes(6).toString('hex')}`,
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
  };
}

function safeVal(fields, key, fallback) {
  const v = typeof fields?.[key] === 'string' ? fields[key].trim() : '';
  return v ? v.slice(0, 1200) : fallback;
}

function safeMoney(fields, key, fallback) {
  const raw = typeof fields?.[key] === 'string' ? fields[key].trim().replace(/\./g, '').replace(',', '.') : '';
  const num = Number(raw);
  if (!raw || !Number.isFinite(num)) return fallback;
  return formatTRY(num);
}

const TEMPLATE_TITLES = {
  kira_artis_itiraz: 'Kira Artışına İtiraz Mektubu',
  depozito_iade: 'Depozito İade Talebi Taslağı',
  tamirat_bildirim: 'Ayıp ve Tamirat Bildirimi Taslağı',
  tespit_on_ihtar: 'Kira Bedeli Tespiti Ön Yazısı',
};

export async function generateDocumentServer(input) {
  const templateId = typeof input?.template_id === 'string' ? input.template_id.trim() : '';
  if (!Object.prototype.hasOwnProperty.call(TEMPLATE_TITLES, templateId)) {
    throw httpError('Geçersiz belge şablonu seçildi.', 400, 'INVALID_TEMPLATE');
  }

  const fields = input?.fields && typeof input.fields === 'object' ? input.fields : {};
  const today = formatDateTR(new Date().toISOString().slice(0, 10));
  const headerWarning =
    '[TASLAK METİN — Göndermeden önce kişisel bilgileri doğrulayınız ve gerekirse bir avukata danışınız.]\n\n';

  let content = '';
  switch (templateId) {
    case 'kira_artis_itiraz': {
      const tenant = safeVal(fields, 'tenantName', '[Kiracı Ad Soyad]');
      const landlord = safeVal(fields, 'landlordName', '[Ev Sahibi Ad Soyad]');
      const address = safeVal(fields, 'propertyAddress', '[Kiralanan Taşınmaz Adresi]');
      const contractDate = safeVal(fields, 'contractDate', '[Sözleşme Tarihi]');
      const currentRent = safeMoney(fields, 'currentRent', '[Mevcut Kira]');
      const requestedRent = safeMoney(fields, 'requestedRent', '[Talep Edilen Kira]');
      const legalMax = safeMoney(fields, 'legalMaxRent', '[Yasal Üst Sınır Kira]');
      const limitRaw = typeof fields.legalLimitPercent === 'string' ? fields.legalLimitPercent.trim().replace(',', '.') : '';
      const limitNum = Number(limitRaw);
      const limitText = Number.isFinite(limitNum) && limitRaw ? formatPercentTR(limitNum) : '[TÜFE 12 Aylık Ortalama Oranı]';

      content =
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${landlord}\n` +
        `Konu: Kira Artışı Talebine İlişkin İtiraz ve Yasal Sınır Bildirimi\n\n` +
        `${address} adresindeki taşınmazda ${contractDate} başlangıç tarihli konut kira sözleşmesi uyarınca kiracı olarak bulunmaktayım.\n\n` +
        `Tarafınızca yeni dönem için ${currentRent} olan aylık kira bedelinin ${requestedRent} olarak belirlenmesi talep edilmiştir. Ancak 6098 sayılı Türk Borçlar Kanunu’nun 344. maddesi gereğince yenilenen kira dönemlerinde yapılacak artış, bir önceki kira yılında TÜFE’deki oniki aylık ortalamalara göre değişim oranını (${limitText}) geçemez.\n\n` +
        `Bu doğrultuda, resmi TÜİK verisi ile doğrulanmak kaydıyla uygulanabilecek en yüksek kira bedeli ${legalMax} olarak hesaplanmıştır. Yasal sınırı aşan artış talebini kabul etmediğimi, yeni dönem kira ödemelerimi kanunun öngördüğü sınır çerçevesinde düzenli olarak sürdüreceğimi bilgilerinize sunarım.\n\n` +
        `Saygılarımla,\n${tenant}\nİmza: __________________`;
      break;
    }
    case 'depozito_iade': {
      const tenant = safeVal(fields, 'tenantName', '[Kiracı Ad Soyad]');
      const landlord = safeVal(fields, 'landlordName', '[Ev Sahibi Ad Soyad]');
      const address = safeVal(fields, 'propertyAddress', '[Tahliye Edilen Adres]');
      const evacDate = safeVal(fields, 'evacuationDate', '[Anahtar Teslim Tarihi]');
      const deposit = safeMoney(fields, 'depositAmount', '[Depozito Tutarı]');
      const ibanNote = safeVal(fields, 'ibanNote', '[IBAN bilginizi buraya ekleyiniz]');

      content =
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${landlord}\n` +
        `Konu: Güvence Bedelinin (Depozito) İadesi Talebi\n\n` +
        `${address} adresindeki konutu ${evacDate} tarihinde kira sözleşmesine uygun ve eksiksiz olarak tahliye ederek anahtarları teslim etmiş bulunmaktayım. Tarafıma ait birikmiş kira, aidat veya fatura borcu bulunmamaktadır.\n\n` +
        `6098 sayılı Türk Borçlar Kanunu’nun 342. maddesi kapsamında tarafınıza teslim edilen ${deposit} tutarındaki güvence bedelinin (varsa vadeli hesap getirisiyle birlikte) işbu yazının tebliğinden itibaren 7 (yedi) iş günü içinde aşağıdaki hesaba iade edilmesini talep ederim.\n\n` +
        `Hesap / IBAN: ${ibanNote}\n\n` +
        `Süresi içinde iade yapılmaması hâlinde yasal haklarımı saklı tuttuğumu bildiririm.\n\n` +
        `Saygılarımla,\n${tenant}\nİmza: __________________`;
      break;
    }
    case 'tamirat_bildirim': {
      const tenant = safeVal(fields, 'tenantName', '[Kiracı Ad Soyad]');
      const landlord = safeVal(fields, 'landlordName', '[Ev Sahibi Ad Soyad]');
      const address = safeVal(fields, 'propertyAddress', '[Kiralanan Adres]');
      const issue = safeVal(fields, 'issueDescription', '[Arıza veya ayıp açıklaması]');
      const deadline = safeVal(fields, 'deadlineDays', '7');

      content =
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${landlord}\n` +
        `Konu: Kiralanan Konuttaki Ayıbın / Arızanın Giderilmesi Talebi\n\n` +
        `${address} adresinde kiracı olarak ikamet etmekteyim. Konutta aşağıda belirtilen ve olağan kullanımım dışındaki esaslı arıza ortaya çıkmıştır:\n\n` +
        `"${issue}"\n\n` +
        `6098 sayılı Türk Borçlar Kanunu’nun 301. maddesi uyarınca kiraya veren, kiralananı sözleşme süresince kullanıma elverişli durumda bulundurmakla yükümlüdür. Aynı Kanun’un 305 ve 306. maddeleri çerçevesinde söz konusu ayıbın ${deadline} gün içinde giderilmesini talep ediyorum.\n\n` +
        `Belirtilen süre içinde müdahale edilmemesi hâlinde, arızayı kiraya veren hesabına giderme ve kira bedelinden mahsup/indirim gibi yasal haklarımı kullanabileceğimi bilgilerinize sunarım.\n\n` +
        `Saygılarımla,\n${tenant}\nİmza: __________________`;
      break;
    }
    case 'tespit_on_ihtar': {
      const sender = safeVal(fields, 'senderName', '[Gönderen Ad Soyad]');
      const recipient = safeVal(fields, 'recipientName', '[Muhatap Ad Soyad]');
      const address = safeVal(fields, 'propertyAddress', '[Kiralanan Adres]');
      const contractDate = safeVal(fields, 'contractDate', '[Sözleşme Başlangıç Tarihi]');
      const currentRent = safeMoney(fields, 'currentRent', '[Mevcut Kira]');
      const proposedRent = safeMoney(fields, 'proposedRent', '[Önerilen Yeni Kira]');

      content =
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${recipient}\n` +
        `Konu: Kira Bedelinin Uyarlanması / Tespiti Hakkında Görüşme Daveti\n\n` +
        `${address} adresindeki taşınmaza ilişkin ${contractDate} başlangıç tarihli kira sözleşmemizde beş yıllık süre dolmuştur / dolmak üzeredir. Mevcut aylık kira bedeli ${currentRent} olarak uygulanmaktadır.\n\n` +
        `6098 sayılı Türk Borçlar Kanunu’nun 344. maddesinin 3. fıkrası uyarınca beş yıldan uzun süreli kira ilişkilerinde kira bedelinin; TÜFE değişim oranı, kiralananın durumu ve emsal kira bedelleri gözetilerek hakkaniyete uygun biçimde belirlenmesi mümkündür.\n\n` +
        `Dava ve yargılama giderlerine gerek kalmadan uzlaşma sağlanabilmesi amacıyla yeni dönem kira bedelinin ${proposedRent} olarak belirlenmesini öneriyor, değerlendirmenizi yazılı olarak paylaşmanızı rica ediyorum.\n\n` +
        `Saygılarımla,\n${sender}\nİmza: __________________`;
      break;
    }
  }

  // Optional Groq wording polish when explicitly requested & server key is configured
  if (input?.use_llm_polish && isGroqConfigured()) {
    try {
      const polished = await callGroqChat({
        model: getPrimaryModelId(),
        temperature: 0.15,
        maxTokens: 900,
        messages: [
          {
            role: 'system',
            content:
              'Sen Türk hukuku dil editörüsün. Verilen taslak metindeki tarih, tutar, isim, adres ve kanun maddesi numaralarını KESİNLİKLE değiştirmeden yalnızca anlatımı daha açık ve resmi hale getir. Yeni hukuki iddia ekleme. Başlık uyarısını koru.',
          },
          { role: 'user', content },
        ],
      });
      if (polished?.content?.trim()) {
        content = polished.content.trim();
      }
    } catch {
      // Keep deterministic official template text if polish fails
    }
  }

  return {
    id: `doc_${crypto.randomBytes(6).toString('hex')}`,
    template_id: templateId,
    title: TEMPLATE_TITLES[templateId],
    content,
    is_draft: true,
    disclaimer:
      'Bu belge bilgilendirme amaçlı bir taslaktır; hukuki tavsiye yerine geçmez. Göndermeden önce tüm bilgileri doğrulayın ve gerekirse bir avukata danışın.',
    created_at: new Date().toISOString(),
  };
}

function parseJsonFromModelText(raw) {
  if (typeof raw !== 'string') return null;
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

function estimateClauseCount(text) {
  const matches = text.match(/\b(?:madde|md\.)\s*\d+/gi);
  if (matches && matches.length > 0) return matches.length;
  return Math.max(1, text.split(/\n{2,}/).filter((p) => p.trim().length > 20).length);
}

/**
 * Contract Analysis (server-side only, zero persistent storage of uploaded contracts).
 * Uses real PDF text extraction + PII masking + Hybrid RAG + Groq Llama 3.3 70B.
 * Never fabricates fake AI analysis when GROQ_API_KEY is missing.
 */
export async function analyzeContractServer(input) {
  if (!input?.consent_accepted) {
    throw httpError('Sözleşme analizi için gizlilik ve bilgilendirme onayı gereklidir.', 400, 'CONSENT_REQUIRED');
  }

  const sourceType =
    input.source_type === 'pdf' || input.source_type === 'image' ? input.source_type : 'text';
  const fileName =
    typeof input.file_name === 'string' && input.file_name.trim()
      ? input.file_name.trim().slice(0, 140)
      : sourceType === 'text'
      ? 'Sözleşme Metni'
      : 'Yuklenen_Sozlesme';
  const mimeType = typeof input.mime_type === 'string' ? input.mime_type.trim().toLowerCase() : '';

  let rawText = '';

  if (sourceType === 'text') {
    rawText = typeof input.text === 'string' ? input.text.trim() : '';
    if (rawText.length < 30) {
      throw httpError('Lütfen en az 30 karakterlik sözleşme metni girin.', 400, 'TEXT_TOO_SHORT');
    }
    if (rawText.length > 40000) {
      throw httpError('Sözleşme metni çok uzun (en fazla 40.000 karakter).', 413, 'TEXT_TOO_LARGE');
    }
  } else if (sourceType === 'pdf') {
    if (mimeType && !ALLOWED_PDF_MIMES.has(mimeType)) {
      throw httpError('Yalnızca PDF veya düz metin (.txt) dosyaları kabul edilir.', 415, 'UNSUPPORTED_TYPE');
    }
    const base64 = typeof input.file_base64 === 'string' ? input.file_base64.trim() : '';
    if (!base64) {
      throw httpError(
        'PDF içeriği sunucuya gönderilmedi. Lütfen dosyayı yeniden seçin veya metni yapıştırın.',
        400,
        'FILE_CONTENT_MISSING'
      );
    }
    const cleanB64 = base64.replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanB64, 'base64');
    if (buffer.length === 0) {
      throw httpError('Dosya içeriği boş veya bozuk.', 400, 'EMPTY_FILE');
    }
    if (buffer.length > MAX_CONTRACT_FILE_BYTES) {
      throw httpError('Dosya boyutu 5 MB sınırını aşıyor.', 413, 'FILE_TOO_LARGE');
    }
    if (mimeType === 'text/plain' || fileName.toLowerCase().endsWith('.txt')) {
      rawText = buffer.toString('utf-8').trim();
      if (rawText.length < 30) {
        throw httpError('Metin dosyasındaki içerik analiz için çok kısa.', 400, 'TEXT_TOO_SHORT');
      }
    } else {
      rawText = extractTextFromPdfBuffer(buffer);
    }
  } else {
    // Image uploads require an OCR service not bundled in this backend
    if (mimeType && !ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw httpError('Desteklenmeyen görsel türü. JPG, PNG veya WebP yükleyin.', 415, 'UNSUPPORTED_TYPE');
    }
    throw httpError(
      'Fotoğraf/görsel OCR servisi bu sunucuda henüz etkin değil. Lütfen metin tabanlı PDF/.txt yükleyin veya sözleşme maddelerini metin kutusuna yapıştırın.',
      422,
      'OCR_NOT_CONFIGURED'
    );
  }

  // Always mask sensitive personal data server-side before LLM invocation
  const pii = maskSensitiveTurkishDataServer(rawText);
  const maskedText = pii.maskedText;
  const extractedClauseCount = estimateClauseCount(maskedText);

  if (!isGroqConfigured()) {
    throw new GroqApiError(
      'Canlı yapay zekâ sözleşme analizi için sunucuda GROQ_API_KEY tanımlı olmalıdır. Eksik API anahtarı nedeniyle sahte analiz sonucu üretilmedi.',
      'MISSING_API_KEY',
      503
    );
  }

  // Ground analysis with active Turkish lease & contract law articles via Hybrid RAG
  const ragRes = searchLegislation({
    query: `kira sözleşmesi artış depozito cezai şart muacceliyet tahliye taahhüdü bakım onarım ${maskedText.slice(0, 600)}`,
    mode: 'rerank',
    topK: 8,
    includeHistorical: false,
  });

  const ragContext = ragRes.results
    .map(
      (r, idx) =>
        `[K${idx + 1}] ${r.doc.lawCode} ${r.doc.articleNumber} — ${r.doc.title}: ${r.doc.text} (Kaynak: ${r.doc.sourceUrl})`
    )
    .join('\n');

  const systemPrompt = [
    'Sen Türkiye Cumhuriyeti mevzuatına dayalı sözleşme inceleme asistanısın (KiraBilge).',
    'Yalnızca aşağıdaki [K#] mevzuat kaynaklarına dayanarak sözleşmedeki maddeleri incele. Kaynakta olmayan kanun numarası veya yargı kararı UYDURMA.',
    'Bu çıktı bir mahkeme kararı veya avukatlık görüşü değildir; belirsiz maddelerde belirsizliği açıkça yaz.',
    'Yanıtını SADECE geçerli JSON formatında ver (markdown açıklaması ekleme):',
    '{',
    '  "summary": "Kısa genel özet (2-3 cümle, Türkçe)",',
    '  "warnings": ["Genel uyarı veya eksik bilgi notu"],',
    '  "risks": [',
    '    {',
    '      "clauseNumber": "Madde 1",',
    '      "clauseText": "İlgili kısa alıntı",',
    '      "riskLevel": "yuksek" | "orta" | "dusuk" | "bilgi",',
    '      "issueTitle": "Kısa başlık",',
    '      "explanation": "Neden riskli/belirsiz olduğuna dair açık hukuki gerekçe",',
    '      "legalBasis": "Yalnızca [K#] kaynaklarındaki kanun ve madde adı",',
    '      "recommendation": "Somut ve uygulanabilir öneri"',
    '    }',
    '  ]',
    '}',
    '',
    'MEVZUAT KAYNAKLARI:',
    ragContext,
  ].join('\n');

  const modelId = getPrimaryModelId();
  const llm = await callGroqChat({
    model: modelId,
    temperature: 0.1,
    maxTokens: 1800,
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Dosya adı: ${fileName}\n\nMaskelenmiş sözleşme metni:\n${maskedText.slice(0, 14000)}`,
      },
    ],
  });

  const parsed = parseJsonFromModelText(llm.content);
  if (!parsed || !Array.isArray(parsed.risks)) {
    throw httpError(
      'Yapay zekâ yanıtı yapılandırılmış JSON biçiminde ayrıştırılamadı. Lütfen tekrar deneyin.',
      502,
      'INVALID_MODEL_OUTPUT'
    );
  }

  const allowedLevels = new Set(['yuksek', 'orta', 'dusuk', 'bilgi']);
  const risks = parsed.risks.slice(0, 25).map((r, idx) => ({
    id: `risk_${idx + 1}_${crypto.randomBytes(3).toString('hex')}`,
    clauseNumber: typeof r?.clauseNumber === 'string' && r.clauseNumber.trim() ? r.clauseNumber.trim() : `Madde ${idx + 1}`,
    clauseText: typeof r?.clauseText === 'string' ? r.clauseText.trim().slice(0, 500) : '',
    riskLevel: allowedLevels.has(r?.riskLevel) ? r.riskLevel : 'orta',
    issueTitle: typeof r?.issueTitle === 'string' && r.issueTitle.trim() ? r.issueTitle.trim() : 'İncelenmesi gereken madde',
    explanation: typeof r?.explanation === 'string' ? r.explanation.trim() : '',
    legalBasis: typeof r?.legalBasis === 'string' ? r.legalBasis.trim() : 'İlgili TBK hükümleri (mevzuatla doğrulayınız)',
    recommendation: typeof r?.recommendation === 'string' ? r.recommendation.trim() : 'Bir avukata danışarak maddeyi güncelleyin.',
  }));

  const warnings = Array.isArray(parsed.warnings)
    ? parsed.warnings.filter((w) => typeof w === 'string' && w.trim()).slice(0, 8)
    : [];
  warnings.push(
    'Bu değerlendirme otomatik yapay zekâ incelemesidir; mahkeme kararı veya kesin hukuki tavsiye değildir. Yüklenen dosya sunucuda kalıcı olarak saklanmamıştır.'
  );

  return {
    id: `cnt_${crypto.randomBytes(6).toString('hex')}`,
    createdAt: new Date().toISOString(),
    fileName,
    sourceType,
    summary:
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : `${extractedClauseCount} bölüm incelendi ve ${risks.length} bulgu raporlandı.`,
    extractedClauseCount,
    risks,
    warnings,
    piiSummary: pii.summary,
  };
}
