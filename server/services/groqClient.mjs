import { getGroqBaseUrl, getPrimaryModelId } from '../config/models.mjs';

export class GroqApiError extends Error {
  constructor(message, code, status = 500, retryable = false) {
    super(message);
    this.name = 'GroqApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerVal) {
  if (!headerVal) return null;
  const seconds = Number(headerVal);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(seconds * 1000, 15000);
  }
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) {
    return Math.min(Math.max(0, dateMs - Date.now()), 15000);
  }
  return null;
}

/**
 * Calls Groq's OpenAI-compatible Chat Completions endpoint from the backend ONLY.
 * Features controlled retry with exponential backoff for 429 / transient 5xx responses,
 * strict timeout guards, and zero exposure of API credentials.
 */
export async function callGroqChat({
  messages,
  model = getPrimaryModelId(),
  temperature = 0.1,
  maxTokens = 1200,
  timeoutMs = 30000,
  maxRetries = 3,
}) {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    throw new GroqApiError(
      'GROQ_API_KEY sunucu ortam değişkenlerinde tanımlanmadı. Ayarlar > Secrets veya .env dosyasına GROQ_API_KEY ekleyin.',
      'MISSING_API_KEY',
      503,
      false
    );
  }

  const baseUrl = getGroqBaseUrl();
  const endpoint = `${baseUrl}/chat/completions`;
  const payload = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream: false,
  };

  let lastError = null;
  const overallStart = Date.now();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (response.status === 429 || (response.status >= 500 && response.status <= 504)) {
        const retryAfter = parseRetryAfterMs(response.headers.get('retry-after'));
        let errDetail = '';
        try {
          const j = await response.json();
          errDetail = j?.error?.message || '';
        } catch {
          // ignore non-json error body
        }

        lastError = new GroqApiError(
          errDetail ||
            (response.status === 429
              ? 'Groq API hız sınırına (rate limit) ulaşıldı.'
              : `Groq API geçici sunucu hatası (HTTP ${response.status}).`),
          response.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM_ERROR',
          response.status,
          true
        );

        if (attempt < maxRetries) {
          const backoff = retryAfter ?? Math.min(1200 * Math.pow(2, attempt) + Math.floor(Math.random() * 400), 10000);
          await sleep(backoff);
          continue;
        }
        throw lastError;
      }

      if (!response.ok) {
        let errDetail = '';
        try {
          const j = await response.json();
          errDetail = j?.error?.message || '';
        } catch {
          // ignore non-json error body
        }
        throw new GroqApiError(
          errDetail || `Groq API isteği başarısız oldu (HTTP ${response.status}).`,
          response.status === 401 ? 'INVALID_API_KEY' : 'API_ERROR',
          response.status,
          false
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== 'string') {
        throw new GroqApiError('Groq API beklenmeyen yanıt biçimi döndürdü.', 'INVALID_RESPONSE', 502, false);
      }

      return {
        content: content.trim(),
        model: data?.model || model,
        usage: data?.usage || null,
        latencyMs: Date.now() - overallStart,
        retries: attempt,
      };
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof GroqApiError) {
        if (!err.retryable || attempt >= maxRetries) {
          throw err;
        }
        lastError = err;
        continue;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        lastError = new GroqApiError('Groq API yanıtı zaman aşımına uğradı.', 'TIMEOUT', 504, true);
      } else {
        lastError = new GroqApiError('Groq API ağına ulaşılamadı.', 'NETWORK', 502, true);
      }
      if (attempt < maxRetries) {
        await sleep(Math.min(800 * Math.pow(2, attempt), 6000));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError || new GroqApiError('Groq API çağrısı başarısız oldu.', 'UNKNOWN', 500, false);
}
