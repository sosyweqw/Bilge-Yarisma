import {
  getPrimaryModelId,
  PROMPT_VERSIONS,
  SYSTEM_PROMPTS,
} from '../config/models.mjs';
import { callGroqChat } from './groqClient.mjs';
import {
  findSupersededOrRelatedVersions,
  normalizeTurkish,
  searchLegislation,
} from '../rag/searchEngine.mjs';
import { LEGISLATION_DOCS } from '../rag/legislationDb.mjs';

const RELIABILITY_DISCLAIMER =
  'Bu gösterge gerçek doğruluk olasılığı değildir; yalnızca getirilen kaynakların yeterliliği, güncelliği, eşleşme düzeyi ve çelişki durumunun teknik özetidir.';

const LEGAL_DOMAIN_RULES = [
  { id: 'kira', label: 'Kira ve Gayrimenkul Hukuku', terms: ['kira', 'kiraci', 'ev sahibi', 'depozito', 'tahliye', 'tufe', 'zam', 'taahhutname', 'kombi', 'aidat', 'yuzde 25', '25 sinir'] },
  { id: 'tuketici', label: 'Tüketici Hukuku', terms: ['tuketici', 'ayipli', 'cayma', 'mesafeli', 'iade', 'garanti', 'abonelik', 'thh', 'hakem heyeti', 'tubis', 'taahhut'] },
  { id: 'icra', label: 'İcra ve İflas Hukuku', terms: ['icra', 'haciz', 'odeme emri', 'itiraz', 'ornek 13', 'ornek 14', 'takip', 'borclu', 'alacakli', 'meskeniyet'] },
  { id: 'aile', label: 'Aile Hukuku', terms: ['bosanma', 'nafaka', 'velayet', 'es', 'evlilik', 'cocuk', 'kisisel iliski', 'protokol'] },
  { id: 'miras', label: 'Miras Hukuku', terms: ['miras', 'tereke', 'sakli pay', 'tenkis', 'reddi miras', 'vasiyet', 'altsoy', 'mirasci'] },
  { id: 'borclar', label: 'Borçlar Hukuku', terms: ['sozlesme', 'haksiz fiil', 'tazminat', 'zamanasimi', 'ifa', 'kusur', 'butlan', 'uyarlama', 'borc'] },
  { id: 'medeni', label: 'Medeni ve Usul Hukuku', terms: ['ispat', 'delil', 'senet', 'mahkeme', 'sulh hukuk', 'yetki', 'gorev', 'dava sarti', 'durustluk', 'iyiniyet', 'mulkiyet', 'tedbir'] },
];

const OUT_OF_SCOPE_TERMS = [
  'yemek tarif', 'pasta yap', 'futbol mac', 'hava durumu', 'film oner', 'dizi oner',
  'kod yaz', 'python dersi', 'javascript dersi', 'kripto coin', 'oyun hile', 'burc yorumu',
  'siir yaz', 'sarki sozu',
];

export function detectLegalTopic(question, explicitDomainId = null) {
  const norm = normalizeTurkish(question);

  if (OUT_OF_SCOPE_TERMS.some((t) => norm.includes(t))) {
    return {
      isOutOfScope: true,
      primaryDomain: null,
      primaryLabel: 'Hukuk dışı konu',
      matchedDomains: [],
    };
  }

  const scored = LEGAL_DOMAIN_RULES.map((rule) => {
    let hits = 0;
    for (const t of rule.terms) {
      if (norm.includes(t)) hits++;
    }
    if (explicitDomainId && rule.id === explicitDomainId) hits += 2;
    return { id: rule.id, label: rule.label, hits };
  })
    .filter((r) => r.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  if (scored.length === 0) {
    return {
      isOutOfScope: false,
      primaryDomain: explicitDomainId || null,
      primaryLabel: explicitDomainId ? explicitDomainId : 'Genel Hukuk (alan belirsiz)',
      matchedDomains: [],
    };
  }

  return {
    isOutOfScope: false,
    primaryDomain: scored[0].id,
    primaryLabel: scored[0].label,
    matchedDomains: scored.slice(0, 3),
  };
}

/**
 * Checks whether an LLM response mentions specific law article numbers
 * that were NOT present in the retrieved legislation context.
 */
export function verifyCitedArticlesAgainstContext(answerText, allowedDocs) {
  const text = String(answerText || '');
  const allowedNumbers = new Set();
  for (const d of allowedDocs) {
    const m = d.articleNumber.match(/\d+/);
    if (m) allowedNumbers.add(m[0]);
  }
  const allDbNumbers = new Set();
  for (const d of LEGISLATION_DOCS) {
    const m = d.articleNumber.match(/\d+/);
    if (m) allDbNumbers.add(m[0]);
  }

  const mentioned = new Set();
  const re = /(?:TBK|TMK|HMK|İİK|IIK|TKHK|HUAK|Kanun)?\s*(?:m\.|madde|md\.)\s*(\d+)/gi;
  let match;
  while ((match = re.exec(text)) !== null) {
    mentioned.add(match[1]);
  }

  const grounded = [];
  const ungrounded = [];
  const unknownToDb = [];

  for (const num of mentioned) {
    if (allowedNumbers.has(num)) {
      grounded.push(num);
    } else {
      ungrounded.push(num);
      if (!allDbNumbers.has(num)) {
        unknownToDb.push(num);
      }
    }
  }

  return {
    mentionedCount: mentioned.size,
    grounded,
    ungrounded,
    unknownToDb,
    hasHallucinationRisk: ungrounded.length > 0,
  };
}

export function buildReliabilityAssessment({
  retrieved,
  relatedVersions,
  topic,
  hasConflict,
  citationCheck,
  sufficientEvidence,
}) {
  const topScore = retrieved[0]?.breakdown?.rerank ?? 0;
  const kwMax = Math.max(...retrieved.map((r) => r.breakdown?.keyword ?? 0), 0);
  const semMax = Math.max(...retrieved.map((r) => r.breakdown?.semantic ?? 0), 0);

  const activeCount = retrieved.filter((r) => r.doc.isLatest).length;
  const historicalCount =
    retrieved.filter((r) => !r.doc.isLatest).length +
    relatedVersions.filter((v) => v.type === 'historical_version').length;

  const sourceSufficiency = !sufficientEvidence
    ? { status: 'yetersiz', label: 'Yetersiz', score: Math.min(35, Math.round(topScore * 60)), detail: 'Soruyla doğrudan örtüşen yeterli mevzuat maddesi bulunamadı; ek bilgi gerekiyor.' }
    : retrieved.length >= 3 && (kwMax >= 1.8 || semMax >= 0.42)
    ? { status: 'yuksek', label: 'Yeterli', score: Math.min(95, Math.round(62 + Math.min(33, topScore * 30))), detail: `${retrieved.length} ilgili mevzuat kaynağı getirildi.` }
    : { status: 'orta', label: 'Kısmi', score: Math.min(72, Math.round(45 + topScore * 25)), detail: `${retrieved.length} kaynak getirildi; somut olay ayrıntıları sonucu değiştirebilir.` };

  const sourceCurrency =
    activeCount === 0
      ? { status: 'riskli', label: 'Güncellik doğrulanamadı', score: 25, detail: 'Yürürlükte olan aktif kaynak bulunamadı.' }
      : historicalCount > 0
      ? { status: 'uyari', label: 'Eski/değişmiş sürüm tespit edildi', score: 78, detail: `${activeCount} güncel kaynak esas alındı; ${historicalCount} eski/süresi dolmuş düzenleme ayrıştırıldı.` }
      : { status: 'guncel', label: 'Güncel', score: 92, detail: `Getirilen ${activeCount} kaynağın tamamı yürürlükte.` };

  const articleMatch = !sufficientEvidence
    ? { status: 'dusuk', label: 'Zayıf eşleşme', score: Math.round(topScore * 55), detail: 'Doğrudan madde eşleşmesi kurulamadığından kesin yanıt üretilmedi.' }
    : citationCheck && citationCheck.hasHallucinationRisk
    ? { status: 'uyari', label: 'Doğrulanmamış atıf uyarısı', score: 42, detail: `Yanıtta getirilen bağlam dışı madde atfı algılandı (${citationCheck.ungrounded.map((n) => `m. ${n}`).join(', ')}).` }
    : topScore >= 0.62
    ? { status: 'yuksek', label: 'Güçlü eşleşme', score: Math.min(96, Math.round(60 + topScore * 30)), detail: `${topic.primaryLabel} kapsamında doğrudan madde eşleşmesi var.` }
    : { status: 'orta', label: 'Orta eşleşme', score: Math.min(76, Math.round(42 + topScore * 35)), detail: 'İlgili çerçeve maddeler bulundu; özel hükümler ayrıca kontrol edilmelidir.' };

  const conflictCheck = hasConflict
    ? { status: 'celiski_var', label: 'Dönemsel/sürüm farkı var', score: 68, detail: 'Güncel düzenleme ile süresi dolmuş/eski düzenleme arasında fark tespit edildi ve ayrıştırıldı.' }
    : { status: 'temiz', label: 'Çelişki saptanmadı', score: 92, detail: 'Getirilen aktif kaynaklar birbiriyle tutarlı görünüyor.' };

  const weighted = Math.round(
    sourceSufficiency.score * 0.35 +
      sourceCurrency.score * 0.25 +
      articleMatch.score * 0.25 +
      conflictCheck.score * 0.15
  );

  const level =
    !sufficientEvidence || (citationCheck && citationCheck.hasHallucinationRisk) || weighted < 50
      ? 'dusuk'
      : weighted >= 75
      ? 'yuksek'
      : 'orta';

  return {
    level,
    score: weighted,
    sourceSufficiency,
    sourceCurrency,
    articleMatch,
    conflictCheck,
    disclaimer: RELIABILITY_DISCLAIMER,
  };
}

function formatSourcesForPrompt(retrieved, relatedVersions) {
  const lines = [];
  retrieved.forEach((item, idx) => {
    const d = item.doc;
    lines.push(
      `[KAYNAK ${idx + 1}] ${d.lawCode} ${d.articleNumber} — ${d.title}\n` +
        `Yürürlük Durumu: ${d.effectiveStatus} (sürüm v${d.version}, güncel: ${d.isLatest ? 'evet' : 'hayır'}, güncelleme: ${d.updatedAt})\n` +
        `Özet Metin: ${d.text}\n` +
        `Resmî URL: ${d.sourceUrl}`
    );
  });
  for (const rel of relatedVersions) {
    const d = rel.doc;
    lines.push(
      `[İLİŞKİLİ ${rel.type === 'historical_version' ? 'ESKİ/MÜLGA SÜRÜM' : 'GÜNCEL SÜRÜM'}] ${d.lawCode} ${d.articleNumber} — ${d.title}\n` +
        `Yürürlük Durumu: ${d.effectiveStatus} (güncelleme: ${d.updatedAt})\n` +
        `Özet Metin: ${d.text}`
    );
  }
  return lines.join('\n\n');
}

function toCitations(docs) {
  return docs.map((d) => ({
    id: d.id,
    article: d.articleNumber,
    law: d.lawCode,
    title: d.title,
    excerpt: d.text,
    sourceUrl: d.sourceUrl,
    effectiveStatus: d.effectiveStatus,
    version: d.version,
    isLatest: d.isLatest,
    updatedAt: d.updatedAt,
  }));
}

/**
 * Executes the full 7-step Legal Evidence Chain (Hukuki Kanıt Zinciri)
 * using Hybrid RAG + Reranking and Groq API (llama-3.3-70b-versatile by default).
 */
export async function runLegalEvidenceChain({
  question,
  legalDomainId = null,
  model = getPrimaryModelId(),
  useRag = true,
  temperature = 0.1,
  maxTokens = 1200,
  topK = 5,
  systemVariant = 'C', // 'A' general | 'B' no-RAG legal | 'C' RAG evidence chain
}) {
  const startedAt = Date.now();
  const steps = [];

  // Step 1: Detect legal topic
  const topic = detectLegalTopic(question, legalDomainId);
  steps.push({
    step: 1,
    name: 'Hukuki konu tespiti',
    status: topic.isOutOfScope ? 'out_of_scope' : 'ok',
    summary: topic.isOutOfScope
      ? 'Soru hukuki bilgilendirme kapsamı dışında tespit edildi.'
      : `Tespit edilen alan: ${topic.primaryLabel}`,
  });

  if (topic.isOutOfScope) {
    const reliability = {
      level: 'yuksek',
      score: 100,
      sourceSufficiency: { status: 'yetersiz', label: 'Kapsam dışı', score: 0, detail: 'Hukuk dışı soru.' },
      sourceCurrency: { status: 'guncel', label: 'Uygulanmaz', score: 100, detail: 'Mevzuat taraması yapılmadı.' },
      articleMatch: { status: 'dusuk', label: 'Uygulanmaz', score: 0, detail: 'Hukuki alan dışı.' },
      conflictCheck: { status: 'temiz', label: 'Uygulanmaz', score: 100, detail: 'Kaynak karşılaştırması gerekmedi.' },
      disclaimer: RELIABILITY_DISCLAIMER,
    };
    return {
      answer:
        'KiraBilge yalnızca Türkiye Cumhuriyeti mevzuatı kapsamında genel hukuki bilgilendirme yapar. Kira, borçlar, tüketici, medeni, usul veya icra hukuku alanlarında bir soru yazabilirsiniz.',
      isOutOfScope: true,
      abstained: true,
      citations: [],
      evidenceChain: steps,
      reliability,
      modelUsed: 'guardrail',
      promptVersion: PROMPT_VERSIONS.evidenceChain,
      latencyMs: Date.now() - startedAt,
      followUpQuestions: [
        'Kira artış oranı güncel olarak nasıl hesaplanır?',
        'Depozito iadesi için hangi şartlar aranır?',
        'İnternetten alınan üründe cayma hakkı kaç gündür?',
      ],
    };
  }

  // System A / B (no-RAG baselines) skip retrieval intentionally for clean scientific comparison
  if (!useRag || systemVariant === 'A' || systemVariant === 'B') {
    const promptText = systemVariant === 'A' ? SYSTEM_PROMPTS.generalBaseline : SYSTEM_PROMPTS.noRagBaseline;
    const promptVersion = systemVariant === 'A' ? PROMPT_VERSIONS.generalBaseline : PROMPT_VERSIONS.noRagBaseline;

    const llmRes = await callGroqChat({
      model,
      temperature,
      maxTokens,
      messages: [
        { role: 'system', content: promptText },
        { role: 'user', content: question },
      ],
    });

    return {
      answer: llmRes.content,
      isOutOfScope: false,
      abstained: /yeterli (bilgi|kaynak)|kesin değerlendirme yapılam|ek bilgi/i.test(llmRes.content),
      citations: [],
      evidenceChain: [
        steps[0],
        {
          step: 2,
          name: 'Mevzuat getirme (RAG)',
          status: 'skipped',
          summary: `Sistem ${systemVariant}: RAG devre dışı (karşılaştırmalı deney koşulu).`,
        },
      ],
      reliability: {
        level: 'dusuk',
        score: 30,
        sourceSufficiency: { status: 'yetersiz', label: 'RAG devre dışı', score: 0, detail: 'Bu yanıtta doğrulanmış mevzuat veritabanı kullanılmadı.' },
        sourceCurrency: { status: 'riskli', label: 'Kontrol edilmedi', score: 0, detail: 'Mevzuat güncellik doğrulaması yapılmadı.' },
        articleMatch: { status: 'dusuk', label: 'Doğrulanmadı', score: 0, detail: 'Atıflar mevzuat deposuyla eşleştirilmedi.' },
        conflictCheck: { status: 'temiz', label: 'Kontrol edilmedi', score: 0, detail: 'Çelişki taraması yapılmadı.' },
        disclaimer: RELIABILITY_DISCLAIMER,
      },
      modelUsed: llmRes.model,
      usage: llmRes.usage,
      promptVersion,
      latencyMs: Date.now() - startedAt,
      followUpQuestions: [],
    };
  }

  // Step 2: Retrieve relevant legislation via Hybrid Search + Reranking
  const ragRes = searchLegislation({
    query: question,
    mode: 'rerank',
    topK,
    includeHistorical: false,
    domain: topic.primaryDomain,
  });

  const retrieved = ragRes.results;
  const topRerank = retrieved[0]?.breakdown?.rerank ?? 0;
  const topKw = Math.max(...retrieved.map((r) => r.breakdown?.keyword ?? 0), 0);
  const topSem = Math.max(...retrieved.map((r) => r.breakdown?.semantic ?? 0), 0);

  // Strict sufficiency gate: prevent hallucinated answers when DB lacks coverage
  const sufficientEvidence =
    retrieved.length > 0 && (topKw >= 1.1 || topSem >= 0.34 || topRerank >= 0.45);

  steps.push({
    step: 2,
    name: 'İlgili mevzuat maddelerini bulma',
    status: sufficientEvidence ? 'ok' : 'insufficient',
    summary: sufficientEvidence
      ? `Hybrid + Rerank aramasıyla ${retrieved.length} mevzuat maddesi getirildi (${ragRes.latencyMs} ms).`
      : 'Soruyu güvenilir biçimde destekleyecek yeterli mevzuat eşleşmesi bulunamadı.',
  });

  // Step 3: Check source currency & separate historical versions
  const relatedVersions = findSupersededOrRelatedVersions(retrieved.map((r) => r.doc));
  const historicalFound = relatedVersions.filter((v) => v.type === 'historical_version');

  steps.push({
    step: 3,
    name: 'Kaynak güncelliği kontrolü',
    status: historicalFound.length > 0 ? 'warning' : 'ok',
    summary:
      historicalFound.length > 0
        ? `${retrieved.length} yürürlükteki madde esas alındı; ${historicalFound.length} eski/süresi dolmuş sürüm ayrıca işaretlendi.`
        : `Getirilen ${retrieved.length} maddenin tamamı güncel/yürürlükte sürüm olarak doğrulandı.`,
  });

  // Step 4: Compare multiple sources / detect version conflicts
  const hasConflict = historicalFound.length > 0;
  steps.push({
    step: 4,
    name: 'Çoklu kaynak ve çelişki kontrolü',
    status: hasConflict ? 'warning' : 'ok',
    summary: hasConflict
      ? `Dönemsel değişiklik tespit edildi (${historicalFound.map((h) => h.doc.articleNumber).join(', ')}). Güncel hüküm ile eski hüküm karşılaştırıldı.`
      : retrieved.length > 1
      ? `${retrieved.length} madde arasında çelişki tespit edilmedi.`
      : 'Tek kaynak eşleşti; ek kaynak gerekiyorsa belirtilecek.',
  });

  // Step 5/6 (early abstain if insufficient evidence — do NOT hallucinate!)
  if (!sufficientEvidence) {
    steps.push({
      step: 5,
      name: 'Desteksiz iddia engelleme',
      status: 'abstained',
      summary: 'Kaynak yetersiz olduğu için mevzuat dışı yanıt üretilmedi.',
    });
    steps.push({
      step: 6,
      name: 'Belirsizlik bildirimi ve ek bilgi talebi',
      status: 'ok',
      summary: 'Kullanıcıdan eksik bağlam ve somut olay ayrıntısı istendi.',
    });
    steps.push({
      step: 7,
      name: 'Kaynak listeleme',
      status: 'empty',
      summary: 'Doğrulanmış yeterli kaynak bulunmadığından madde atfı eklenmedi.',
    });

    const reliability = buildReliabilityAssessment({
      retrieved,
      relatedVersions,
      topic,
      hasConflict,
      citationCheck: null,
      sufficientEvidence: false,
    });

    return {
      answer: [
        '### Yeterli mevzuat kaynağı bulunamadı',
        'Mevcut doğrulanmış mevzuat veri tabanında bu soruyu güvenilir biçimde yanıtlamaya yetecek doğrudan kanun maddesi bulunamadı. Kaynakta yer almayan madde veya karar üretmemek için kesin değerlendirme yapılmamıştır.',
        '### Daha doğru bilgi için paylaşabileceğiniz ayrıntılar',
        '- Uyuşmazlığın hangi hukuk alanına girdiğini (ör. kira, tüketici, iş, aile, miras, icra)',
        '- Sözleşme veya olay tarihini (varsa geçiş hükümleri için önemlidir)',
        '- Varsa ihtarname, tebligat veya sözleşme maddesi özetini yazabilirsiniz.',
      ].join('\n\n'),
      isOutOfScope: false,
      abstained: true,
      citations: [],
      evidenceChain: steps,
      reliability,
      modelUsed: 'evidence-gate',
      promptVersion: PROMPT_VERSIONS.evidenceChain,
      latencyMs: Date.now() - startedAt,
      followUpQuestions: [
        'Kira artış oranı hangi maddeye göre hesaplanır?',
        'Depozito iadesi için süre sınırı nedir?',
        'İcra ödeme emrine kaç gün içinde itiraz edilir?',
      ],
    };
  }

  // Call Groq LLM strictly grounded on retrieved legislation
  const contextDocs = [...retrieved.map((r) => r.doc), ...relatedVersions.map((v) => v.doc)];
  const sourcesPrompt = formatSourcesForPrompt(retrieved, relatedVersions);
  const userMessage = `SORU: ${question}\n\nTESPİT EDİLEN ALAN: ${topic.primaryLabel}\n\nMEVZUAT KAYNAKLARI:\n${sourcesPrompt}\n\nLütfen yalnızca yukarıdaki MEVZUAT KAYNAKLARI bölümüne dayanarak yanıt ver.`;

  const llmRes = await callGroqChat({
    model,
    temperature,
    maxTokens,
    messages: [
      { role: 'system', content: SYSTEM_PROMPTS.evidenceChain },
      { role: 'user', content: userMessage },
    ],
  });

  // Step 5: Verify LLM output citations against retrieved context
  const citationCheck = verifyCitedArticlesAgainstContext(llmRes.content, contextDocs);
  steps.push({
    step: 5,
    name: 'Kaynak dışı iddia ve madde kontrolü',
    status: citationCheck.hasHallucinationRisk ? 'warning' : 'ok',
    summary: citationCheck.hasHallucinationRisk
      ? `Uyarı: Bağlam dışı madde numarası algılandı (${citationCheck.ungrounded.map((n) => `m. ${n}`).join(', ')}). Lütfen yalnızca aşağıdaki doğrulanmış kaynakları esas alın.`
      : `${citationCheck.grounded.length} madde atfının tamamı getirilen kaynaklarla doğrulandı.`,
  });

  // Step 6: Uncertainty disclosure
  const abstained = /kesin değerlendirme yapılam|yeterli kaynak bulunmuyor|ek bilgi gerekiyor/i.test(
    llmRes.content
  );
  steps.push({
    step: 6,
    name: 'Belirsizlik ve kapsam ayrımı',
    status: 'ok',
    summary: abstained
      ? 'Yanıt belirsizlik nedeniyle ek bilgi istedi.'
      : 'Genel bilgilendirme ile somut hukuki tavsiye ayrımı korundu.',
  });

  // Step 7: Verified final citations (active sources first, then clearly marked historical references)
  const finalDocs = [
    ...retrieved.map((r) => r.doc),
    ...historicalFound.map((h) => h.doc),
  ];
  const citations = toCitations(finalDocs);
  steps.push({
    step: 7,
    name: 'Doğrulanmış mevzuat kaynakları',
    status: 'ok',
    summary: `${citations.length} kaynak listelendi (${retrieved.length} güncel${historicalFound.length > 0 ? `, ${historicalFound.length} eski sürüm uyarısı` : ''}).`,
  });

  const reliability = buildReliabilityAssessment({
    retrieved,
    relatedVersions,
    topic,
    hasConflict,
    citationCheck,
    sufficientEvidence: true,
  });

  const followUpQuestions = [];
  if (topic.primaryDomain === 'kira') {
    followUpQuestions.push('Bu uyuşmazlıkta zorunlu arabuluculuk gerekir mi?');
    followUpQuestions.push('Hangi mahkeme görevlidir?');
  } else if (topic.primaryDomain === 'tuketici') {
    followUpQuestions.push('Tüketici Hakem Heyetine nasıl başvurulur?');
  } else if (topic.primaryDomain === 'icra') {
    followUpQuestions.push('Süresinde itiraz edilirse takip durur mu?');
  }

  return {
    answer: llmRes.content,
    isOutOfScope: false,
    abstained,
    citations,
    evidenceChain: steps,
    reliability,
    citationVerification: citationCheck,
    modelUsed: llmRes.model,
    usage: llmRes.usage,
    promptVersion: PROMPT_VERSIONS.evidenceChain,
    latencyMs: Date.now() - startedAt,
    followUpQuestions,
  };
}
