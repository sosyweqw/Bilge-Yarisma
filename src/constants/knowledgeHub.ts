import { LegalDomainId } from '@/types';

export type KnowledgeCategoryId =
  | 'mevzuat'
  | 'rehberler'
  | 'haklarin'
  | 'sss'
  | 'sozluk'
  | 'senaryolar';

export interface KnowledgeItem {
  id: string;
  category: KnowledgeCategoryId;
  domainId: LegalDomainId;
  title: string;
  summary: string;
  source: string;
  sourceUrl?: string;
  prompt: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  domainId: LegalDomainId;
}

export const KNOWLEDGE_CATEGORIES: Array<{
  id: KnowledgeCategoryId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'mevzuat', label: 'Mevzuat Özeti', shortLabel: 'Mevzuat' },
  { id: 'rehberler', label: 'Hukuki Rehberler', shortLabel: 'Rehber' },
  { id: 'haklarin', label: 'Haklarını Öğren', shortLabel: 'Hakların' },
  { id: 'sss', label: 'Sık Sorulan Sorular', shortLabel: 'SSS' },
  { id: 'sozluk', label: 'Terimler Sözlüğü', shortLabel: 'Sözlük' },
  { id: 'senaryolar', label: 'Örnek Senaryolar', shortLabel: 'Senaryo' },
];

export const KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  {
    id: 'k-mev-1',
    category: 'mevzuat',
    domainId: 'kira',
    title: 'Konut kiralarında TÜFE artış esası',
    summary: 'TBK m. 344 kapsamında geçici %25 sınırı sona ermiş olup, yenilenen dönemlerde TÜFE 12 aylık ortalaması tavan olarak uygulanır.',
    source: '6098 sayılı TBK m. 344 · mevzuat.gov.tr',
    sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5',
    prompt: 'Konut kiralarında yasal artış oranı nasıl hesaplanır?',
  },
  {
    id: 'k-mev-2',
    category: 'mevzuat',
    domainId: 'tuketici',
    title: 'Mesafeli satış ve cayma hakkı',
    summary: '6502 sayılı TKHK ve Mesafeli Sözleşmeler Yönetmeliği uyarınca tüketici kural olarak 14 gün içinde gerekçe göstermeden cayabilir. Güncel istisnalar için Resmî Gazete metni kontrol edilmelidir.',
    source: '6502 sayılı TKHK m. 48 · mevzuat.gov.tr',
    sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6502&MevzuatTur=1&MevzuatTertip=5',
    prompt: 'İnternetten aldığım ürünü iade edebilir miyim?',
  },
  {
    id: 'k-mev-3',
    category: 'mevzuat',
    domainId: 'is',
    title: 'İş uyuşmazlıklarında zorunlu arabuluculuk',
    summary: 'İşçilik alacakları ve işe iade taleplerinde dava açmadan önce arabuluculuk başvurusu dava şartıdır.',
    source: '7036 sayılı İş Mahkemeleri Kanunu',
    prompt: 'İşverenim maaşımı ödemezse ne yapabilirim?',
  },
  {
    id: 'k-reh-1',
    category: 'rehberler',
    domainId: 'icra',
    title: 'Ödeme emri geldiğinde ilk 7 gün rehberi',
    summary: 'Tebliğ tarihini zarf üzerinden doğrulayın, borç size ait değilse veya tutar hatalıysa süresinde icra dairesine yazılı itirazda bulunun.',
    source: '2004 sayılı İİK',
    prompt: 'İcra takibi başlatılırsa ne yapmalıyım?',
  },
  {
    id: 'k-reh-2',
    category: 'rehberler',
    domainId: 'bilisim',
    title: 'İzinsiz paylaşılan kişisel verilerde başvuru sırası',
    summary: 'Delil tespiti alın, veri sorumlusuna yazılı başvuru yapın ve sonuç alınamazsa KVKK Kuruluna veya savcılığa ilerleyin.',
    source: '6698 sayılı KVKK · 5651 sayılı Kanun',
    prompt: 'İnternette kişisel verilerim izinsiz paylaşıldı, haklarım neler?',
  },
  {
    id: 'k-hak-1',
    category: 'haklarin',
    domainId: 'ceza',
    title: 'İfade verirken savunma ve müdafi haklarınız',
    summary: 'Susma hakkı, avukat talebi ve yakınlarına haber verilmesini isteme hakkı CMK ile güvence altındadır.',
    source: '5271 sayılı CMK',
    prompt: 'İfade vermeye çağrıldığımda hangi haklara sahibim?',
  },
  {
    id: 'k-hak-2',
    category: 'haklarin',
    domainId: 'aile',
    title: 'Boşanma sürecinde geçici tedbir ve nafaka',
    summary: 'Dava süresince barınma, velayet ve geçici nafaka düzenlemeleri hâkimden talep edilebilir.',
    source: '4721 sayılı TMK',
    prompt: 'Boşanma sürecinde hangi haklara sahibim?',
  },
  {
    id: 'k-sss-1',
    category: 'sss',
    domainId: 'idare',
    title: 'Trafik cezasına itirazda hangi evraklar gerekir?',
    summary: 'Ceza tutanağı, tebligat belgesi, ruhsat fotokopisi ve gerekçeli dilekçe ile Sulh Ceza Hâkimliğine başvurulur.',
    source: '5326 sayılı Kabahatler Kanunu',
    prompt: 'Trafik cezasına nasıl itiraz edilir?',
  },
  {
    id: 'k-sss-2',
    category: 'sss',
    domainId: 'miras',
    title: 'Miras paylaşımında yasal oranlar nasıl belirlenir?',
    summary: 'Eşin payı, birlikte mirasçı olduğu zümreye göre değişir; veraset ilamı (mirasçılık belgesi) sulh hukuk mahkemesinden veya noterden alınır.',
    source: '4721 sayılı TMK',
    prompt: 'Miras paylaşımı nasıl yapılır?',
  },
  {
    id: 'k-sen-1',
    category: 'senaryolar',
    domainId: 'borclar',
    title: 'Senaryo: Senetsiz verilen borcun geri alınması',
    summary: 'Arkadaşa banka transferiyle verilen ancak geri ödenmeyen borçlarda açıklama, mesaj yazışmaları ve ihtarname stratejisi.',
    source: '6098 sayılı TBK',
    prompt: 'Birine borç verdim, paramı nasıl geri alabilirim?',
  },
  {
    id: 'k-sen-2',
    category: 'senaryolar',
    domainId: 'kira',
    title: 'Senaryo: Yeni malikin tahliye talebi',
    summary: 'Evin satılması hâlinde yeni malikin 1 ay içinde bildirim ve 6 ay sonra dava açma şartlarının değerlendirilmesi.',
    source: '6098 sayılı TBK m. 351',
    prompt: 'Ev satılırsa kiracının hakları nelerdir?',
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  { term: 'Arabuluculuk', definition: 'Tarafların mahkemeye gitmeden önce tarafsız bir üçüncü kişi eşliğinde anlaşmaya çalışmasını sağlayan uyuşmazlık çözüm yoludur.', domainId: 'is' },
  { term: 'Cayma Hakkı', definition: 'Tüketicinin belirli sözleşmelerde (özellikle mesafeli satışlarda) yasal süre içinde gerekçe göstermeden sözleşmeden dönebilmesidir.', domainId: 'tuketici' },
  { term: 'Depozito (Güvence Bedeli)', definition: 'Kiracının olası hasar veya ödenmemiş borçlara karşılık verdiği, konut kiralarında 3 aylık kirayı aşamayan teminattır.', domainId: 'kira' },
  { term: 'İhtarname', definition: 'Bir hakkın kullanılması veya borcun yerine getirilmesi için genellikle noter kanalıyla karşı tarafa gönderilen resmi yazılı bildirimdir.', domainId: 'borclar' },
  { term: 'Kıdem Tazminatı', definition: 'Belirli şartlarda en az 1 yıl çalışan işçiye iş sözleşmesi sona erdiğinde hizmet süresi oranında ödenen tazminattır.', domainId: 'is' },
  { term: 'Müdafi', definition: 'Ceza muhakemesinde şüpheli veya sanığın savunmasını üstlenen avukattır.', domainId: 'ceza' },
  { term: 'Saklı Pay', definition: 'Mirasbırakanın vasiyetname ile dahi ortadan kaldıramayacağı, yakın mirasçılara kanunen ayrılan asgari miras oranıdır.', domainId: 'miras' },
  { term: 'Temerrüt', definition: 'Borcun vadesi geldiği hâlde haklı sebep olmaksızın zamanında yerine getirilmemesi durumudur.', domainId: 'borclar' },
  { term: 'Veraset İlamı', definition: 'Bir kişinin vefatından sonra yasal mirasçılarını ve miras paylarını gösteren resmi mirasçılık belgesidir.', domainId: 'miras' },
  { term: 'Zamanaşımı', definition: 'Kanunda öngörülen sürenin geçmesiyle alacağın dava yoluyla istenebilme gücünün zayıflaması veya sona ermesidir.', domainId: 'borclar' },
];

export const OFFICIAL_RESOURCES = [
  { label: 'Mevzuat Bilgi Sistemi', url: 'https://www.mevzuat.gov.tr', meta: 'Resmî kanun metinleri' },
  { label: 'Resmî Gazete', url: 'https://www.resmigazete.gov.tr', meta: 'Güncel değişiklikler' },
  { label: 'Yargıtay Karar Arama', url: 'https://karararama.yargitay.gov.tr', meta: 'Emsal içtihatlar' },
  { label: 'e-Devlet / TÜBİS', url: 'https://www.turkiye.gov.tr', meta: 'Hakem heyeti ve dava sorgu' },
];
