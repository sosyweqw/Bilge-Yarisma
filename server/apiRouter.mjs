import {
  getPrimaryModelId,
  getPublicModelConfig,
  isAllowedModelId,
  isGroqConfigured,
} from './config/models.mjs';
import { getLegislationStats, LEGISLATION_DOCS } from './rag/legislationDb.mjs';
import { searchLegislation } from './rag/searchEngine.mjs';
import { runLegalEvidenceChain } from './services/legalEvidenceChain.mjs';
import { GroqApiError } from './services/groqClient.mjs';
import {
  getChatHistoryForUser,
  getUserFromRequest,
  loginUser,
  logoutRequest,
  registerUser,
  requireAuthUser,
  saveChatExchange,
} from './services/authService.mjs';
import {
  analyzeContractServer,
  calculateRentIncreaseServer,
  generateDocumentServer,
} from './services/domainServices.mjs';
import { BENCHMARK_DATASET, getDatasetSummary } from './lab/dataset.mjs';
import {
  deleteExperimentById,
  loadExperiments,
  runLiveExperiment,
  runRetrievalBenchmark,
} from './lab/experimentRunner.mjs';

const DEFAULT_MAX_BODY_BYTES = 256 * 1024;
const CONTRACT_MAX_BODY_BYTES = 8 * 1024 * 1024; // Supports 5 MB PDF encoded in base64
const rateBuckets = new Map();

export function getCorsHeaders(req) {
  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin.trim() : '';
  if (!origin) return {};

  const configured = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const isProd = process.env.NODE_ENV === 'production';
  const normalizedOrigin = origin.replace(/\/+$/, '');
  const isLocalDevOrigin =
    !isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalizedOrigin);

  if (configured.includes(normalizedOrigin) || isLocalDevOrigin) {
    return {
      'Access-Control-Allow-Origin': normalizedOrigin,
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    };
  }
  return {};
}

function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || [];
  const fresh = bucket.filter((ts) => now - ts < windowMs);
  if (fresh.length >= maxRequests) {
    rateBuckets.set(key, fresh);
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - fresh[0])) / 1000)) };
  }
  fresh.push(now);
  rateBuckets.set(key, fresh);
  return { allowed: true, retryAfterSec: 0 };
}

function sendJson(res, status, data, extraHeaders = {}, corsHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...corsHeaders,
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = DEFAULT_MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('İstek gövdesi izin verilen sınırı aşıyor.'), { status: 413, code: 'PAYLOAD_TOO_LARGE' }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('Geçersiz JSON gövdesi.'), { status: 400, code: 'INVALID_JSON' }));
      }
    });
    req.on('error', () => reject(Object.assign(new Error('İstek okunamadı.'), { status: 400, code: 'READ_ERROR' })));
  });
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'local';
}

export async function handleApiRequest(req, res, pathname, urlObj) {
  const method = req.method || 'GET';
  const ip = getClientIp(req);
  const corsHeaders = getCorsHeaders(req);
  const reply = (status, data, extra = {}) => sendJson(res, status, data, extra, corsHeaders);

  try {
    // 1. Health & status (never exposes secrets)
    if (pathname === '/api/v1/health' && method === 'GET') {
      const legStats = getLegislationStats();
      const dsSummary = getDatasetSummary();
      reply(200, {
        status: 'ok',
        service: 'KiraBilge 2.0 Groq + RAG API',
        version: '2.0.0',
        provider: 'groq',
        model: getPrimaryModelId(),
        groqConfigured: isGroqConfigured(),
        legislation: {
          version: legStats.version,
          activeDocs: legStats.activeDocs,
          historicalDocs: legStats.historicalDocs,
        },
        benchmark: {
          version: dsSummary.version,
          totalQuestions: dsSummary.totalQuestions,
        },
        timestamp: new Date().toISOString(),
      });
      return true;
    }

    // 2. Centralized model registry
    if (pathname === '/api/v1/models' && method === 'GET') {
      reply(200, getPublicModelConfig());
      return true;
    }

    // 3. Legislation DB overview & browser
    if (pathname === '/api/v1/rag/legislation' && method === 'GET') {
      const category = (urlObj.searchParams.get('category') || '').trim();
      const includeHistorical = urlObj.searchParams.get('include_historical') === 'true';
      const docs = LEGISLATION_DOCS.filter((d) => {
        if (category && d.category !== category) return false;
        if (!includeHistorical && !d.isLatest) return false;
        return true;
      });
      reply(200, {
        stats: getLegislationStats(),
        docs,
      });
      return true;
    }

    // 4. Multi-mode RAG search (Keyword / Semantic / Hybrid / Rerank)
    if (pathname === '/api/v1/rag/search' && method === 'GET') {
      const query = (urlObj.searchParams.get('q') || '').trim();
      if (!query || query.length > 500) {
        reply(400, { detail: 'Geçerli bir arama sorgusu girin (1-500 karakter).' });
        return true;
      }
      const mode = (urlObj.searchParams.get('mode') || 'rerank').trim();
      const includeHistorical = urlObj.searchParams.get('include_historical') === 'true';
      const domain = (urlObj.searchParams.get('domain') || '').trim() || null;
      const topK = Math.max(1, Math.min(15, Number(urlObj.searchParams.get('top_k')) || 5));

      const result = searchLegislation({ query, mode, topK, includeHistorical, domain });
      reply(200, result);
      return true;
    }

    // 5. Authentication endpoints (scrypt + hashed opaque Bearer tokens)
    if (pathname === '/api/v1/auth/register' && method === 'POST') {
      const limit = checkRateLimit(`auth:${ip}`, 10, 60_000);
      if (!limit.allowed) {
        reply(429, { detail: 'Çok fazla kayıt denemesi. Lütfen kısa süre sonra tekrar deneyin.', code: 'RATE_LIMIT' }, { 'Retry-After': String(limit.retryAfterSec) });
        return true;
      }
      const body = await readJsonBody(req);
      const result = registerUser(body);
      reply(201, result);
      return true;
    }

    if (pathname === '/api/v1/auth/login' && method === 'POST') {
      const limit = checkRateLimit(`auth:${ip}`, 12, 60_000);
      if (!limit.allowed) {
        reply(429, { detail: 'Çok fazla giriş denemesi. Lütfen kısa süre sonra tekrar deneyin.', code: 'RATE_LIMIT' }, { 'Retry-After': String(limit.retryAfterSec) });
        return true;
      }
      const body = await readJsonBody(req);
      const result = loginUser(body);
      reply(200, result);
      return true;
    }

    if (pathname === '/api/v1/auth/logout' && method === 'POST') {
      const result = logoutRequest(req);
      reply(200, result);
      return true;
    }

    if (pathname === '/api/v1/auth/me' && method === 'GET') {
      const user = requireAuthUser(req);
      reply(200, { user });
      return true;
    }

    // 6. Main chat endpoint (7-step Hukuki Kanıt Zinciri + Groq Llama 3.3 70B)
    if (pathname === '/api/v1/chat' && method === 'POST') {
      const limit = checkRateLimit(`chat:${ip}`, 25, 60_000);
      if (!limit.allowed) {
        reply(
          429,
          { detail: 'Çok fazla istek gönderildi. Lütfen kısa süre sonra tekrar deneyin.', code: 'RATE_LIMIT' },
          { 'Retry-After': String(limit.retryAfterSec) }
        );
        return true;
      }

      const body = await readJsonBody(req);
      const question = typeof body.question === 'string' ? body.question.trim() : '';
      if (!question || question.length > 2000) {
        reply(400, { detail: 'Soru 1 ile 2000 karakter arasında olmalıdır.' });
        return true;
      }

      const model =
        typeof body.model === 'string' && isAllowedModelId(body.model)
          ? body.model.trim()
          : getPrimaryModelId();
      const useRag = body.use_rag !== false;
      const legalDomainId =
        typeof body.user_context?.legal_domain === 'string' ? body.user_context.legal_domain : null;
      const systemVariant =
        body.system_variant === 'A' || body.system_variant === 'B' ? body.system_variant : 'C';

      const outcome = await runLegalEvidenceChain({
        question,
        legalDomainId,
        model,
        useRag,
        temperature: 0.1,
        maxTokens: 1200,
        topK: 5,
        systemVariant,
      });

      const conversationId =
        typeof body.conversation_id === 'string' && body.conversation_id.trim()
          ? body.conversation_id.trim().slice(0, 80)
          : `c_${Date.now()}`;
      const messageId = `a_${Date.now()}`;
      const createdAt = new Date().toISOString();

      const authUser = getUserFromRequest(req);
      if (authUser) {
        saveChatExchange(
          authUser.id,
          conversationId,
          { id: `u_${Date.now()}`, role: 'user', content: question, createdAt },
          {
            id: messageId,
            role: 'assistant',
            content: outcome.answer,
            createdAt,
            domainId: legalDomainId,
            citations: outcome.citations,
            confidence: outcome.reliability.level,
            confidenceReason: outcome.reliability.sourceSufficiency.detail,
            evidenceChain: outcome.evidenceChain,
            reliability: outcome.reliability,
            modelUsed: outcome.modelUsed,
            promptVersion: outcome.promptVersion,
            latencyMs: outcome.latencyMs,
            abstained: outcome.abstained,
            followUpQuestions: outcome.followUpQuestions,
            isOutOfScope: outcome.isOutOfScope,
          }
        );
      }

      reply(200, {
        conversation_id: conversationId,
        message_id: messageId,
        answer: outcome.answer,
        confidence: outcome.reliability.level,
        confidence_reason: outcome.reliability.sourceSufficiency.detail,
        is_out_of_scope: outcome.isOutOfScope,
        abstained: outcome.abstained,
        citations: outcome.citations,
        evidence_chain: outcome.evidenceChain,
        reliability: outcome.reliability,
        model_used: outcome.modelUsed,
        prompt_version: outcome.promptVersion,
        latency_ms: outcome.latencyMs,
        follow_up_questions: outcome.followUpQuestions,
        disclaimer:
          'KiraBilge bir avukat değildir; bu yanıt genel bilgilendirme amaçlıdır ve hukuki tavsiye niteliği taşımaz.',
        created_at: createdAt,
      });
      return true;
    }

    // 7. Authenticated chat history
    if (pathname === '/api/v1/chat/history' && method === 'GET') {
      const user = requireAuthUser(req);
      reply(200, getChatHistoryForUser(user.id));
      return true;
    }

    // 8. Contract Analysis (PDF/TXT/text + PII masking + RAG + Groq; zero file retention)
    if (pathname === '/api/v1/contracts/analyze' && method === 'POST') {
      const limit = checkRateLimit(`contract:${ip}`, 10, 60_000);
      if (!limit.allowed) {
        reply(429, { detail: 'Çok fazla sözleşme analizi isteği. Lütfen biraz bekleyin.', code: 'RATE_LIMIT' }, { 'Retry-After': String(limit.retryAfterSec) });
        return true;
      }
      const body = await readJsonBody(req, CONTRACT_MAX_BODY_BYTES);
      const result = await analyzeContractServer(body);
      reply(200, result);
      return true;
    }

    // 9. Deterministic Rent Increase Calculator (TBK m. 344)
    if (pathname === '/api/v1/calculator/rent-increase' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = calculateRentIncreaseServer(body);
      reply(200, result);
      return true;
    }

    // 10. Official Draft Document Generator
    if (pathname === '/api/v1/documents/generate' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = await generateDocumentServer(body);
      reply(200, result);
      return true;
    }

    // 11. Benchmark dataset metadata & paginated view
    if (pathname === '/api/v1/lab/dataset' && method === 'GET') {
      const category = (urlObj.searchParams.get('category') || '').trim();
      const onlyAbstain = urlObj.searchParams.get('abstain') === 'true';
      const offset = Math.max(0, Number(urlObj.searchParams.get('offset')) || 0);
      const limit = Math.max(1, Math.min(100, Number(urlObj.searchParams.get('limit')) || 40));

      const filtered = BENCHMARK_DATASET.filter((item) => {
        if (category && item.category !== category) return false;
        if (onlyAbstain && !item.shouldAbstain) return false;
        return true;
      });

      reply(200, {
        summary: getDatasetSummary(),
        totalFiltered: filtered.length,
        offset,
        limit,
        items: filtered.slice(offset, offset + limit),
      });
      return true;
    }

    // 12. Persisted real experiment runs
    if (pathname === '/api/v1/lab/experiments' && method === 'GET') {
      reply(200, {
        experiments: loadExperiments(),
        groqConfigured: isGroqConfigured(),
      });
      return true;
    }

    // 13. Delete saved experiment run
    const delMatch = pathname.match(/^\/api\/v1\/lab\/experiments\/([a-zA-Z0-9_-]+)$/);
    if (delMatch && method === 'DELETE') {
      const ok = deleteExperimentById(delMatch[1]);
      if (!ok) {
        reply(404, { detail: 'Deney kaydı bulunamadı.' });
        return true;
      }
      reply(200, { deleted: true, id: delMatch[1] });
      return true;
    }

    // 14. Run real benchmark / A-B-C / model comparison
    if (pathname === '/api/v1/lab/run' && method === 'POST') {
      const limit = checkRateLimit(`lab:${ip}`, 6, 60_000);
      if (!limit.allowed) {
        reply(
          429,
          { detail: 'Deney çalıştırma hız sınırına ulaşıldı. Lütfen biraz bekleyin.', code: 'RATE_LIMIT' },
          { 'Retry-After': String(limit.retryAfterSec) }
        );
        return true;
      }

      const body = await readJsonBody(req);
      const mode = typeof body.mode === 'string' ? body.mode : 'rag_only';

      if (mode === 'rag_only') {
        const record = runRetrievalBenchmark({
          sampleSize: Number(body.sampleSize) || 210,
          topK: Number(body.topK) || 5,
        });
        reply(200, record);
        return true;
      }

      if (mode === 'abc' || mode === 'model_compare') {
        const record = await runLiveExperiment({
          mode,
          sampleSize: Number(body.sampleSize) || 10,
          models: Array.isArray(body.models) ? body.models : [getPrimaryModelId()],
          temperature: body.temperature,
          maxTokens: body.maxTokens,
          topK: body.topK,
        });
        reply(200, record);
        return true;
      }

      reply(400, { detail: 'Geçersiz deney modu. (rag_only | abc | model_compare)' });
      return true;
    }

    // Unknown /api route
    reply(404, { detail: `API uç noktası bulunamadı: ${pathname}` });
    return true;
  } catch (err) {
    if (err instanceof GroqApiError) {
      reply(err.status || 502, {
        detail: err.message,
        code: err.code,
      });
      return true;
    }
    const status = typeof err?.status === 'number' ? err.status : 500;
    const code = typeof err?.code === 'string' ? err.code : 'INTERNAL_ERROR';
    reply(status, {
      detail: err instanceof Error ? err.message : 'Sunucu hatası oluştu.',
      code,
    });
    return true;
  }
}
