import {
  ChatRequestSchema,
  ChatResponseSchema,
  ContractAnalyzeRequestSchema,
  ContractAnalyzeResponseSchema,
  DocumentGenerateRequestSchema,
  DocumentGenerateResponseSchema,
  HealthCheckResponse,
  RentCalculateRequestSchema,
  RentCalculateResponseSchema,
} from '@/services/api/schemas';
import { TBK_REFERENCES } from '@/utils/tbkReferences';
import { calculateRentIncreaseDeterministic } from '@/utils/rentCalculator';
import { generateDraftDocument, DOCUMENT_TEMPLATES } from '@/utils/petitionTemplates';
import { maskSensitiveTurkishData } from '@/utils/piiMasker';
import { createId } from '@/utils/formatters';
import { LEGAL_DOMAINS_BY_ID } from '@/constants/legalDomains';
import { ContractRiskClause, LegalCitation, LegalDomainId } from '@/types';

const DISCLAIMER =
  'Genel bilgilendirme amaçlıdır; avukatlık veya hukuki danışmanlık hizmeti yerine geçmez.';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function mockHealthCheck(): Promise<HealthCheckResponse> {
  await delay(250);
  return {
    status: 'ok',
    service: 'KiraBilge Geliştirme Örnek Modu',
    version: 'mock-2.0',
    model: 'Yerel çevrimdışı örnek katmanı (canlı Groq + RAG bağlantısı değildir)',
    timestamp: new Date().toISOString(),
  };
}

export async function mockChatRequest(payload: ChatRequestSchema): Promise<ChatResponseSchema> {
  await delay(650);
  const q = payload.question.toLocaleLowerCase('tr-TR');
  const requestedDomain = payload.user_context?.legal_domain as LegalDomainId | undefined;
  const domainMeta = requestedDomain ? LEGAL_DOMAINS_BY_ID[requestedDomain] : undefined;

  let answer = '';
  let citations: LegalCitation[] = [];
  let confidence: 'yuksek' | 'orta' | 'dusuk' = 'orta';
  let confidenceReason = 'Örnek Modda temel mevzuat çerçevesi özetlenmiştir.';
  let isOutOfScope = false;
  let followUps: string[] = [];

  const isOffTopic =
    /(yemek tarif|futbol maç|hava durumu|film öner|dizi öner|kod yaz|python dersi|kripto coin|oyun hile)/i.test(q);

  if (isOffTopic) {
    isOutOfScope = true;
    confidence = 'yuksek';
    confidenceReason = 'Soru hukuki bilgilendirme kapsamı dışında algılandı.';
    answer =
      'Ben Türkiye’de **15 temel hukuk alanında** genel hukuki bilgilendirme sunan KiraBilge asistanıyım.\n\nİş, kira, tüketici, ceza, aile, miras, icra, bilişim veya diğer hukuki konulardaki sorularınızda yardımcı olabilirim.';
    followUps = [
      'İşverenim maaşımı ödemezse ne yapabilirim?',
      'İnternetten aldığım ürünü iade edebilir miyim?',
      'Ev sahibim beni tahliye edebilir mi?',
    ];
  } else if (/(maaş|maas|ücret|ucret|işveren|isveren|kıdem|kidem|ihbar|fazla mesai|mobbing|işten)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '4857 sayılı İş Kanunu ve 7036 sayılı İMK genel ilkelerine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'İşvereninizin maaşınızı ödememesi veya geciktirmesi hâlinde yazılı ihtarla ödeme talep edebilir, şartları oluşmuşsa **haklı nedenle fesih** ve **zorunlu arabuluculuk** yoluna başvurabilirsiniz.',
      '',
      '### Hukuki dayanak',
      '> **4857 sayılı İş Kanunu (ücret ödeme ve işçi haklı fesih hükümleri)** · **7036 sayılı İş Mahkemeleri Kanunu (dava şartı arabuluculuk)**',
      '',
      '### İzlenebilecek yollar',
      '- Bordro, banka hesap hareketleri ve çalışma kayıtlarını saklayın.',
      '- İşverene yazılı bildirimde bulunarak eksik ücretin ödenmesini isteyin.',
      '- Sonuç alınamazsa iş mahkemesinde dava açmadan önce **arabuluculuğa** başvurun.',
      '- Güncel süre ve hesaplamalar için ALO 170 veya bir iş hukuku avukatından destek alın.',
    ].join('\n');
    citations = [
      {
        law: '4857 sayılı İş Kanunu',
        article: 'Ücret ve Fesih',
        title: 'İşçinin ücret alacağı ve haklı fesih çerçevesi',
        excerpt: 'İşveren tarafından ücretin kanun veya sözleşme şartlarına göre ödenmemesi işçiye önemli yasal başvuru hakları tanır.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4857&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'Kıdem tazminatı alma şartları nelerdir?',
      'Arabuluculuk başvurusu nasıl yapılır?',
    ];
  } else if (/(tüketici|tuketici|ayıplı|ayipl|garanti|iade|cayma|mesafeli|internetten ald)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '6502 sayılı Tüketicinin Korunması Hakkında Kanun temel hükümlerine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'İnternetten yapılan mesafeli alışverişlerde kural olarak **14 gün içinde gerekçe göstermeden cayma hakkınız** vardır. Ürün ayıplıysa dört farklı seçimlik hakkınızı kullanabilirsiniz.',
      '',
      '### Hukuki dayanak',
      '> **6502 sayılı TKHK m. 11 (ayıplı mal)** · **m. 48 (mesafeli sözleşmeler)**',
      '',
      '### İzlenebilecek yollar',
      '- Sözleşmeden dönerek bedel iadesi, ayıp oranında indirim, ücretsiz onarım veya ayıpsız misliyle değişim talep edin.',
      '- Satıcıya yazılı (e-posta/kayıtlı mesaj) bildirim gönderip belgeleri saklayın.',
      '- Uyuşmazlık sürerse **e-Devlet TÜBİS** üzerinden Tüketici Hakem Heyetine ücretsiz başvurun.',
      '',
      '### Dikkat edilmesi gerekenler',
      'Hijyen ürünleri, kişiye özel üretim gibi yasal istisnalarda cayma hakkı sınırlı olabilir; güncel yönetmelik ve parasal sınırları kontrol edin.',
    ].join('\n');
    citations = [
      {
        law: '6502 sayılı TKHK',
        article: 'm. 11 & m. 48',
        title: 'Ayıplı mal seçimlik hakları ve mesafeli satış',
        excerpt: 'Tüketici ayıplı malda dört seçimlik haktan birini kullanabilir; mesafeli sözleşmelerde cayma hakkı tanınır.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6502&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'Tüketici hakem heyeti başvurusu ücretli mi?',
      'Ayıplı üründe satıcı iadeyi reddederse ne yapmalıyım?',
    ];
  } else if (/(tahliye|ç[ıi]kar|ihtiyaç|sat[ıi]ld[ıi]|taahhüt)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '6098 sayılı TBK kira tahliye hükümlerine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Ev sahibi yalnızca sözleşme süresinin dolması nedeniyle sizi konuttan çıkaramaz. Tahliye ancak kanunda sayılan sınırlı sebeplerle ve yasal süreçle mümkündür.',
      '',
      '### Hukuki dayanak',
      '> **6098 sayılı TBK m. 347, m. 350, m. 351, m. 352 ve m. 355**',
      '',
      '### Ayrıntılı açıklama',
      '- **İhtiyaç nedeniyle tahliye (m. 350):** Kendisi, eşi, altsoyu/üstsoyu için samimi ve zorunlu konut ihtiyacı.',
      '- **Yeni malikin ihtiyacı (m. 351):** Satın alma sonrası **1 ay** içinde bildirim ve **6 ay** sonra dava imkânı.',
      '- **Tahliye taahhüdü (m. 352):** Teslimden sonra özgür iradeyle verilmiş yazılı taahhüt gerekir.',
      '- **Yeniden kiralama yasağı (m. 355):** İhtiyaç nedeniyle tahliye sonrası ev haklı sebep olmadan **3 yıl** başkasına kiralanamaz.',
      '',
      '### Dikkat edilmesi gerekenler',
      'Resmî ihtar veya dava dilekçesi aldıysanız süre kaçırmamak için bir avukata başvurunuz.',
    ].join('\n');
    citations = [TBK_REFERENCES.m347, TBK_REFERENCES.m350, TBK_REFERENCES.m351, TBK_REFERENCES.m352, TBK_REFERENCES.m355];
    followUps = [
      'Ev sahibim kirayı istediği kadar artırabilir mi?',
      'Depozitomu nasıl geri alabilirim?',
    ];
  } else if (/(kira.*art[ıi]ş|art[ıi]r|zam|tüfe|tufe)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '6098 sayılı TBK m. 344 temel kuralına dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Konut kiralarında yenileme dönemi artışı, bir önceki kira yılının **TÜFE 12 aylık ortalamasını** geçemez.',
      '',
      '### Hukuki dayanak',
      '> **6098 sayılı TBK m. 344**',
      '',
      '### Ayrıntılı açıklama',
      '- Sözleşmede bu sınırı aşan oran yazılı olsa dahi aşan kısım geçersizdir.',
      '- Geçici **%25 sınırı** sona ermiştir; güncel yenilemelerde TÜFE 12 aylık ortalaması esas alınır.',
      '- **5 yıl** dolduğunda taraflar anlaşamazsa kira bedelinin belirlenmesi davası açılabilir.',
      '',
      'Kesin tutar hesabı için **Keşfet > Kira Artışı Hesaplayıcı** aracını kullanabilirsiniz.',
    ].join('\n');
    citations = [TBK_REFERENCES.m344];
    followUps = [
      'Kira artışı itiraz mektubu nasıl hazırlanır?',
      'Depozitomu nasıl geri alabilirim?',
    ];
  } else if (/(depozito|güvence|teminat)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '6098 sayılı TBK m. 342 hükmüne dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Konut kiralarında depozito **en fazla 3 aylık kira bedeli** olabilir. Olağan kullanım dışı hasar veya borç yoksa tahliye sonrası iadesi gerekir.',
      '',
      '### Hukuki dayanak',
      '> **6098 sayılı TBK m. 342**',
      '',
      '### İzlenebilecek yollar',
      '- Teslim sırasında konutun fotoğraf ve video kayıtlarını saklayın.',
      '- İade yapılmazsa yazılı bildirim veya noter ihtarıyla talep oluşturun.',
    ].join('\n');
    citations = [TBK_REFERENCES.m342];
    followUps = [
      'Depozito iade talebi taslağı oluştur',
      'Ev sahibi boya badana için kesinti yapabilir mi?',
    ];
  } else if (/(borç verdim|borc verdim|paramı geri|alacağ|senetsiz)/.test(q)) {
    confidence = 'orta';
    confidenceReason = '6098 sayılı TBK ödünç ve ispat genel esaslarına dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Geri ödenmeyen borç için öncelikle banka dekontu ve yazışma delillerini toplayıp **yazılı ihtar** veya **ilamsız icra takibi** yoluna gidilebilir.',
      '',
      '### Hukuki dayanak',
      '> **6098 sayılı TBK (tüketim ödüncü ve temerrüt)** · **2004 sayılı İİK (ilamsız takip)**',
      '',
      '### Dikkat edilmesi gerekenler',
      'Banka transferinde açıklama yoksa karşı taraf parayı farklı bir amaçla aldığını ileri sürebilir. Yüksek tutarlarda yazılı delil ve hukuki destek büyük önem taşır.',
    ].join('\n');
    citations = [
      {
        law: '6098 sayılı TBK',
        article: 'Genel Hükümler',
        title: 'Borç ilişkileri, ödünç ve temerrüt esasları',
        excerpt: 'Ödenmeyen muaccel alacaklar için ihtar, icra takibi ve dava yolları öngörülmüştür.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'Banka dekontu tek başına delil olur mu?',
      'İlamsız icra takibi nasıl başlatılır?',
    ];
  } else if (/(miras|veraset|vasiyet|saklı pay|reddi miras)/.test(q)) {
    confidence = 'orta';
    confidenceReason = '4721 sayılı TMK miras hukuku genel ilkelerine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Miras paylaşımı için ilk adım **mirasçılık belgesi (veraset ilamı)** almaktır. Yasal paylaşım, mirasçıların zümre ve eş durumuna göre belirlenir.',
      '',
      '### Hukuki dayanak',
      '> **4721 sayılı TMK (Üçüncü Kitap — Miras Hukuku)**',
      '',
      '### İzlenebilecek yollar',
      '- Noterden veya Sulh Hukuk Mahkemesinden veraset ilamı alın.',
      '- Mirasçılar anlaşırsa tapu/banka paylaşımı yapılabilir; anlaşmazlıkta ortaklığın giderilmesi davası gündeme gelir.',
      '- Borçlu bir miras söz konusuysa **3 ay** içinde reddi miras seçeneğini değerlendirin.',
    ].join('\n');
    citations = [
      {
        law: '4721 sayılı TMK',
        article: 'Miras Hukuku',
        title: 'Yasal mirasçılık ve paylaşım esasları',
        excerpt: 'Miras, mirasbırakanın ölümüyle bir bütün olarak mirasçılara geçer; paylaşım kanun oranlarıyla yapılır.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4721&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'Reddi miras süresi kaç aydır?',
      'Vasiyetname saklı payı ortadan kaldırabilir mi?',
    ];
  } else if (/(trafik ceza|idari para ceza|ceza itiraz)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '5326 sayılı Kabahatler Kanunu temel başvuru süresine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Trafik cezasına kural olarak **tebliğ tarihinden itibaren 15 gün** içinde **Sulh Ceza Hâkimliğine** itiraz edilebilir.',
      '',
      '### Hukuki dayanak',
      '> **5326 sayılı Kabahatler Kanunu (idari para cezasına başvuru)**',
      '',
      '### İzlenebilecek yollar',
      '- Ceza tutanağı, tebligat tarihi belgesi, ruhsat ve kimlik fotokopisini hazırlayın.',
      '- İtiraz gerekçenizi somut delillerle (fotoğraf, konum, belge) destekleyerek dilekçeye ekleyin.',
      '- Süresinde ödeme hâlinde uygulanan indirim oranlarını tebligat metninden kontrol edin.',
    ].join('\n');
    citations = [
      {
        law: '5326 sayılı Kabahatler K.',
        article: 'Başvuru Yolu',
        title: 'İdari para cezalarına itiraz süresi',
        excerpt: 'İdari yaptırım kararına karşı kural olarak tebliğden itibaren 15 gün içinde Sulh Ceza Hâkimliğine başvurulabilir.',
      },
    ];
    followUps = [
      'Trafik cezası itiraz dilekçesinde neler yazmalı?',
      'Ödeme yaptıktan sonra itiraz edebilir miyim?',
    ];
  } else if (/(icra|ödeme emri|odeme emri|haciz)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '2004 sayılı İİK temel itiraz kurallarına dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Adınıza icra takibi başlatıldıysa zarf üzerindeki **tebliğ tarihini hemen kontrol edin**. Genel ilamsız takipte itiraz süresi kural olarak **7 gündür**.',
      '',
      '### Hukuki dayanak',
      '> **2004 sayılı İcra ve İflas Kanunu (ilamsız takip ve ödeme emrine itiraz)**',
      '',
      '### İzlenebilecek yollar',
      '- **UYAP Vatandaş Portal** üzerinden takip türünü, alacaklıyı ve tutarı doğrulayın.',
      '- Borç size ait değilse veya itirazınız varsa süresi içinde ilgili icra dairesine yazılı itiraz verin.',
      '- Kambiyo senedine (çek/senet) dayalı takiplerde süreler farklı ve daha kısa olabileceğinden acilen bir avukata danışın.',
    ].join('\n');
    citations = [
      {
        law: '2004 sayılı İİK',
        article: 'Ödeme Emrine İtiraz',
        title: 'Takip türleri ve yasal itiraz süreleri',
        excerpt: 'Ödeme emrine süresi içinde itiraz edilmemesi takibin kesinleşmesine yol açabilir.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=2004&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'İtiraz edersem icra takibi durur mu?',
      'Maaş haczi oranı nedir?',
    ];
  } else if (/(kişisel veri|kisisel veri|kvkk|izinsiz paylaş|fotoğrafım paylaş|içerik kald)/.test(q)) {
    confidence = 'yuksek';
    confidenceReason = '6698 sayılı KVKK ve 5651 sayılı Kanun temel başvuru çerçevesine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Kişisel verileriniz internette izinsiz paylaşıldıysa **ekran görüntüsü/URL delillerini alıp** ilgili platforma veya veri sorumlusuna silme başvurusu yapabilir, sonuç alamazsanız **KVKK Kurulu** veya **savcılık** yoluna başvurabilirsiniz.',
      '',
      '### Hukuki dayanak',
      '> **6698 sayılı KVKK (ilgili kişinin hakları)** · **5651 sayılı Kanun** · **5237 sayılı TCK (verileri hukuka aykırı ele geçirme/yayma)**',
      '',
      '### İzlenebilecek yollar',
      '- Tarih, kullanıcı adı ve bağlantı görünür şekilde delil saklayın.',
      '- Veri sorumlusuna yazılı başvuru ile verinin silinmesini talep edin.',
      '- Suç teşkil eden bir paylaşım varsa Cumhuriyet Başsavcılığına suç duyurusunda bulunun.',
    ].join('\n');
    citations = [
      {
        law: '6698 sayılı KVKK',
        article: 'İlgili Kişi Hakları',
        title: 'Kişisel verilerin silinmesi, yok edilmesi ve şikâyet yolu',
        excerpt: 'İlgili kişi hukuka aykırı işlenen verilerin silinmesini veri sorumlusundan isteyebilir.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6698&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'Sosyal medyada hakaret durumunda nereye başvurulur?',
      'İçerik kaldırma talebi nasıl yapılır?',
    ];
  } else if (/(boşan|bosan|nafaka|velayet|mal paylaş)/.test(q)) {
    confidence = 'orta';
    confidenceReason = '4721 sayılı TMK aile hukuku genel ilkelerine dayanmaktadır.';
    answer = [
      '### Kısa cevap',
      'Boşanma sürecinde **geçici tedbir, nafaka, velayet** ve evlilik birliği içinde edinilen malların paylaşımıyla ilgili taleplerinizi mahkemeye sunabilirsiniz.',
      '',
      '### Hukuki dayanak',
      '> **4721 sayılı TMK (İkinci Kitap — Aile Hukuku)**',
      '',
      '### Ayrıntılı açıklama',
      '- **Anlaşmalı boşanma:** Evlilik en az **1 yıl** sürmüşse tarafların hazırladığı protokolle açılabilir.',
      '- **Çekişmeli boşanma:** Delil, tanık ve süre yönetimi belirleyici olduğundan avukat desteği önemlidir.',
      '- Acil güvenlik riski varsa **6284 sayılı Kanun** kapsamında koruyucu ve önleyici tedbir talep edilebilir.',
    ].join('\n');
    citations = [
      {
        law: '4721 sayılı TMK',
        article: 'Aile Hukuku',
        title: 'Boşanma, nafaka ve velayet genel çerçevesi',
        excerpt: 'Boşanma sürecinde eşlerin ve çocukların korunmasına yönelik geçici tedbirler hâkimce kararlaştırılabilir.',
        sourceUrl: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=4721&MevzuatTur=1&MevzuatTertip=5',
      },
    ];
    followUps = [
      'Anlaşmalı boşanma protokolünde neler yer almalı?',
      'Velayet kararında hâkim neye dikkat eder?',
    ];
  } else {
    confidence = 'dusuk';
    confidenceReason =
      'Örnek Modda bu soru için doğrulanmış ayrıntılı şablon bulunamadı. Kesin madde doğrulaması için canlı Groq Llama 3.3 70B + RAG bağlantısı gerekir.';
    const areaLine = domainMeta
      ? `Seçili hukuk alanı: **${domainMeta.name}**. `
      : '';
    const lawLine = domainMeta?.laws?.[0]
      ? `İlgili temel mevzuat başlığı: **${domainMeta.laws[0].code} (${domainMeta.laws[0].title})**.`
      : 'Sorunuza en uygun mevzuatı doğrulamak için hukuk alanı seçebilir veya **Örnek Mod**’u kapatıp canlı **Groq + RAG** sunucusunu kullanabilirsiniz.';

    answer = [
      '### Kısa cevap',
      `${areaLine}Şu anda uygulama **Örnek Mod** üzerinde çalıştığından bu özel soru için doğrulanmış kanun maddesi üretilmemektedir.`,
      '',
      '### Hukuki dayanak',
      `> ${lawLine}`,
      '',
      '### İzlenebilecek yollar',
      '- Güncel mevzuat metinlerini doğrudan **mevzuat.gov.tr** ve **Resmî Gazete** üzerinden kontrol edin.',
      '- **Ayarlar** ekranından **Örnek Mod**’u kapatarak canlı **Groq Llama 3.3 70B + RAG** analizini açabilirsiniz.',
      '- Somut ve süreye bağlı uyuşmazlıklarda bir avukata veya baro adli yardım bürosuna başvurun.',
    ].join('\n');

    citations = domainMeta?.laws?.[0]
      ? [
          {
            law: domainMeta.laws[0].code,
            article: 'Genel Başvuru',
            title: domainMeta.laws[0].title,
            excerpt: domainMeta.laws[0].note,
            sourceUrl: domainMeta.laws[0].url,
          },
        ]
      : [];

    followUps = domainMeta?.sampleQuestions?.slice(0, 2) ?? [
      'İşverenim maaşımı ödemezse ne yapabilirim?',
      'İcra takibi başlatılırsa ne yapmalıyım?',
    ];
  }

  return {
    conversation_id: payload.conversation_id ?? createId('conv'),
    message_id: createId('msg'),
    answer,
    confidence,
    confidence_reason: confidenceReason,
    is_out_of_scope: isOutOfScope,
    citations,
    follow_up_questions: followUps,
    disclaimer: DISCLAIMER,
    created_at: new Date().toISOString(),
  };
}

export async function mockAnalyzeContract(
  payload: ContractAnalyzeRequestSchema
): Promise<ContractAnalyzeResponseSchema> {
  await delay(700);
  const rawText = payload.text ?? '';
  const { summary: piiSummary } = maskSensitiveTurkishData(rawText);
  const lower = rawText.toLocaleLowerCase('tr-TR');

  const risks: ContractRiskClause[] = [];

  if (payload.source_type !== 'text' && !rawText.trim()) {
    return {
      id: createId('contract'),
      createdAt: new Date().toISOString(),
      fileName: payload.file_name ?? 'Yüklenen Belge',
      sourceType: payload.source_type,
      summary:
        'Örnek modda PDF ve görsel belgeler üzerinde gerçek OCR / LLM analizi yapılmaz. Canlı analiz için backend bağlantısını yapılandırınız veya metin sekmesini kullanınız.',
      extractedClauseCount: 0,
      risks: [],
      warnings: [
        'OCR ve belge ayrıştırma işlemleri sunucu tarafındaki FastAPI + Tesseract/pdfplumber katmanı tarafından gerçekleştirilir.',
        'Kişisel verilerinizi korumak için gerçek belge yüklemeden önce kimlik ve banka bilgilerinizi kontrol edin.',
      ],
      piiSummary,
    };
  }

  if (/(%80|%70|%60|istediği oranda|ev sahibinin belirleyeceği|itiraz edemez)/.test(lower)) {
    risks.push({
      id: createId('risk'),
      clauseNumber: 'Kira Artış Maddesi',
      clauseText: 'Sözleşmede yasal TÜFE 12 aylık ortalama sınırını aşan veya tek taraflı belirlenen artış ifadesi tespit edildi.',
      riskLevel: 'yuksek',
      issueTitle: 'Yasal artış sınırına aykırı düzenleme',
      explanation:
        'TBK m. 344 uyarınca konut kiralarında yenileme dönemi artışı TÜFE 12 aylık ortalamasını geçemez.',
      legalBasis: '6098 sayılı TBK m. 344',
      recommendation: 'Maddeyi "6098 sayılı TBK m. 344 yasal sınırlarını aşmamak kaydıyla" şeklinde revize edin.',
    });
  }

  if (/(5 aylık|4 aylık|elden nakit|uygun gördüğü tutarı kesebilir|depozito)/.test(lower)) {
    risks.push({
      id: createId('risk'),
      clauseNumber: 'Depozito Maddesi',
      clauseText: '3 aylık kirayı aşan veya vadeli hesap yerine elden nakit teslim öngören güvence şartı bulundu.',
      riskLevel: 'yuksek',
      issueTitle: 'Depozito sınırı ve saklama şekli riski',
      explanation:
        'TBK m. 342’ye göre güvence bedeli 3 aylık kira bedelini aşamaz ve vadeli bir tasarruf hesabına yatırılmalıdır.',
      legalBasis: '6098 sayılı TBK m. 342',
      recommendation: 'Tutarın en fazla 3 aylık kira olmasını ve bankada vadeli hesaba yatırılmasını şart koşun.',
    });
  }

  if (/(cezai şart|muaccel|tüm kalan yıllık kira)/.test(lower)) {
    risks.push({
      id: createId('risk'),
      clauseNumber: 'Cezai Şart / Muacceliyet',
      clauseText: 'Gecikme hâlinde cezai şart veya tüm yıl kiralarının muaccel olacağına ilişkin hüküm tespit edildi.',
      riskLevel: 'yuksek',
      issueTitle: 'Kiracı aleyhine yasak düzenleme',
      explanation:
        'TBK m. 346 uyarınca kira bedelinin zamanında ödenmemesi hâlinde ceza koşulu veya muacceliyet anlaşmaları geçersizdir.',
      legalBasis: '6098 sayılı TBK m. 346',
      recommendation: 'Bu maddeyi sözleşmeden tamamen çıkarın.',
    });
  }

  if (/(kombi değişimi|çatı|dış cephe|ana su tesisatı|tüm tamirat)/.test(lower)) {
    risks.push({
      id: createId('risk'),
      clauseNumber: 'Bakım ve Onarım Maddesi',
      clauseText: 'Esaslı ve yapısal onarımları kiracıya yükleyen genel sorumluluk ifadesi bulundu.',
      riskLevel: 'orta',
      issueTitle: 'Esaslı onarım yükünün kiracıya devri',
      explanation:
        'Kiracı olağan kullanım giderlerinden sorumludur (TBK m. 317). Yapısal arızalar kural olarak kiraya verene aittir (TBK m. 301).',
      legalBasis: '6098 sayılı TBK m. 301, 317',
      recommendation: '"Olağan kullanım dışı esaslı ve yapısal onarımlar kiraya verene aittir" ibaresini ekleyin.',
    });
  }

  if (/(boş bırakılarak|aynı gün|istediği tarihte.*tahliye|tahliye taahhü)/.test(lower)) {
    risks.push({
      id: createId('risk'),
      clauseNumber: 'Tahliye Taahhüdü',
      clauseText: 'Sözleşmeyle aynı gün veya boş tarihli tahliye taahhüdü ifadesi tespit edildi.',
      riskLevel: 'yuksek',
      issueTitle: 'Geçersiz tahliye taahhüdü riski',
      explanation:
        'TBK m. 352 kapsamında tahliye taahhüdü kiralananın teslim edilmesinden sonra ve belirli bir tarih içerecek şekilde düzenlenmelidir.',
      legalBasis: '6098 sayılı TBK m. 352',
      recommendation: 'Sözleşme imza tarihinde boş veya tarihsiz tahliye taahhüdü imzalamayın.',
    });
  }

  const clauseEstimate = Math.max(
    risks.length,
    rawText.split(/\n+/).filter((line) => /^(madde\s+\d+|\d+\.)/i.test(line.trim())).length
  );

  return {
    id: createId('contract'),
    createdAt: new Date().toISOString(),
    fileName: payload.file_name ?? 'Yapıştırılan Sözleşme Metni',
    sourceType: payload.source_type,
    summary:
      risks.length > 0
        ? `Örnek mod anahtar kelime kontrolü ile ${risks.length} potansiyel riskli madde tespit edildi. Canlı hukuki değerlendirme için FastAPI backend bağlantısı kullanılmalıdır.`
        : 'Örnek modda belirgin anahtar kelime riski saptanmadı. Kesin hukuki değerlendirme için backend bağlantısını kullanın.',
    extractedClauseCount: clauseEstimate,
    risks,
    warnings: [
      'Bu analiz Örnek Mod kapsamında çalışan ön kontrol simülasyonudur.',
      'Kişisel veriler gönderim öncesi cihazda maskelenir.',
      'İmza atmadan önce önemli sözleşmeleri bir avukata inceletiniz.',
    ],
    piiSummary,
  };
}

export async function mockCalculateRent(
  payload: RentCalculateRequestSchema
): Promise<RentCalculateResponseSchema> {
  await delay(180);
  const { isMockData: _ignored, ...rest } = calculateRentIncreaseDeterministic(payload, {
    isMockData: true,
  });
  return rest;
}

export async function mockGenerateDocument(
  payload: DocumentGenerateRequestSchema
): Promise<DocumentGenerateResponseSchema> {
  await delay(250);
  const tpl = DOCUMENT_TEMPLATES.find((t) => t.id === payload.template_id);
  const content = generateDraftDocument(payload.template_id, payload.fields);
  return {
    id: createId('doc'),
    template_id: payload.template_id,
    title: tpl?.title ?? 'Hukuki Taslak Belgesi',
    content,
    is_draft: true,
    disclaimer: DISCLAIMER,
    created_at: new Date().toISOString(),
  };
}
