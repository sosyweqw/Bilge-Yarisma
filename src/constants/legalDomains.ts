import React from 'react';
import { Feather } from '@expo/vector-icons';
import { LegalDomainId } from '@/types';

type FeatherName = React.ComponentProps<typeof Feather>['name'];

export interface LegalDomainLaw {
  code: string;
  title: string;
  note: string;
  url?: string;
}

export interface LegalDomainFAQ {
  q: string;
  a: string;
}

export interface LegalDomain {
  id: LegalDomainId;
  name: string;
  shortName: string;
  icon: FeatherName;
  description: string;
  subtopics: string[];
  laws: LegalDomainLaw[];
  sampleQuestions: string[];
  faqs: LegalDomainFAQ[];
}

/**
 * Merkezi 15 hukuk alanı yapılandırması.
 * Not: Bu liste yalnızca kullanıcı bağlamını ve bilgi navigasyonunu düzenler;
 * her hukuk alanında kesin mevzuat doğrulaması için canlı BİLGE-9B + RAG altyapısı gereklidir.
 */
export const LEGAL_DOMAINS: LegalDomain[] = [
  {
    id: 'anayasa',
    name: 'Anayasa Hukuku',
    shortName: 'Anayasa',
    icon: 'shield',
    description: 'Temel hak ve özgürlükler, normlar hiyerarşisi ve Anayasa Mahkemesine bireysel başvuru.',
    subtopics: ['Temel haklar', 'Bireysel başvuru', 'İfade özgürlüğü', 'Mülkiyet hakkı', 'Adil yargılanma', 'Eşitlik ilkesi'],
    laws: [
      { code: '2709 sayılı Anayasa', title: 'Türkiye Cumhuriyeti Anayasası', note: 'Temel haklar ve devlet organları çerçevesi', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2709&MevzuatTur=1&MevzuatTertip=5' },
      { code: '6216 sayılı Kanun', title: 'Anayasa Mahkemesinin Kuruluşu ve Yargılama Usulleri', note: 'Bireysel başvuru şartları ve süreleri' },
    ],
    sampleQuestions: [
      'Anayasa Mahkemesine bireysel başvuru süresi nedir?',
      'Temel hak ihlalinde hangi yollar tüketilmelidir?',
    ],
    faqs: [
      { q: 'Bireysel başvuru ne zaman yapılabilir?', a: 'Olağan kanun yolları tüketildikten sonra kural olarak kararın öğrenilmesinden itibaren 30 gün içinde yapılabilir.' },
      { q: 'Her dava doğrudan AYM’ye gider mi?', a: 'Hayır. Öncelikle ilk derece ve üst yargı yollarının tüketilmesi gerekir.' },
    ],
  },
  {
    id: 'ceza',
    name: 'Ceza Hukuku',
    shortName: 'Ceza',
    icon: 'alert-octagon',
    description: 'Suç ve ceza kavramları, şikâyet, soruşturma, kovuşturma ve savunma hakları.',
    subtopics: ['Suç ve ceza kavramları', 'Şikâyet', 'Soruşturma', 'Kovuşturma', 'Savunma hakları', 'Adli süreçler'],
    laws: [
      { code: '5237 sayılı TCK', title: 'Türk Ceza Kanunu', note: 'Suç tipleri, genel hükümler ve yaptırımlar', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5237&MevzuatTur=1&MevzuatTertip=5' },
      { code: '5271 sayılı CMK', title: 'Ceza Muhakemesi Kanunu', note: 'Soruşturma, ifade, müdafi ve kanun yolları' },
    ],
    sampleQuestions: [
      'Savcılığa suç duyurusu nasıl yapılır?',
      'İfade vermeye çağrıldığımda hangi haklara sahibim?',
    ],
    faqs: [
      { q: 'Şikâyete bağlı suçlarda süre nedir?', a: 'Kural olarak fiilin ve failin öğrenilmesinden itibaren 6 aydır.' },
      { q: 'Susma ve müdafi hakkı var mıdır?', a: 'CMK uyarınca şüphelinin yüklenen suç hakkında açıklamada bulunmama ve avukat yardımı isteme hakkı vardır.' },
    ],
  },
  {
    id: 'medeni',
    name: 'Medeni Hukuk',
    shortName: 'Medeni',
    icon: 'users',
    description: 'Kişiler hukuku, ehliyet, kişilik hakları, dernekler ve genel medeni ilişkiler.',
    subtopics: ['Kişilik hakları', 'Fiil ehliyeti', 'İsim değişikliği', 'Velayet ve vesayet', 'İkametgâh', 'Dernekler'],
    laws: [
      { code: '4721 sayılı TMK', title: 'Türk Medeni Kanunu', note: 'Kişiler, aile, miras ve eşya hukuku temel kanunu', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4721&MevzuatTur=1&MevzuatTertip=5' },
    ],
    sampleQuestions: [
      'Kişilik haklarım ihlal edildiğinde hangi davaları açabilirim?',
      'Ad veya soyadı değişikliği nasıl yapılır?',
    ],
    faqs: [
      { q: 'İsim değişikliği için haklı sebep gerekir mi?', a: 'TMK m. 27 uyarınca adın değiştirilmesi haklı sebeplere dayanarak hâkimden istenebilir.' },
    ],
  },
  {
    id: 'borclar',
    name: 'Borçlar Hukuku',
    shortName: 'Borçlar',
    icon: 'file-text',
    description: 'Sözleşme serbestisi, alacak-borç ilişkileri, temerrüt, tazminat ve haksız fiiller.',
    subtopics: ['Sözleşmenin kurulması', 'Ödünç / borç verme', 'Temerrüt', 'Haksız fiil', 'Maddi ve manevi tazminat', 'Zamanaşımı'],
    laws: [
      { code: '6098 sayılı TBK', title: 'Türk Borçlar Kanunu', note: 'Genel hükümler ve özel borç ilişkileri', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5' },
    ],
    sampleQuestions: [
      'Birine borç verdim, paramı nasıl geri alabilirim?',
      'Yazılı olmayan sözleşme geçerli sayılır mı?',
    ],
    faqs: [
      { q: 'Banka dekontu borç için delil olur mu?', a: 'Açıklamalı dekontlar önemlidir; ancak tek başına "ödünç" mü yoksa "ödeme" mi olduğu uyuşmazlık konusu olabilir.' },
    ],
  },
  {
    id: 'is',
    name: 'İş Hukuku',
    shortName: 'İş',
    icon: 'briefcase',
    description: 'Çalışan ve işveren hakları, ücret, tazminatlar, izinler, işe iade ve iş güvenliği.',
    subtopics: ['İş sözleşmesi', 'Kıdem tazminatı', 'İhbar tazminatı', 'Fazla mesai', 'Yıllık izin', 'İşe iade', 'Mobbing', 'İş kazaları'],
    laws: [
      { code: '4857 sayılı İş Kanunu', title: 'İş Kanunu', note: 'Ücret, çalışma süresi, fesih ve tazminat esasları', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4857&MevzuatTur=1&MevzuatTertip=5' },
      { code: '7036 sayılı İMK', title: 'İş Mahkemeleri Kanunu', note: 'Zorunlu arabuluculuk ve yargılama usulü' },
    ],
    sampleQuestions: [
      'İşverenim maaşımı ödemezse ne yapabilirim?',
      'Kıdem tazminatı alma şartları nelerdir?',
    ],
    faqs: [
      { q: 'İş davası öncesi arabuluculuk zorunlu mu?', a: 'Evet, ücret ve tazminat gibi işçilik alacakları ile işe iade davalarında dava şartı olarak arabuluculuk gerekir.' },
      { q: 'Maaş gecikirse haklı fesih olur mu?', a: 'Ücretin kanun veya sözleşme şartlarına göre ödenmemesi işçiye haklı nedenle derhâl fesih imkânı tanıyabilir.' },
    ],
  },
  {
    id: 'ticaret',
    name: 'Ticaret Hukuku',
    shortName: 'Ticaret',
    icon: 'trending-up',
    description: 'Şirketler, tacir yükümlülükleri, ticari sözleşmeler, fatura ve kıymetli evrak.',
    subtopics: ['Şirket türleri', 'Ortaklık hakları', 'Ticari sözleşmeler', 'Fatura itirazı', 'Çek ve senet', 'Haksız rekabet'],
    laws: [
      { code: '6102 sayılı TTK', title: 'Türk Ticaret Kanunu', note: 'Ticari işletme, şirketler ve kıymetli evrak', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6102&MevzuatTur=1&MevzuatTertip=5' },
    ],
    sampleQuestions: [
      'Ticari faturaya itiraz süresi kaç gündür?',
      'Limited şirket ile anonim şirket arasındaki temel farklar nelerdir?',
    ],
    faqs: [
      { q: 'Faturaya itiraz edilmezse ne olur?', a: 'TTK m. 21/2 uyarınca faturayı alan kişi 8 gün içinde itiraz etmezse içeriğini kabul etmiş sayılır.' },
    ],
  },
  {
    id: 'idare',
    name: 'İdare Hukuku',
    shortName: 'İdare',
    icon: 'compass',
    description: 'İdari işlemler, kamu görevlileri, iptal ve tam yargı davaları, idari para cezaları.',
    subtopics: ['İdari para cezaları', 'Trafik cezası itirazı', 'İptal davası', 'Tam yargı davası', 'Belediye işlemleri', 'Memur disiplin'],
    laws: [
      { code: '2577 sayılı İYUK', title: 'İdari Yargılama Usulü Kanunu', note: 'İdare mahkemesi süre ve dava usulleri', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2577&MevzuatTur=1&MevzuatTertip=5' },
      { code: '5326 sayılı Kabahatler K.', title: 'Kabahatler Kanunu', note: 'İdari para cezalarına başvuru yolları' },
    ],
    sampleQuestions: [
      'Trafik cezasına nasıl itiraz edilir?',
      'İdari işleme karşı dava açma süresi nedir?',
    ],
    faqs: [
      { q: 'Trafik cezasına nereye itiraz edilir?', a: 'Tebliğ tarihinden itibaren 15 gün içinde Sulh Ceza Hâkimliğine başvurulabilir.' },
    ],
  },
  {
    id: 'vergi',
    name: 'Vergi Hukuku',
    shortName: 'Vergi',
    icon: 'percent',
    description: 'Vergi yükümlülükleri, beyannameler, cezalar, uzlaşma ve vergi uyuşmazlıkları.',
    subtopics: ['Gelir vergisi', 'Kira geliri beyanı', 'Vergi ziyaı cezası', 'Ödeme emri', 'Uzlaşma', 'Vergi mahkemesi'],
    laws: [
      { code: '213 sayılı VUK', title: 'Vergi Usul Kanunu', note: 'Tarh, tebliğ, ceza ve zamanaşımı kuralları', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=213&MevzuatTur=1&MevzuatTertip=5' },
      { code: '193 sayılı GVK', title: 'Gelir Vergisi Kanunu', note: 'Gelir unsurları ve beyan esasları' },
    ],
    sampleQuestions: [
      'Kira geliri beyannamesi ne zaman verilir?',
      'Vergi cezasına itiraz veya uzlaşma nasıl yapılır?',
    ],
    faqs: [
      { q: 'Güncel vergi dilimleri ve istisna tutarları kesin mi?', a: 'Her yıl yeniden değerleme oranına göre değiştiği için işlem öncesi Gelir İdaresi Başkanlığı (gib.gov.tr) güncel duyuruları kontrol edilmelidir.' },
    ],
  },
  {
    id: 'tuketici',
    name: 'Tüketici Hukuku',
    shortName: 'Tüketici',
    icon: 'shopping-bag',
    description: 'Ayıplı mal/hizmet, internet alışverişi iadesi, garanti, abonelik ve hakem heyeti.',
    subtopics: ['Ayıplı mal', 'Ürün iadesi', 'Garanti', 'Mesafeli satış', 'Cayma hakkı', 'Tüketici hakem heyeti'],
    laws: [
      { code: '6502 sayılı TKHK', title: 'Tüketicinin Korunması Hakkında Kanun', note: 'Tüketici seçimlik hakları ve yargı yolları', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6502&MevzuatTur=1&MevzuatTertip=5' },
    ],
    sampleQuestions: [
      'İnternetten aldığım ürünü iade edebilir miyim?',
      'Ayıplı üründe seçimlik haklarım nelerdir?',
    ],
    faqs: [
      { q: 'Tüketici Hakem Heyetine nasıl başvurulur?', a: 'e-Devlet üzerinden TÜBİS sistemi ile ücretsiz başvuru yapılabilir; parasal sınırlar her yıl güncellenir.' },
    ],
  },
  {
    id: 'aile',
    name: 'Aile Hukuku',
    shortName: 'Aile',
    icon: 'heart',
    description: 'Evlilik, boşanma, nafaka, velayet, mal paylaşımı ve koruyucu tedbirler.',
    subtopics: ['Anlaşmalı boşanma', 'Çekişmeli boşanma', 'Velayet', 'Nafaka', 'Mal paylaşımı', '6284 tedbirleri'],
    laws: [
      { code: '4721 sayılı TMK', title: 'Türk Medeni Kanunu (İkinci Kitap)', note: 'Aile hukuku temel hükümleri' },
      { code: '6284 sayılı Kanun', title: 'Ailenin Korunması ve Kadına Karşı Şiddetin Önlenmesi', note: 'Koruyucu ve önleyici tedbirler' },
    ],
    sampleQuestions: [
      'Boşanma sürecinde hangi haklara sahibim?',
      'Anlaşmalı boşanmanın şartları nelerdir?',
    ],
    faqs: [
      { q: 'Anlaşmalı boşanma için evlilik süresi şart mı?', a: 'TMK m. 166/3 uyarınca evliliğin en az 1 yıl sürmüş olması gerekir.' },
    ],
  },
  {
    id: 'miras',
    name: 'Miras Hukuku',
    shortName: 'Miras',
    icon: 'git-branch',
    description: 'Yasal miras payları, vasiyetname, saklı pay, tenkis ve reddi miras süreçleri.',
    subtopics: ['Miras paylaşımı', 'Saklı pay', 'Vasiyetname', 'Reddi miras', 'Veraset ilamı', 'Ortaklığın giderilmesi'],
    laws: [
      { code: '4721 sayılı TMK', title: 'Türk Medeni Kanunu (Üçüncü Kitap)', note: 'Mirasçılık, tasarruflar ve paylaşım kuralları' },
    ],
    sampleQuestions: [
      'Miras paylaşımı nasıl yapılır?',
      'Reddi miras süresi kaç aydır?',
    ],
    faqs: [
      { q: 'Miras reddi süresi nedir?', a: 'TMK m. 606 uyarınca mirasçının mirası öğrendiği tarihten itibaren kural olarak 3 ay içinde Sulh Hukuk Mahkemesine başvurması gerekir.' },
    ],
  },
  {
    id: 'kira',
    name: 'Gayrimenkul ve Kira Hukuku',
    shortName: 'Kira & Emlak',
    icon: 'home',
    description: 'Konut/işyeri kiraları, TÜFE artış sınırı, depozito, tahliye, tapu ve kat mülkiyeti.',
    subtopics: ['Kira artışı', 'Depozito', 'Tahliye sebepleri', 'Sözleşme analizi', 'Kombi ve tamirat', 'Tapu ve aidat'],
    laws: [
      { code: '6098 sayılı TBK', title: 'Türk Borçlar Kanunu (Kira Sözleşmesi)', note: 'm. 299–378 arası kira hükümleri', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5' },
      { code: '634 sayılı KMK', title: 'Kat Mülkiyeti Kanunu', note: 'Apartman yönetimi, ortak gider ve aidat' },
    ],
    sampleQuestions: [
      'Ev sahibim beni tahliye edebilir mi?',
      'Ev sahibim kirayı istediği kadar artırabilir mi?',
    ],
    faqs: [
      { q: 'Kira artışı üst sınırı nedir?', a: 'TBK m. 344 uyarınca konut kiralarında artış, bir önceki kira yılının TÜFE 12 aylık ortalamasını geçemez.' },
      { q: 'Depozito en fazla kaç kira olabilir?', a: 'TBK m. 342 uyarınca güvence bedeli 3 aylık kira bedelini aşamaz.' },
    ],
  },
  {
    id: 'fikri',
    name: 'Fikri Mülkiyet Hukuku',
    shortName: 'Fikri Mülkiyet',
    icon: 'award',
    description: 'Telif hakları, marka, patent, tasarım koruması ve izinsiz kullanım uyuşmazlıkları.',
    subtopics: ['Telif hakları', 'Marka tescili', 'Patent ve faydalı model', 'Tasarım hakları', 'İzinsiz içerik kullanımı', 'Lisans sözleşmeleri'],
    laws: [
      { code: '6769 sayılı SMK', title: 'Sınai Mülkiyet Kanunu', note: 'Marka, patent ve tasarım koruması' },
      { code: '5846 sayılı FSEK', title: 'Fikir ve Sanat Eserleri Kanunu', note: 'Telif hakları ve eser sahibi yetkileri' },
    ],
    sampleQuestions: [
      'İzinsiz kullanılan içerik veya marka için ne yapabilirim?',
      'Marka tescili ne kadar süre koruma sağlar?',
    ],
    faqs: [
      { q: 'Marka koruması süresiz midir?', a: 'Tescilli marka başvuru tarihinden itibaren 10 yıl korunur ve 10’ar yıllık dönemlerle yenilenebilir.' },
    ],
  },
  {
    id: 'bilisim',
    name: 'Bilişim Hukuku',
    shortName: 'Bilişim',
    icon: 'globe',
    description: 'Kişisel verilerin korunması (KVKK), içerik kaldırma, siber suçlar ve dijital haklar.',
    subtopics: ['Kişisel veri ihlali', 'KVKK hakları', 'İçerik kaldırma', 'E-dolandırıcılık', 'Sosyal medya hakareti', 'Unutulma hakkı'],
    laws: [
      { code: '6698 sayılı KVKK', title: 'Kişisel Verilerin Korunması Kanunu', note: 'İlgili kişinin hakları ve Kurul başvurusu', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5' },
      { code: '5651 sayılı Kanun', title: 'İnternet Ortamında Yapılan Yayınlar', note: 'Erişim engelleme ve içerik kaldırma usulü' },
    ],
    sampleQuestions: [
      'İnternette kişisel verilerim izinsiz paylaşıldı, haklarım neler?',
      'Sosyal medyada hakaret veya dolandırıcılıkta nereye başvurulur?',
    ],
    faqs: [
      { q: 'KVKK kapsamında ilk adım nedir?', a: 'Öncelikle veri sorumlusuna başvurularak verinin silinmesi veya düzeltilmesi talep edilir; yanıt alınamazsa Kişisel Verileri Koruma Kuruluna şikâyette bulunulabilir.' },
    ],
  },
  {
    id: 'icra',
    name: 'İcra ve İflas Hukuku',
    shortName: 'İcra & İflas',
    icon: 'layers',
    description: 'İlamsız ve ilamlı icra takibi, ödeme emrine itiraz, haciz, nafaka ve tahliye takibi.',
    subtopics: ['Ödeme emrine itiraz', 'İlamsız takip', 'Haciz ve sınırları', 'İtirazın iptali', 'Maaş haczi', 'Borca itiraz'],
    laws: [
      { code: '2004 sayılı İİK', title: 'İcra ve İflas Kanunu', note: 'Cebri icra, itiraz süreleri ve haciz usulü', url: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2004&MevzuatTur=1&MevzuatTertip=5' },
    ],
    sampleQuestions: [
      'İcra takibi başlatılırsa ne yapmalıyım?',
      'Ödeme emrine itiraz süresi kaç gündür?',
    ],
    faqs: [
      { q: 'İlamsız icrada itiraz süresi kaç gündür?', a: 'Genel haciz yoluyla ilamsız takipte ödeme emrine itiraz süresi tebliğden itibaren 7 gündür. Süre hak kaybı doğurabileceğinden tebliğ tarihi hemen kontrol edilmelidir.' },
    ],
  },
];

export const LEGAL_DOMAINS_BY_ID: Record<LegalDomainId, LegalDomain> = Object.fromEntries(
  LEGAL_DOMAINS.map((d) => [d.id, d])
) as Record<LegalDomainId, LegalDomain>;

export function getLegalDomainById(id?: LegalDomainId | null): LegalDomain | null {
  if (!id) return null;
  return LEGAL_DOMAINS_BY_ID[id] ?? null;
}

export const GENERAL_SAMPLE_QUESTIONS: string[] = [
  'İşverenim maaşımı ödemezse ne yapabilirim?',
  'İnternetten aldığım ürünü iade edebilir miyim?',
  'Ev sahibim beni tahliye edebilir mi?',
  'Birine borç verdim, paramı nasıl geri alabilirim?',
  'Miras paylaşımı nasıl yapılır?',
  'Trafik cezasına nasıl itiraz edilir?',
  'İcra takibi başlatılırsa ne yapmalıyım?',
  'İnternette kişisel verilerim izinsiz paylaşıldı, haklarım neler?',
  'Boşanma sürecinde hangi haklara sahibim?',
];
