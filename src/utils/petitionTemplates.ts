import { DocumentTemplateId } from '@/types';
import { formatCurrencyTRY, formatDateTR, formatPercentTR } from '@/utils/formatters';

export interface TemplateFieldDef {
  key: string;
  label: string;
  placeholder: string;
  keyboardType?: 'default' | 'numeric';
  multiline?: boolean;
}

export interface DocumentTemplateDef {
  id: DocumentTemplateId;
  title: string;
  shortTitle: string;
  description: string;
  legalBasis: string;
  fields: TemplateFieldDef[];
}

export const DOCUMENT_TEMPLATES: DocumentTemplateDef[] = [
  {
    id: 'kira_artis_itiraz',
    title: 'Kira Artışına İtiraz Mektubu',
    shortTitle: 'Artış İtirazı',
    description: 'Yasal üst sınırı aşan kira artışı talebine yazılı itiraz taslağı.',
    legalBasis: '6098 sayılı TBK m. 344',
    fields: [
      { key: 'tenantName', label: 'Kiracı Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'landlordName', label: 'Ev Sahibi Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'propertyAddress', label: 'Kiralanan Adres', placeholder: 'İl / İlçe / Mahalle (taslakta düzenleyin)', multiline: true },
      { key: 'contractDate', label: 'Sözleşme Başlangıç Tarihi', placeholder: 'GG.AA.YYYY' },
      { key: 'currentRent', label: 'Mevcut Aylık Kira (TL)', placeholder: '20000', keyboardType: 'numeric' },
      { key: 'requestedRent', label: 'Talep Edilen Kira (TL)', placeholder: '34000', keyboardType: 'numeric' },
      { key: 'legalLimitPercent', label: 'Uygulanabilir Üst Sınır (%)', placeholder: '43,23', keyboardType: 'numeric' },
      { key: 'legalMaxRent', label: 'Hesaplanan Yasal Kira (TL)', placeholder: '28646', keyboardType: 'numeric' },
    ],
  },
  {
    id: 'depozito_iade',
    title: 'Depozito İade Talebi Taslağı',
    shortTitle: 'Depozito İadesi',
    description: 'Tahliye sonrası güvence bedelinin iadesi için yazılı talep metni.',
    legalBasis: '6098 sayılı TBK m. 342',
    fields: [
      { key: 'tenantName', label: 'Kiracı Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'landlordName', label: 'Ev Sahibi Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'propertyAddress', label: 'Tahliye Edilen Adres', placeholder: 'İl / İlçe / Mahalle', multiline: true },
      { key: 'evacuationDate', label: 'Anahtar Teslim Tarihi', placeholder: 'GG.AA.YYYY' },
      { key: 'depositAmount', label: 'Depozito Tutarı (TL)', placeholder: '40000', keyboardType: 'numeric' },
      { key: 'ibanNote', label: 'Ödeme Bilgisi (İsteğe Bağlı)', placeholder: '[IBAN bilginizi göndermeden önce ekleyiniz]' },
    ],
  },
  {
    id: 'tamirat_bildirim',
    title: 'Ayıp ve Tamirat Bildirimi Taslağı',
    shortTitle: 'Tamirat Talebi',
    description: 'Kombi, tesisat veya yapısal arızanın giderilmesi için bildirim taslağı.',
    legalBasis: '6098 sayılı TBK m. 301, 305-306',
    fields: [
      { key: 'tenantName', label: 'Kiracı Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'landlordName', label: 'Ev Sahibi Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'propertyAddress', label: 'Kiralanan Adres', placeholder: 'İl / İlçe / Mahalle', multiline: true },
      { key: 'issueDescription', label: 'Arıza / Ayıp Açıklaması', placeholder: 'Örn. Kombi ana kart arızası nedeniyle ısınma sağlanamıyor.', multiline: true },
      { key: 'deadlineDays', label: 'Tanınan Süre (Gün)', placeholder: '7', keyboardType: 'numeric' },
    ],
  },
  {
    id: 'tespit_on_ihtar',
    title: 'Kira Bedeli Tespiti Ön Yazısı',
    shortTitle: 'Tespit Ön Yazısı',
    description: 'Beş yılı dolduran kira ilişkilerinde uzlaşma ve bildirim amaçlı taslak.',
    legalBasis: '6098 sayılı TBK m. 344/3',
    fields: [
      { key: 'senderName', label: 'Gönderen Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'recipientName', label: 'Muhatap Ad Soyad', placeholder: 'Ad Soyad' },
      { key: 'propertyAddress', label: 'Kiralanan Adres', placeholder: 'İl / İlçe / Mahalle', multiline: true },
      { key: 'contractDate', label: 'Sözleşme Başlangıç Tarihi', placeholder: 'GG.AA.YYYY' },
      { key: 'currentRent', label: 'Mevcut Kira (TL)', placeholder: '18000', keyboardType: 'numeric' },
      { key: 'proposedRent', label: 'Önerilen Yeni Kira (TL)', placeholder: '26000', keyboardType: 'numeric' },
    ],
  },
];

function safeVal(values: Record<string, string>, key: string, fallback: string): string {
  const v = values[key]?.trim();
  return v ? v : fallback;
}

function safeMoney(values: Record<string, string>, key: string, fallback: string): string {
  const raw = values[key]?.trim().replace(/\./g, '').replace(',', '.');
  const num = Number(raw);
  if (!raw || !Number.isFinite(num)) return fallback;
  return formatCurrencyTRY(num);
}

export function generateDraftDocument(
  templateId: DocumentTemplateId,
  values: Record<string, string>
): string {
  const today = formatDateTR(new Date().toISOString().slice(0, 10));
  const headerWarning =
    '[TASLAK METİN — Göndermeden önce kişisel bilgileri doğrulayınız ve gerekirse bir avukata danışınız.]\n\n';

  switch (templateId) {
    case 'kira_artis_itiraz': {
      const tenant = safeVal(values, 'tenantName', '[Kiracı Ad Soyad]');
      const landlord = safeVal(values, 'landlordName', '[Ev Sahibi Ad Soyad]');
      const address = safeVal(values, 'propertyAddress', '[Kiralanan Taşınmaz Adresi]');
      const contractDate = safeVal(values, 'contractDate', '[Sözleşme Tarihi]');
      const currentRent = safeMoney(values, 'currentRent', '[Mevcut Kira]');
      const requestedRent = safeMoney(values, 'requestedRent', '[Talep Edilen Kira]');
      const legalMax = safeMoney(values, 'legalMaxRent', '[Yasal Üst Sınır Kira]');
      const limitRaw = values.legalLimitPercent?.trim().replace(',', '.');
      const limitNum = Number(limitRaw);
      const limitText = Number.isFinite(limitNum) && limitRaw ? formatPercentTR(limitNum) : '[TÜFE 12 Aylık Ortalama Oranı]';

      return (
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${landlord}\n` +
        `Konu: Kira Artışı Talebine İlişkin İtiraz ve Yasal Sınır Bildirimi\n\n` +
        `${address} adresindeki taşınmazda ${contractDate} başlangıç tarihli konut kira sözleşmesi uyarınca kiracı olarak bulunmaktayım.\n\n` +
        `Tarafınızca yeni dönem için ${currentRent} olan aylık kira bedelinin ${requestedRent} olarak belirlenmesi talep edilmiştir. Ancak 6098 sayılı Türk Borçlar Kanunu’nun 344. maddesi gereğince yenilenen kira dönemlerinde yapılacak artış, bir önceki kira yılında TÜFE’deki oniki aylık ortalamalara göre değişim oranını (${limitText}) geçemez.\n\n` +
        `Bu doğrultuda, resmi TÜİK verisi ile doğrulanmak kaydıyla uygulanabilecek en yüksek kira bedeli ${legalMax} olarak hesaplanmıştır. Yasal sınırı aşan artış talebini kabul etmediğimi, yeni dönem kira ödemelerimi kanunun öngördüğü sınır çerçevesinde düzenli olarak sürdüreceğimi bilgilerinize sunarım.\n\n` +
        `Saygılarımla,\n${tenant}\nİmza: __________________`
      );
    }

    case 'depozito_iade': {
      const tenant = safeVal(values, 'tenantName', '[Kiracı Ad Soyad]');
      const landlord = safeVal(values, 'landlordName', '[Ev Sahibi Ad Soyad]');
      const address = safeVal(values, 'propertyAddress', '[Tahliye Edilen Adres]');
      const evacDate = safeVal(values, 'evacuationDate', '[Anahtar Teslim Tarihi]');
      const deposit = safeMoney(values, 'depositAmount', '[Depozito Tutarı]');
      const ibanNote = safeVal(values, 'ibanNote', '[IBAN bilginizi buraya ekleyiniz]');

      return (
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${landlord}\n` +
        `Konu: Güvence Bedelinin (Depozito) İadesi Talebi\n\n` +
        `${address} adresindeki konutu ${evacDate} tarihinde kira sözleşmesine uygun ve eksiksiz olarak tahliye ederek anahtarları teslim etmiş bulunmaktayım. Tarafıma ait birikmiş kira, aidat veya fatura borcu bulunmamaktadır.\n\n` +
        `6098 sayılı Türk Borçlar Kanunu’nun 342. maddesi kapsamında tarafınıza teslim edilen ${deposit} tutarındaki güvence bedelinin (varsa vadeli hesap getirisiyle birlikte) işbu yazının tebliğinden itibaren 7 (yedi) iş günü içinde aşağıdaki hesaba iade edilmesini talep ederim.\n\n` +
        `Hesap / IBAN: ${ibanNote}\n\n` +
        `Süresi içinde iade yapılmaması hâlinde yasal haklarımı saklı tuttuğumu bildiririm.\n\n` +
        `Saygılarımla,\n${tenant}\nİmza: __________________`
      );
    }

    case 'tamirat_bildirim': {
      const tenant = safeVal(values, 'tenantName', '[Kiracı Ad Soyad]');
      const landlord = safeVal(values, 'landlordName', '[Ev Sahibi Ad Soyad]');
      const address = safeVal(values, 'propertyAddress', '[Kiralanan Adres]');
      const issue = safeVal(values, 'issueDescription', '[Arıza veya ayıp açıklaması]');
      const deadline = safeVal(values, 'deadlineDays', '7');

      return (
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${landlord}\n` +
        `Konu: Kiralanan Konuttaki Ayıbın / Arızanın Giderilmesi Talebi\n\n` +
        `${address} adresinde kiracı olarak ikamet etmekteyim. Konutta aşağıda belirtilen ve olağan kullanımım dışındaki esaslı arıza ortaya çıkmıştır:\n\n` +
        `"${issue}"\n\n` +
        `6098 sayılı Türk Borçlar Kanunu’nun 301. maddesi uyarınca kiraya veren, kiralananı sözleşme süresince kullanıma elverişli durumda bulundurmakla yükümlüdür. Aynı Kanun’un 305 ve 306. maddeleri çerçevesinde söz konusu ayıbın ${deadline} gün içinde giderilmesini talep ediyorum.\n\n` +
        `Belirtilen süre içinde müdahale edilmemesi hâlinde, arızayı kiraya veren hesabına giderme ve kira bedelinden mahsup/indirim gibi yasal haklarımı kullanabileceğimi bilgilerinize sunarım.\n\n` +
        `Saygılarımla,\n${tenant}\nİmza: __________________`
      );
    }

    case 'tespit_on_ihtar': {
      const sender = safeVal(values, 'senderName', '[Gönderen Ad Soyad]');
      const recipient = safeVal(values, 'recipientName', '[Muhatap Ad Soyad]');
      const address = safeVal(values, 'propertyAddress', '[Kiralanan Adres]');
      const contractDate = safeVal(values, 'contractDate', '[Sözleşme Başlangıç Tarihi]');
      const currentRent = safeMoney(values, 'currentRent', '[Mevcut Kira]');
      const proposedRent = safeMoney(values, 'proposedRent', '[Önerilen Yeni Kira]');

      return (
        headerWarning +
        `Tarih: ${today}\n` +
        `Sayın: ${recipient}\n` +
        `Konu: Kira Bedelinin Uyarlanması / Tespiti Hakkında Görüşme Daveti\n\n` +
        `${address} adresindeki taşınmaza ilişkin ${contractDate} başlangıç tarihli kira sözleşmemizde beş yıllık süre dolmuştur / dolmak üzeredir. Mevcut aylık kira bedeli ${currentRent} olarak uygulanmaktadır.\n\n` +
        `6098 sayılı Türk Borçlar Kanunu’nun 344. maddesinin 3. fıkrası uyarınca beş yıldan uzun süreli kira ilişkilerinde kira bedelinin; TÜFE değişim oranı, kiralananın durumu ve emsal kira bedelleri gözetilerek hakkaniyete uygun biçimde belirlenmesi mümkündür.\n\n` +
        `Dava ve yargılama giderlerine gerek kalmadan uzlaşma sağlanabilmesi amacıyla yeni dönem kira bedelinin ${proposedRent} olarak belirlenmesini öneriyor, değerlendirmenizi yazılı olarak paylaşmanızı rica ediyorum.\n\n` +
        `Saygılarımla,\n${sender}\nİmza: __________________`
      );
    }
  }
}
