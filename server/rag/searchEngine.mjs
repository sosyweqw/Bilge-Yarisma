import { LEGISLATION_DOCS } from './legislationDb.mjs';

const TURKISH_STOPWORDS = new Set([
  've', 'veya', 'ile', 'bir', 'bu', 'su', 'o', 'da', 'de', 'mi', 'mu', 'miyim',
  'mıdır', 'midir', 'ne', 'nasıl', 'neden', 'kadar', 'gibi', 'için', 'ise',
  'olan', 'olarak', 'daha', 'en', 'her', 'çok', 'az', 'ama', 'fakat', 'ancak',
  'ya', 'hem', 'ki', 'ben', 'sen', 'biz', 'siz', 'onlar', 'bana', 'sana',
  'var', 'yok', 'olur', 'olabilir', 'mü', 'mıyım', 'nedir', 'hangi', 'kim',
  'ise', 'gore', 'göre', 'sonra', 'önce', 'once', 'üzerine', 'uzerine',
]);

// Compact semantic synonym clusters for Turkish legal concepts
const CONCEPT_GROUPS = [
  ['depozito', 'guvence', 'teminat', 'vadeli', 'iade', 'tbk342'],
  ['zam', 'artis', 'tufe', 'oran', 'yenileme', 'enflasyon', 'tbk344', 'yuzde25'],
  ['tahliye', 'cikarma', 'bosaltma', 'evden', 'cikis', 'erken', 'taahhut', 'tbk352', 'tbk350'],
  ['ihtiyac', 'gereksinim', 'samimi', 'kendisi', 'yakin', 'yeni malik', 'tbk351'],
  ['ayip', 'arizali', 'bozuk', 'hasar', 'rutubet', 'kuf', 'kombi', 'onarim', 'tamirat', 'tbk304', 'tkhk8'],
  ['cayma', 'iade', 'mesafeli', 'internet', 'ondort', '14gun', 'tkhk48'],
  ['abonelik', 'taahhut', 'iptal', 'fesih', 'cezai', 'tkhk52'],
  ['arabulucu', 'arabuluculuk', 'davasarti', '7445', '18b', 'huak'],
  ['icra', 'takip', 'odemeemri', 'itiraz', '7gun', 'ornek13', 'ornek14', 'haciz', 'iik'],
  ['bosanma', 'nafaka', 'yoksulluk', 'velayet', 'cocuk', 'anlasmali', 'tmk166'],
  ['miras', 'saklipay', 'reddi', 'altsoy', 'tenkis', 'tereke', 'tmk495', 'tmk606'],
  ['zamanasimi', 'sure', 'on yil', 'bes yil', '10yil', '5yil', 'tbk146', 'tbk147'],
  ['ispat', 'delil', 'senet', 'tanik', 'yazili', 'hmk190', 'hmk200'],
  ['mahkeme', 'gorev', 'yetki', 'sulh', 'hukuk', 'hmk4', 'hmk6'],
  ['hakem', 'heyeti', 'thh', 'tubis', 'parasal', 'sinir', 'tkhk68'],
  ['temerrut', 'odemedi', 'gecikti', 'kira borcu', 'otuzgun', '30gun', 'tbk315'],
  ['cezai sart', 'muacceliyet', 'gecersiz', 'ek odeme', 'tbk346'],
];

const VEC_DIM = 192;

export function normalizeTurkish(text) {
  return String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/%/g, ' yuzde ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemToken(tok) {
  if (tok.length <= 4) return tok;
  const suffixes = [
    'larindan', 'lerinden', 'larina', 'lerine', 'larini', 'lerini',
    'sinin', 'sunun', 'sini', 'sunu', 'mesi', 'masi', 'mege', 'maga',
    'lari', 'leri', 'ndan', 'nden', 'tigi', 'dugu', 'dığı', 'acak', 'ecek',
    'iyor', 'uyor', 'mis', 'mus', 'dir', 'dur', 'tir', 'tur', 'lik', 'luk',
    'dan', 'den', 'tan', 'ten', 'nin', 'nun', 'yla', 'yle', 'lar', 'ler',
    'mak', 'mek', 'im', 'in', 'un', 'si', 'su', 'ya', 'ye', 'da', 'de',
    'ta', 'te', 'na', 'ne', 'ni', 'nu', 'a', 'e', 'i', 'u',
  ];
  for (const s of suffixes) {
    if (tok.endsWith(s) && tok.length - s.length >= 3) {
      return tok.slice(0, tok.length - s.length);
    }
  }
  return tok;
}

export function tokenize(text) {
  const norm = normalizeTurkish(text);
  if (!norm) return [];
  const rawTokens = norm.split(' ').filter((t) => t.length >= 2 && !TURKISH_STOPWORDS.has(t));
  const out = [];
  for (const t of rawTokens) {
    out.push(t);
    const st = stemToken(t);
    if (st !== t && st.length >= 3) out.push(st);
  }
  return out;
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Deterministic dense vector embedding combining:
 * - word & stemmed legal token hashes
 * - character 3-4 grams (morphological Turkish robustness)
 * - Turkish legal concept cluster activations
 */
function embedText(text) {
  const vec = new Float32Array(VEC_DIM);
  const norm = normalizeTurkish(text);
  const tokens = tokenize(text);

  for (const tok of tokens) {
    const idx = hashString(`w:${tok}`) % VEC_DIM;
    const sign = (hashString(`s:${tok}`) & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 1.4;
  }

  // Character 4-grams capture Turkish agglutination
  const compact = norm.replace(/\s+/g, '_');
  const maxGram = Math.min(compact.length, 320);
  for (let i = 0; i <= maxGram - 4; i++) {
    const gram = compact.slice(i, i + 4);
    const idx = hashString(`g:${gram}`) % VEC_DIM;
    const sign = (hashString(`gs:${gram}`) & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 0.35;
  }

  // Concept group projection
  for (let g = 0; g < CONCEPT_GROUPS.length; g++) {
    const group = CONCEPT_GROUPS[g];
    let hit = false;
    for (const term of group) {
      if (norm.includes(normalizeTurkish(term))) {
        hit = true;
        break;
      }
    }
    if (hit) {
      vec[(g * 7 + 13) % VEC_DIM] += 2.6;
      vec[(g * 11 + 29) % VEC_DIM] += 2.1;
    }
  }

  let mag = 0;
  for (let i = 0; i < VEC_DIM; i++) mag += vec[i] * vec[i];
  mag = Math.sqrt(mag) || 1;
  for (let i = 0; i < VEC_DIM; i++) vec[i] /= mag;
  return vec;
}

function cosineSim(a, b) {
  let dot = 0;
  for (let i = 0; i < VEC_DIM; i++) dot += a[i] * b[i];
  return dot;
}

// Precompute index once on server boot
const INDEX = LEGISLATION_DOCS.map((doc) => {
  const fullText = `${doc.lawCode} ${doc.lawName} ${doc.articleNumber} ${doc.title} ${doc.text} ${(doc.keywords || []).join(' ')}`;
  const tokens = tokenize(fullText);
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
  return {
    doc,
    normText: normalizeTurkish(fullText),
    normTitle: normalizeTurkish(doc.title),
    normArticle: normalizeTurkish(`${doc.lawCode} ${doc.articleNumber}`),
    tokens,
    tf,
    docLen: tokens.length || 1,
    vector: embedText(fullText),
  };
});

const N = INDEX.length;
const AVG_DL = INDEX.reduce((sum, item) => sum + item.docLen, 0) / Math.max(1, N);
const DF = new Map();
for (const item of INDEX) {
  const seen = new Set(item.tokens);
  for (const t of seen) DF.set(t, (DF.get(t) || 0) + 1);
}

function computeBm25(queryTokens, entry) {
  const k1 = 1.4;
  const b = 0.72;
  let score = 0;
  const uniqueQ = new Set(queryTokens);
  for (const qt of uniqueQ) {
    const f = entry.tf.get(qt) || 0;
    if (f === 0) continue;
    const df = DF.get(qt) || 0;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    const denom = f + k1 * (1 - b + b * (entry.docLen / AVG_DL));
    score += idf * ((f * (k1 + 1)) / denom);
  }
  return score;
}

function extractArticleHints(rawQuery) {
  const hints = [];
  const norm = normalizeTurkish(rawQuery);
  const matches = norm.matchAll(/(?:m|madde|md)\.?\s*(\d+)/g);
  for (const m of matches) hints.push(m[1]);
  return hints;
}

/**
 * Multi-mode RAG retrieval engine:
 *  - mode: 'keyword' | 'semantic' | 'hybrid' | 'rerank'
 *  - includeHistorical: whether to include 'mulga' / 'suresi_doldu' older versions
 */
export function searchLegislation({
  query,
  mode = 'rerank',
  topK = 5,
  includeHistorical = false,
  domain = null,
}) {
  const started = Date.now();
  const safeMode = ['keyword', 'semantic', 'hybrid', 'rerank'].includes(mode) ? mode : 'rerank';
  const safeTopK = Math.max(1, Math.min(20, Number(topK) || 5));
  const queryNorm = normalizeTurkish(query);
  const queryTokens = tokenize(query);
  const queryVec = embedText(query);
  const articleHints = extractArticleHints(query);

  const pool = INDEX.filter((entry) => {
    if (!includeHistorical && !entry.doc.isLatest) return false;
    return true;
  });

  // Compute raw keyword & semantic scores
  const scored = pool.map((entry) => {
    const keywordScore = computeBm25(queryTokens, entry);
    const semanticScore = Math.max(0, cosineSim(queryVec, entry.vector));
    return { entry, keywordScore, semanticScore };
  });

  // Rank lists for RRF
  const byKeyword = [...scored].sort((a, b) => b.keywordScore - a.keywordScore);
  const bySemantic = [...scored].sort((a, b) => b.semanticScore - a.semanticScore);
  const kwRank = new Map();
  const semRank = new Map();
  byKeyword.forEach((s, i) => kwRank.set(s.entry.doc.id, i + 1));
  bySemantic.forEach((s, i) => semRank.set(s.entry.doc.id, i + 1));

  const maxKw = Math.max(...scored.map((s) => s.keywordScore), 0.0001);
  const rrfK = 40;

  const combined = scored.map((s) => {
    const rk = kwRank.get(s.entry.doc.id) || pool.length;
    const rs = semRank.get(s.entry.doc.id) || pool.length;
    const hybridScore = (1 / (rrfK + rk)) + (1 / (rrfK + rs));
    const normKw = s.keywordScore / maxKw;

    // Cross-feature reranking signal
    let rerankBoost = 0;
    if (domain && s.entry.doc.domainId === domain) {
      rerankBoost += 0.14;
    }
    if (s.entry.doc.isLatest && s.entry.doc.effectiveStatus === 'yururlukte') {
      rerankBoost += 0.10;
    } else if (s.entry.doc.effectiveStatus === 'degisik') {
      rerankBoost += 0.12;
    } else if (s.entry.doc.effectiveStatus === 'suresi_doldu' || s.entry.doc.effectiveStatus === 'mulga') {
      rerankBoost -= 0.10;
    }

    // Exact article number match boost
    const artDigits = (s.entry.doc.articleNumber.match(/\d+/) || [])[0];
    if (artDigits && articleHints.includes(artDigits)) {
      rerankBoost += 0.45;
    }

    // Law acronym / title match boost
    if (queryNorm.includes('tbk') && s.entry.doc.category === 'TBK') rerankBoost += 0.12;
    if (queryNorm.includes('tmk') && s.entry.doc.category === 'TMK') rerankBoost += 0.12;
    if (queryNorm.includes('hmk') && s.entry.doc.category === 'HMK') rerankBoost += 0.12;
    if (queryNorm.includes('iik') && s.entry.doc.category === 'IIK') rerankBoost += 0.12;
    if (queryNorm.includes('tkhk') && s.entry.doc.category === 'TKHK') rerankBoost += 0.12;
    if (queryNorm.includes('arabulucu') && s.entry.doc.id === 'DEG-HUAK-18B') rerankBoost += 0.25;
    if ((queryNorm.includes('yuzde 25') || queryNorm.includes('25 sinir')) && (s.entry.doc.id === 'TBK-344-V1' || s.entry.doc.id === 'TBK-344-V2')) {
      rerankBoost += 0.28;
    }

    // Title phrase overlap
    if (queryTokens.length > 0) {
      let titleHits = 0;
      for (const t of new Set(queryTokens)) {
        if (s.entry.normTitle.includes(t)) titleHits++;
      }
      rerankBoost += Math.min(0.2, titleHits * 0.045);
    }

    const rerankScore = (normKw * 0.44) + (s.semanticScore * 0.36) + (hybridScore * rrfK * 0.12) + rerankBoost;

    let finalScore = rerankScore;
    if (safeMode === 'keyword') finalScore = s.keywordScore;
    else if (safeMode === 'semantic') finalScore = s.semanticScore;
    else if (safeMode === 'hybrid') finalScore = hybridScore;

    return {
      doc: s.entry.doc,
      score: Number(finalScore.toFixed(4)),
      breakdown: {
        keyword: Number(s.keywordScore.toFixed(3)),
        semantic: Number(s.semanticScore.toFixed(3)),
        hybrid: Number(hybridScore.toFixed(4)),
        rerank: Number(rerankScore.toFixed(4)),
      },
    };
  });

  combined.sort((a, b) => b.score - a.score);
  const results = combined.slice(0, safeTopK);

  return {
    query,
    mode: safeMode,
    includeHistorical,
    latencyMs: Date.now() - started,
    totalCandidates: pool.length,
    results,
  };
}

export function findSupersededOrRelatedVersions(docs) {
  const related = [];
  const seen = new Set(docs.map((d) => d.id));
  for (const doc of docs) {
    if (doc.supersededById && !seen.has(doc.supersededById)) {
      const newer = LEGISLATION_DOCS.find((x) => x.id === doc.supersededById);
      if (newer) {
        seen.add(newer.id);
        related.push({ type: 'newer_version', oldId: doc.id, doc: newer });
      }
    }
    const olderMatches = LEGISLATION_DOCS.filter((x) => x.supersededById === doc.id && !seen.has(x.id));
    for (const old of olderMatches) {
      seen.add(old.id);
      related.push({ type: 'historical_version', currentId: doc.id, doc: old });
    }
  }
  return related;
}
