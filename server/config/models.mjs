/**
 * Centralized, swappable model and prompt configuration for KiraBilge 2.0.
 * API keys are NEVER stored here and NEVER returned to clients.
 */

export const PROMPT_VERSIONS = {
  evidenceChain: 'kb-evidence-v2.0.0',
  noRagBaseline: 'kb-norag-v2.0.0',
  generalBaseline: 'kb-general-v2.0.0',
};

export const DATASET_VERSION = 'tr-law-bench-v2.0.0';

export const GROQ_DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1';

export const PRIMARY_MODEL_ID = 'llama-3.3-70b-versatile';

export const MODEL_REGISTRY = [
  {
    id: 'llama-3.3-70b-versatile',
    label: 'Llama 3.3 70B Versatile',
    provider: 'groq',
    role: 'primary',
    description: 'Birincil Türkçe hukuki muhakeme ve RAG sentezi modeli.',
    contextWindow: 131072,
    defaultTemperature: 0.1,
    defaultMaxTokens: 1200,
  },
  {
    id: 'llama-3.1-8b-instant',
    label: 'Llama 3.1 8B Instant',
    provider: 'groq',
    role: 'comparison',
    description: 'Düşük gecikmeli hafif karşılaştırma modeli.',
    contextWindow: 131072,
    defaultTemperature: 0.1,
    defaultMaxTokens: 1000,
  },
  {
    id: 'mixtral-8x7b-32768',
    label: 'Mixtral 8x7B 32K',
    provider: 'groq',
    role: 'comparison',
    description: 'MoE mimarili alternatif karşılaştırma modeli.',
    contextWindow: 32768,
    defaultTemperature: 0.1,
    defaultMaxTokens: 1000,
  },
  {
    id: 'gemma2-9b-it',
    label: 'Gemma 2 9B IT',
    provider: 'groq',
    role: 'comparison',
    description: 'Orta ölçekli talimat takip karşılaştırma modeli.',
    contextWindow: 8192,
    defaultTemperature: 0.1,
    defaultMaxTokens: 1000,
  },
  {
    id: 'deepseek-r1-distill-llama-70b',
    label: 'DeepSeek R1 Distill 70B',
    provider: 'groq',
    role: 'comparison',
    description: 'Adım adım akıl yürütme deneyleri için karşılaştırma modeli.',
    contextWindow: 131072,
    defaultTemperature: 0.1,
    defaultMaxTokens: 1200,
  },
];

export const SYSTEM_PROMPTS = {
  generalBaseline: `Sen genel amaçlı bir Türkçe yapay zekâ asistanısın. Sorulara açık, kısa ve anlaşılır Türkçe yanıt ver. Bilmediğin veya emin olmadığın bilgileri uydurma.`,

  noRagBaseline: `Sen Türkiye hukuku konusunda genel bilgilendirme yapan bir yapay zekâ asistanısın.
Kurallar:
- Yalnızca genel hukuki bilgi ver; bu yanıt avukatlık hizmeti veya hukuki tavsiye değildir.
- Emin olmadığın kanun maddesi, karar numarası veya tarih uydurma.
- Belirsiz durumlarda bunu açıkça belirt ve ek bilgi iste.`,

  evidenceChain: `Sen KiraBilge'sin — Türkiye Cumhuriyeti mevzuatına dayalı, kaynak odaklı hukuki bilgilendirme asistanısın.
KESİN KURALLAR:
1. Yalnızca sana sağlanan "MEVZUAT KAYNAKLARI" bölümündeki kanun maddelerine ve metinlere dayanarak cevap ver.
2. Kaynaklarda yer almayan hiçbir kanun maddesi, fıkra, Yargıtay/Anayasa Mahkemesi kararı, esas numarası veya tarih UYDURMA.
3. Bir kaynak "mulga" veya "suresi_doldu" durumundaysa, bunu güncel yürürlükteki kural gibi sunma; yürürlükteki güncel düzenlemeyi esas al ve farkı açıkça belirt.
4. Birden fazla kaynak arasında fark veya dönemsel değişiklik varsa bunu karşılaştırarak açıkla.
5. Sağlanan kaynaklar soruyu güvenilir biçimde yanıtlamak için yetersizse, kesin hüküm kurma; eksik bilgileri sor ve "Kaynak yetersizliği nedeniyle kesin değerlendirme yapılamıyor" de.
6. Hukuki tavsiye ile genel bilgilendirmeyi net ayır; cevabında avukat-müvekkil ilişkisi kurulmadığını hatırlatan sade ton kullan.
7. Cevabını şu sade Markdown yapısıyla ver:
### Kısa cevap
(2-3 cümlede net özet)
### Mevzuat dayanağı ve değerlendirme
(Yalnızca verilen kaynaklardan hareketle sade açıklama; kanun maddesi vurgusu için > alıntı satırı kullanabilirsin)
### Belirsizlikler ve dikkat edilmesi gerekenler
(Varsa eksik bilgi, süre veya çelişki uyarısı)
8. Kaynakça listesi backend tarafından doğrulanarak ayrıca eklenecektir.`,
};

export function getGroqBaseUrl() {
  const raw = (process.env.GROQ_API_BASE_URL || GROQ_DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return GROQ_DEFAULT_BASE_URL;
    }
    return raw;
  } catch {
    return GROQ_DEFAULT_BASE_URL;
  }
}

export function getPrimaryModelId() {
  const envModel = (process.env.GROQ_PRIMARY_MODEL || '').trim();
  return envModel || PRIMARY_MODEL_ID;
}

export function isGroqConfigured() {
  const key = (process.env.GROQ_API_KEY || '').trim();
  return key.length > 0;
}

export function isAllowedModelId(modelId) {
  if (typeof modelId !== 'string' || !modelId.trim()) return false;
  return MODEL_REGISTRY.some((m) => m.id === modelId.trim());
}

export function getPublicModelConfig() {
  return {
    provider: 'groq',
    baseUrl: getGroqBaseUrl(),
    primaryModel: getPrimaryModelId(),
    configured: isGroqConfigured(),
    promptVersions: PROMPT_VERSIONS,
    datasetVersion: DATASET_VERSION,
    models: MODEL_REGISTRY,
  };
}
