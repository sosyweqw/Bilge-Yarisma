import { LegalCitation } from '@/types';

const MEVZUAT_TBK_URL = 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5';

export const TBK_REFERENCES: Record<string, LegalCitation> = {
  m301: {
    article: 'Madde 301',
    law: '6098 sayılı TBK',
    title: 'Teslim borcu',
    excerpt:
      'Kiraya veren, kiralananı kararlaştırılan tarihte, sözleşmede amaçlanan kullanıma elverişli bir durumda teslim etmek ve sözleşme süresince bu durumda bulundurmakla yükümlüdür.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m303: {
    article: 'Madde 303',
    law: '6098 sayılı TBK',
    title: 'Yan giderlere katlanma borcu',
    excerpt:
      'Kiraya veren, kiralananın kullanımıyla ilgili olmak üzere, kendisi veya üçüncü kişi tarafından yapılan yan giderlere katlanmakla yükümlüdür.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m305: {
    article: 'Madde 305-306',
    law: '6098 sayılı TBK',
    title: 'Ayıbın giderilmesi ve indirim',
    excerpt:
      'Önemli bir ayıbın varlığı hâlinde kiracı, kiraya verene uygun süre vererek ayıbın giderilmesini isteyebilir; giderilmezse giderleri kiradan düşebilir veya kira bedelinde indirim talep edebilir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m317: {
    article: 'Madde 317',
    law: '6098 sayılı TBK',
    title: 'Temizlik ve bakım giderleri',
    excerpt:
      'Kiracı, kiralananın olağan kullanımı için gerekli temizlik ve bakım giderlerini ödemekle yükümlüdür. Yapısal veya esaslı arızalar ise kiraya verene aittir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m342: {
    article: 'Madde 342',
    law: '6098 sayılı TBK',
    title: 'Kiracının güvence (depozito) vermesi',
    excerpt:
      'Konut ve çatılı işyeri kiralarında güvence üç aylık kira bedelini aşamaz. Para veya kıymetli evrak olarak verilmesi kararlaştırılmışsa, kiracının onayı olmaksızın çekilmemek üzere vadeli bir tasarruf hesabına yatırılır.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m344: {
    article: 'Madde 344',
    law: '6098 sayılı TBK',
    title: 'Kira bedelinin belirlenmesi',
    excerpt:
      'Yenilenen kira dönemlerinde uygulanacak kira bedeli, bir önceki kira yılında TÜFE’deki oniki aylık ortalamalara göre değişim oranını geçmemek koşuluyla geçerlidir. Beş yıldan uzun süreli sözleşmelerde hâkim tarafından hakkaniyete uygun bedel belirlenebilir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m346: {
    article: 'Madde 346',
    law: '6098 sayılı TBK',
    title: 'Kiracı aleyhine düzenleme yasağı',
    excerpt:
      'Kiracıya, kira bedeli ve yan giderler dışında başka bir ödeme yükümlülüğü getirilemez. Özellikle kira bedelinin zamanında ödenmemesi hâlinde ceza koşulu ödeneceğine ilişkin anlaşmalar geçersizdir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m347: {
    article: 'Madde 347',
    law: '6098 sayılı TBK',
    title: 'Sözleşmenin bildirimi ve uzama',
    excerpt:
      'Kiracı belirli süreli sözleşmenin bitiminden en az onbeş gün önce bildirimde bulunmadıkça sözleşme aynı koşullarla bir yıl uzatılmış sayılır. Kiraya veren süre bitimine dayanarak sözleşmeyi sona erdiremez; ancak on uzama yılı sonunda bildirimle feshedebilir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m350: {
    article: 'Madde 350',
    law: '6098 sayılı TBK',
    title: 'Gereksinim, yeniden inşa ve imar',
    excerpt:
      'Kiraya veren; kendisi, eşi, altsoyu, üstsoyu veya kanun gereği bakmakla yükümlü olduğu diğer kişiler için konut gereksinimi sebebiyle belirli süreli sözleşmenin sonunda dava yoluyla sözleşmeyi sona erdirebilir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m351: {
    article: 'Madde 351',
    law: '6098 sayılı TBK',
    title: 'Yeni malikin gereksinimi',
    excerpt:
      'Kiralananı sonradan edinen kişi, kendisi veya yakınları için konut gereksinimi varsa edinme tarihinden itibaren bir ay içinde durumu kiracıya yazılı olarak bildirerek altı ay sonra dava yoluyla sözleşmeyi sona erdirebilir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m352: {
    article: 'Madde 352',
    law: '6098 sayılı TBK',
    title: 'Tahliye taahhüdü ve iki haklı ihtar',
    excerpt:
      'Kiracı, kiralananın teslim edilmesinden sonra belirli bir tarihte boşaltmayı yazılı olarak üstlenmişse kiraya veren icra veya dava yoluyla sözleşmeyi sona erdirebilir. Aynı kira yılı içinde iki haklı ihtar da tahliye sebebi olabilir.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
  m355: {
    article: 'Madde 355',
    law: '6098 sayılı TBK',
    title: 'Yeniden kiralama yasağı',
    excerpt:
      'Kiraya veren, gereksinim amacıyla kiralananın boşaltılmasını sağladığında haklı sebep olmaksızın kiralananı üç yıl geçmedikçe eski kiracısından başkasına kiralayamaz.',
    sourceUrl: MEVZUAT_TBK_URL,
  },
};
