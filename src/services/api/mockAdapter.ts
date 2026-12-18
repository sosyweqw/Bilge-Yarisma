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
import { ContractRiskClause, LegalCitation } from '@/types';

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
    version: 'mock-1.0',
    model: 'Yerel örnek yanıt katmanı (canlı BİLGE bağlantısı değildir)',
    timestamp: new Date().toISOString(),
  };
}

export async function mockChatRequest(payload: ChatRequestSchema): Promise<ChatResponseSchema> {
  await delay(550);
  const q = payload.question.toLocaleLowerCase('tr-TR');

  let answer = '';
  let citations: LegalCitation[] = [];
  let confidence: 'yuksek' | 'orta' | 'dusuk' = 'yuksek';
  let confidenceReason = 'Örnek modda doğrudan 6098 sayılı TBK temel hükmüne dayalı özet sunulmuştur.';
  let isOutOfScope = false;
  let followUps: string[] = [];

  const isOffTopic =
    /(yemek|tarif|futbol|maç|hava durumu|film|dizi|kod yaz|python dersi|kripto|coin|oyun)/i.test(q);

  if (isOffTopic) {
    isOutOfScope = true;
    confidence = 'yuksek';
    confidenceReason = 'Soru konut kira hukuku kapsamı dışında algılandı.';
    answer =
      'Ben yalnızca Türkiye’de **konut kira hukuku** ve buna bağlı kiracı/ev sahibi hakları konusunda yardımcı olabilen KiraBilge asistanıyım.\n\nKira artışı, depozito, tahliye, tamirat giderleri veya sözleşme maddeleri hakkında sorunuz olursa yardımcı olabilirim.';
    citations = [];
    followUps = [
      'Ev sahibim kirayı istediği kadar artırabilir mi?',
      'Depozitomu nasıl geri alabilirim?',
    ];
  } else if (/(art[ıi]ş|art[ıi]r|zam|tüfe|tufe|%)/.test(q)) {
    answer =
      '**[Örnek Mod Yanıtı]**\n\nEv sahibi konut kirasını tek taraflı olarak istediği oranda artıramaz. **6098 sayılı Türk Borçlar Kanunu’nun 344. maddesi** uyarınca yenilenen kira dönemlerinde uygulanacak artış, bir önceki kira yılında **TÜFE’deki oniki aylık ortalamalara göre değişim oranını** geçemez.\n\n- Sözleşmede bu sınırı aşan bir oran yazsa dahi, üst sınırı aşan kısım geçersizdir.\n- 11 Haziran 2022 – 1 Temmuz 2024 arasındaki geçici **%25 sınırı** sona ermiştir; güncel dönemlerde yeniden TÜFE 12 aylık ortalaması esas alınır.\n- Sözleşme **5 yılı** doldurduysa, taraflar anlaşamadığında rayiç kira bedelinin belirlenmesi için dava açılabilir.\n\nKesin rakamsal hesaplama için **Belgeler > Kira Artışı Hesaplayıcı** aracını kullanmanız önerilir.';
    citations = [TBK_REFERENCES.m344];
    followUps = [
      'Kira artışı itiraz mektubu nasıl hazırlanır?',
      '5 yılı dolduran kirada artış nasıl belirlenir?',
    ];
  } else if (/(depozito|güvence|teminat)/.test(q)) {
    answer =
      '**[Örnek Mod Yanıtı]**\n\nKonut kira sözleşmelerinde güvence bedeli (depozito) **6098 sayılı TBK m. 342** ile sınırlandırılmıştır:\n\n- Depozito tutarı **en fazla 3 aylık kira bedeli** olabilir.\n- Para veya kıymetli evrak olarak verilmesi kararlaştırılmışsa, kiracının onayı olmadan çekilmemek üzere **vadeli bir tasarruf hesabına** yatırılmalıdır.\n- Tahliye sonrasında konutta olağan kullanım dışı bir zarar ve ödenmemiş kira/aidat borcu yoksa depozitonun iadesi gerekir.\n\nİade için yazılı talep oluşturmak isterseniz **Dilekçe Taslağı** bölümündeki **Depozito İadesi** şablonunu kullanabilirsiniz.';
    citations = [TBK_REFERENCES.m342];
    followUps = [
      'Depozito iade talebi taslağı oluştur',
      'Ev sahibi boya badana için depozitodan kesinti yapabilir mi?',
    ];
  } else if (/(tahliye|ç[ıi]kar|oğl|k[ıi]z|ihtiyaç|sat[ıi]ld[ıi]|taahhüt)/.test(q)) {
    answer =
      '**[Örnek Mod Yanıtı]**\n\nEv sahibi yalnızca kira süresinin bitmesine dayanarak kiracıyı konuttan çıkaramaz (**TBK m. 347**). Tahliye ancak kanunda sayılan sınırlı sebeplerden biri ve genellikle yargı/icra süreciyle mümkündür:\n\n- **İhtiyaç nedeniyle tahliye (TBK m. 350):** Kendisi, eşi, altsoyu (çocukları), üstsoyu veya bakmakla yükümlü olduğu kişilerin gerçek ve samimi konut ihtiyacı.\n- **Yeni malikin ihtiyacı (TBK m. 351):** Satın alma tarihinden itibaren **1 ay** içinde yazılı bildirim yapıp **6 ay** sonra dava açılması.\n- **Geçerli tahliye taahhüdü veya iki haklı ihtar (TBK m. 352):** Taahhüdün taşınmaz teslim edildikten sonraki bir tarihte özgür iradeyle verilmiş olması gerekir.\n- **Yeniden kiralama yasağı (TBK m. 355):** İhtiyaç nedeniyle tahliye edilen ev, haklı sebep olmaksızın **3 yıl** boyunca eski kiracıdan başkasına kiralanamaz.\n\nTahliye ihtarı veya dava dilekçesi aldıysanız süreler hak kaybına yol açabileceğinden bir avukata veya baro adli yardım bürosuna başvurmanız önemlidir.';
    citations = [TBK_REFERENCES.m347, TBK_REFERENCES.m350, TBK_REFERENCES.m351, TBK_REFERENCES.m352, TBK_REFERENCES.m355];
    followUps = [
      'Sözleşmeyle aynı gün imzalanan tahliye taahhüdü geçerli mi?',
      'Ev satılırsa hemen çıkmam gerekir mi?',
    ];
  } else if (/(kombi|tamir|bak[ıi]m|ar[ıi]za|bozul|tesisat|çat[ıi]|boy)/.test(q)) {
    answer =
      '**[Örnek Mod Yanıtı]**\n\nMasrafın kime ait olduğu arızanın niteliğine göre ayrılır:\n\n- **Olağan kullanım ve temizlik giderleri (TBK m. 317):** Periyodik kombi bakımı, musluk contası, ampul gibi küçük bakım işleri kural olarak kiracıya aittir.\n- **Esaslı / yapısal arızalar (TBK m. 301 ve m. 303):** Kiracının kusuru olmaksızın kombinin ana kartının bozulması, cihazın ekonomik ömrünü doldurması, tesisat veya çatı arızaları kiraya verene (ev sahibine) aittir.\n- Arıza kiraya verene yazılı olarak bildirilmeli ve uygun süre tanınmalıdır (**TBK m. 305-306**). Acil veya süresinde giderilmeyen hallerde yasal haklar doğabilir.\n\nArızayı yazılı olarak bildirmek için **Tamirat Talebi** taslağını kullanabilirsiniz.';
    citations = [TBK_REFERENCES.m301, TBK_REFERENCES.m303, TBK_REFERENCES.m305, TBK_REFERENCES.m317];
    followUps = [
      'Tamirat bildirimi taslağı oluştur',
      'Ev sahibi arızayı yaptırmazsa kiradan düşebilir miyim?',
    ];
  } else {
    confidence = 'dusuk';
    confidenceReason =
      'Örnek modda soru belirli bir şablon başlığıyla doğrudan eşleşmedi. Canlı BİLGE + RAG backend bağlantısı gerekir.';
    answer =
      '**[Örnek Mod Yanıtı]**\n\nSorunuz konut kira hukuku kapsamında değerlendirilmiş olsa da şu anda uygulama **Örnek Mod** üzerinde çalışmaktadır ve canlı BİLGE + RAG sunucusuna bağlı değildir.\n\nGenel olarak Türkiye’de konut kiraları **6098 sayılı Türk Borçlar Kanunu’nun 299 ve devamı maddeleri** çerçevesinde düzenlenir. Somut olayınız ve özel sözleşme şartlarınız için bir avukata veya bulunduğunuz ilin **Baro Adli Yardım Bürosu**na danışmanızı öneririz.\n\nTam yapay zeka yanıtları için **Ayarlar** ekranından FastAPI backend adresinizi (`API_BASE_URL`) tanımlayabilirsiniz.';
    citations = [TBK_REFERENCES.m301, TBK_REFERENCES.m344];
    followUps = [
      'Ev sahibim kirayı istediği kadar artırabilir mi?',
      'Depozitomu nasıl geri alabilirim?',
      'Ev sahibi beni hangi durumlarda tahliye edebilir?',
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
        'Örnek modda PDF ve görsel belgeler üzerinde gerçek OCR / BİLGE analizi yapılmaz. Belge başarıyla seçildi; canlı analiz için FastAPI backend bağlantısını yapılandırınız veya metin sekmesini kullanınız.',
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
        'TBK m. 344 uyarınca konut kiralarında yenileme dönemi artışı TÜFE 12 aylık ortalamasını geçemez. Bu sınırı aşan sözleşme hükümleri aşan kısım yönünden geçersizdir.',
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
        'TBK m. 342’ye göre güvence bedeli 3 aylık kira bedelini aşamaz ve para olarak verilecekse kiracının onayı olmadan çekilemeyen vadeli bir tasarruf hesabına yatırılmalıdır.',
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
        'TBK m. 346 uyarınca kira bedelinin zamanında ödenmemesi hâlinde ceza koşulu ödeneceğine veya sonraki kira bedellerinin muaccel olacağına dair anlaşmalar geçersizdir.',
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
        'Kiracı olağan kullanım ve temizlik giderlerinden sorumludur (TBK m. 317). Yapısal arızalar ve cihazların olağan kullanım dışı değişimi kural olarak kiraya verene aittir (TBK m. 301).',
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
        'TBK m. 352 kapsamında tahliye taahhüdü kiralananın teslim edilmesinden sonra ve belirli bir tarih içerecek şekilde düzenlenmelidir. Boş tarihli belgeler ciddi uyuşmazlık riski doğurur.',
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
        : 'Örnek modda belirgin anahtar kelime riski saptanmadı. Bu sonuç kesin hukuki uygunluk anlamına gelmez; canlı analiz için backend bağlantısını kullanın.',
    extractedClauseCount: clauseEstimate,
    risks,
    warnings: [
      'Bu analiz Örnek Mod kapsamında çalışan ön kontrol simülasyonudur.',
      'Kişisel veriler (TC Kimlik, IBAN, telefon, e-posta, adres) gönderim öncesi cihazda maskelenir.',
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
    title: tpl?.title ?? 'Kira Hukuku Taslak Belgesi',
    content,
    is_draft: true,
    disclaimer: DISCLAIMER,
    created_at: new Date().toISOString(),
  };
}
