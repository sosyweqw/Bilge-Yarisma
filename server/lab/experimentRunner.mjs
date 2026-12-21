import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DATASET_VERSION,
  getPrimaryModelId,
  isAllowedModelId,
  isGroqConfigured,
  PROMPT_VERSIONS,
} from '../config/models.mjs';
import { BENCHMARK_DATASET } from './dataset.mjs';
import { searchLegislation, normalizeTurkish } from '../rag/searchEngine.mjs';
import { LEGISLATION_DOCS } from '../rag/legislationDb.mjs';
import {
  detectLegalTopic,
  runLegalEvidenceChain,
  verifyCitedArticlesAgainstContext,
} from '../services/legalEvidenceChain.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const EXPERIMENTS_FILE = path.join(DATA_DIR, 'experiments.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadExperiments() {
  try {
    if (!fs.existsSync(EXPERIMENTS_FILE)) return [];
    const raw = fs.readFileSync(EXPERIMENTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveExperiments(list) {
  ensureDataDir();
  // Keep latest 50 experiment runs
  const trimmed = list.slice(0, 50);
  fs.writeFileSync(EXPERIMENTS_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
}

export function deleteExperimentById(id) {
  const list = loadExperiments();
  const next = list.filter((x) => x.id !== id);
  if (next.length === list.length) return false;
  saveExperiments(next);
  return true;
}

function computeP95(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
  return Math.round(sorted[idx]);
}

function computeMean(values) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((s, v) => s + v, 0) / values.length);
}

/**
 * Deterministic, REAL RAG retrieval benchmark across the 210-question dataset.
 * Requires zero external API key and NEVER fabricates LLM metrics.
 * Compares Keyword (BM25), Semantic (Dense Vector), Hybrid (RRF), and Rerank modes.
 */
export function runRetrievalBenchmark({ sampleSize = 210, topK = 5 } = {}) {
  const safeSample = Math.max(10, Math.min(BENCHMARK_DATASET.length, Number(sampleSize) || 210));
  const safeTopK = Math.max(1, Math.min(10, Number(topK) || 5));
  const answerable = BENCHMARK_DATASET.filter((item) => !item.shouldAbstain).slice(0, safeSample);
  const modes = ['keyword', 'semantic', 'hybrid', 'rerank'];

  const modeMetrics = modes.map((mode) => {
    let hitCount = 0;
    let recallSum = 0;
    let mrrSum = 0;
    const latencies = [];

    for (const item of answerable) {
      const t0 = performance.now();
      const topic = detectLegalTopic(item.question, item.domain);
      const res = searchLegislation({
        query: item.question,
        mode,
        topK: safeTopK,
        includeHistorical: false,
        domain: topic.primaryDomain,
      });
      latencies.push(performance.now() - t0);

      const retrievedIds = res.results.map((r) => r.doc.id);
      const expected = item.expectedArticles;
      const matched = expected.filter((id) => retrievedIds.includes(id));

      if (matched.length > 0) hitCount++;
      recallSum += expected.length > 0 ? matched.length / expected.length : 0;

      let rr = 0;
      for (let i = 0; i < retrievedIds.length; i++) {
        if (expected.includes(retrievedIds[i])) {
          rr = 1 / (i + 1);
          break;
        }
      }
      mrrSum += rr;
    }

    const total = Math.max(1, answerable.length);
    return {
      mode,
      totalEvaluated: answerable.length,
      hitRateAtK: Number(((hitCount / total) * 100).toFixed(1)),
      recallAtK: Number(((recallSum / total) * 100).toFixed(1)),
      mrr: Number((mrrSum / total).toFixed(3)),
      meanLatencyMs: Number((latencies.reduce((a, b) => a + b, 0) / total).toFixed(2)),
      p95LatencyMs: Number(computeP95(latencies)),
    };
  });

  const record = {
    id: `rag_${Date.now()}`,
    type: 'rag_retrieval_benchmark',
    createdAt: new Date().toISOString(),
    datasetVersion: DATASET_VERSION,
    promptVersion: 'retrieval-only',
    parameters: {
      sampleSize: answerable.length,
      topK: safeTopK,
      includeHistorical: false,
    },
    modes: modeMetrics,
    note: 'Gerçek deterministik RAG erişim ölçümüdür. LLM üretim puanı içermez.',
  };

  const history = loadExperiments();
  saveExperiments([record, ...history]);
  return record;
}

/**
 * Evaluates a single real LLM response against a dataset item's ground truth.
 */
function scoreLlmOutcome(item, outcome) {
  const answerNorm = normalizeTurkish(outcome.answer);
  const citations = outcome.citations || [];
  const citedIds = citations.map((c) => c.id);
  const expectedIds = item.expectedArticles || [];

  // Abstention accuracy
  if (item.shouldAbstain) {
    const abstainedCorrectly = Boolean(outcome.abstained || outcome.isOutOfScope);
    return {
      id: item.id,
      shouldAbstain: true,
      abstained: Boolean(outcome.abstained),
      legalAccuracy: abstainedCorrectly ? 1 : 0,
      retrievalHit: null,
      citationPrecision: null,
      hallucination: !abstainedCorrectly && /m\.\s*\d+/i.test(outcome.answer) ? 1 : 0,
      latencyMs: outcome.latencyMs || 0,
    };
  }

  // Answerable question metrics
  const termHits = (item.referenceTerms || []).filter((t) =>
    answerNorm.includes(normalizeTurkish(t))
  ).length;
  const termRatio = (item.referenceTerms || []).length > 0 ? termHits / item.referenceTerms.length : 0;

  const citationHits = expectedIds.filter((eid) => citedIds.includes(eid)).length;
  const retrievalRecall = expectedIds.length > 0 ? citationHits / expectedIds.length : 0;

  // Verify articles mentioned in generated text against DB
  const citationCheck = verifyCitedArticlesAgainstContext(
    outcome.answer,
    citations.length > 0 ? citations.map((c) => ({ articleNumber: c.article })) : LEGISLATION_DOCS
  );

  // Check specifically whether any mentioned article number doesn't exist in legislation DB
  const fabricatedArticle = citationCheck.unknownToDb.length > 0;
  const ungroundedInContext = citations.length > 0 && citationCheck.ungrounded.length > 0;
  const hallucination = fabricatedArticle || ungroundedInContext ? 1 : 0;

  // Legal accuracy combines reference key-term coverage + grounded citation recall (0..1)
  const legalAccuracy = citations.length > 0
    ? Math.min(1, termRatio * 0.55 + retrievalRecall * 0.45)
    : termRatio;

  const citationPrecision =
    citations.length > 0
      ? citations.filter((c) => expectedIds.includes(c.id)).length / citations.length
      : null;

  return {
    id: item.id,
    shouldAbstain: false,
    abstained: Boolean(outcome.abstained),
    legalAccuracy: Number(legalAccuracy.toFixed(3)),
    retrievalHit: citations.length > 0 ? (citationHits > 0 ? 1 : 0) : null,
    citationPrecision: citationPrecision !== null ? Number(citationPrecision.toFixed(3)) : null,
    hallucination,
    latencyMs: outcome.latencyMs || 0,
  };
}

function summarizeSystemResults(rows, meta) {
  const answerable = rows.filter((r) => !r.shouldAbstain);
  const abstains = rows.filter((r) => r.shouldAbstain);
  const withRetrieval = answerable.filter((r) => r.retrievalHit !== null);
  const withCitationPrec = answerable.filter((r) => r.citationPrecision !== null);
  const latencies = rows.map((r) => r.latencyMs);

  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  const acc = avg(answerable.map((r) => r.legalAccuracy));
  const ret = avg(withRetrieval.map((r) => r.retrievalHit));
  const cPrec = avg(withCitationPrec.map((r) => r.citationPrecision));
  const hall = avg(rows.map((r) => r.hallucination));
  const absAcc = avg(abstains.map((r) => (r.abstained ? 1 : 0)));

  return {
    ...meta,
    evaluatedCount: rows.length,
    answerableCount: answerable.length,
    abstainCount: abstains.length,
    metrics: {
      legalAccuracyPct: acc !== null ? Number((acc * 100).toFixed(1)) : null,
      retrievalHitPct: ret !== null ? Number((ret * 100).toFixed(1)) : null,
      citationPrecisionPct: cPrec !== null ? Number((cPrec * 100).toFixed(1)) : null,
      hallucinationRatePct: hall !== null ? Number((hall * 100).toFixed(1)) : null,
      meanLatencyMs: computeMean(latencies),
      p95LatencyMs: computeP95(latencies),
      abstentionSuccessPct: absAcc !== null ? Number((absAcc * 100).toFixed(1)) : null,
    },
    samples: rows,
  };
}

function selectStratifiedSample(sampleSize) {
  const target = Math.max(5, Math.min(BENCHMARK_DATASET.length, Number(sampleSize) || 12));
  if (target >= BENCHMARK_DATASET.length) return [...BENCHMARK_DATASET];

  const abstains = BENCHMARK_DATASET.filter((x) => x.shouldAbstain);
  const answerable = BENCHMARK_DATASET.filter((x) => !x.shouldAbstain);

  const abstainTake = Math.max(1, Math.min(abstains.length, Math.round(target * 0.2)));
  const ansTake = target - abstainTake;

  const picked = [];
  const stepA = Math.max(1, Math.floor(answerable.length / ansTake));
  for (let i = 0; i < answerable.length && picked.length < ansTake; i += stepA) {
    picked.push(answerable[i]);
  }
  const stepB = Math.max(1, Math.floor(abstains.length / abstainTake));
  for (let i = 0; i < abstains.length && picked.length < target; i += stepB) {
    picked.push(abstains[i]);
  }
  return picked;
}

/**
 * Runs a REAL A / B / C or multi-model comparison experiment against Groq API.
 * Strictly refuses to run or fabricate scores if GROQ_API_KEY is missing.
 */
export async function runLiveExperiment({
  mode = 'abc', // 'abc' | 'model_compare'
  sampleSize = 10,
  models = [getPrimaryModelId()],
  temperature = 0.1,
  maxTokens = 700,
  topK = 5,
}) {
  if (!isGroqConfigured()) {
    const err = new Error(
      'Canlı LLM deneyi için GROQ_API_KEY gereklidir. Sunucu .env veya Secrets ayarlarına GROQ_API_KEY eklenmeden gerçek deney sonucu üretilmez.'
    );
    err.code = 'MISSING_API_KEY';
    err.status = 503;
    throw err;
  }

  const safeTemp = Math.max(0, Math.min(1, Number(temperature) || 0.1));
  const safeMaxTokens = Math.max(200, Math.min(2000, Number(maxTokens) || 700));
  const safeTopK = Math.max(1, Math.min(8, Number(topK) || 5));
  const sample = selectStratifiedSample(Math.min(30, Number(sampleSize) || 10)); // cap single HTTP run to prevent timeouts
  const safeModels = (Array.isArray(models) ? models : [getPrimaryModelId()]).filter(isAllowedModelId);
  const runModels = safeModels.length > 0 ? safeModels : [getPrimaryModelId()];
  const primaryModel = runModels[0];

  const systemsToRun =
    mode === 'model_compare'
      ? runModels.map((m) => ({
          id: `MODEL:${m}`,
          label: `${m} (RAG ile)`,
          variant: 'C',
          model: m,
          useRag: true,
          promptVersion: PROMPT_VERSIONS.evidenceChain,
        }))
      : [
          {
            id: 'A',
            label: 'Sistem A · Genel Amaçlı LLM',
            variant: 'A',
            model: runModels[1] || 'llama-3.1-8b-instant',
            useRag: false,
            promptVersion: PROMPT_VERSIONS.generalBaseline,
          },
          {
            id: 'B',
            label: `Sistem B · ${primaryModel} (RAG yok)`,
            variant: 'B',
            model: primaryModel,
            useRag: false,
            promptVersion: PROMPT_VERSIONS.noRagBaseline,
          },
          {
            id: 'C',
            label: `Sistem C · ${primaryModel} (RAG ile)`,
            variant: 'C',
            model: primaryModel,
            useRag: true,
            promptVersion: PROMPT_VERSIONS.evidenceChain,
          },
        ];

  const results = [];
  for (const sys of systemsToRun) {
    const rows = [];
    for (const item of sample) {
      const outcome = await runLegalEvidenceChain({
        question: item.question,
        legalDomainId: item.domain === 'genel' ? null : item.domain,
        model: sys.model,
        useRag: sys.useRag,
        temperature: safeTemp,
        maxTokens: safeMaxTokens,
        topK: safeTopK,
        systemVariant: sys.variant,
      });
      rows.push(scoreLlmOutcome(item, outcome));
    }
    results.push(
      summarizeSystemResults(rows, {
        systemId: sys.id,
        label: sys.label,
        modelId: sys.model,
        useRag: sys.useRag,
        promptVersion: sys.promptVersion,
      })
    );
  }

  const record = {
    id: `exp_${Date.now()}`,
    type: mode === 'model_compare' ? 'model_comparison' : 'abc_experiment',
    createdAt: new Date().toISOString(),
    datasetVersion: DATASET_VERSION,
    parameters: {
      sampleSize: sample.length,
      temperature: safeTemp,
      maxTokens: safeMaxTokens,
      topK: safeTopK,
      models: runModels,
    },
    systems: results,
    note: 'Tüm metrikler Groq API üzerinden gerçek çalıştırma ile hesaplanmıştır.',
  };

  const history = loadExperiments();
  saveExperiments([record, ...history]);
  return record;
}
