import { Platform } from 'react-native';

export class ApiClientError extends Error {
  status?: number;
  code: 'UNCONFIGURED' | 'INSECURE_URL' | 'NETWORK' | 'TIMEOUT' | 'HTTP_ERROR' | 'INVALID_RESPONSE';

  constructor(
    message: string,
    code: ApiClientError['code'],
    status?: number
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

export interface ApiRequestOptions {
  baseUrl: string;
  path: string;
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  timeoutMs?: number;
  token?: string | null;
  signal?: AbortSignal;
}

export function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

export function isInsecureProductionUrl(url: string): boolean {
  const normalized = normalizeBaseUrl(url).toLowerCase();
  if (!normalized.startsWith('http://')) return false;
  const isLocal =
    normalized.startsWith('http://localhost') ||
    normalized.startsWith('http://127.0.0.1') ||
    normalized.startsWith('http://10.') ||
    normalized.startsWith('http://192.168.');
  return !isLocal;
}

export async function apiRequest<T>(options: ApiRequestOptions): Promise<T> {
  const rawBase = normalizeBaseUrl(options.baseUrl);
  const useSameOrigin = !rawBase && Platform.OS === 'web';
  if (!rawBase && !useSameOrigin) {
    throw new ApiClientError(
      'Backend API adresi henüz yapılandırılmadı. Ayarlar ekranından API_BASE_URL girin veya Örnek Mod’u açın.',
      'UNCONFIGURED'
    );
  }

  if (rawBase && !__DEV__ && isInsecureProductionUrl(rawBase)) {
    throw new ApiClientError(
      'Güvenlik nedeniyle canlı ortamda HTTPS bağlantısı kullanılmalıdır.',
      'INSECURE_URL'
    );
  }
  const baseUrl = useSameOrigin ? '' : rawBase;

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 20000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const forwardAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timer);
      throw new ApiClientError('İstek iptal edildi.', 'NETWORK');
    }
    options.signal.addEventListener('abort', forwardAbort);
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  try {
    const response = await fetch(`${baseUrl}${options.path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = '';
      try {
        const errBody = await response.json();
        detail = errBody?.detail || errBody?.message || '';
      } catch {
        // Non-JSON error response
      }
      throw new ApiClientError(
        detail || `Sunucu hatası oluştu (HTTP ${response.status}).`,
        'HTTP_ERROR',
        response.status
      );
    }

    const data = (await response.json()) as T;
    return data;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError(
        'Sunucudan yanıt alınamadı (zaman aşımı). Bağlantınızı ve backend adresinizi kontrol edin.',
        'TIMEOUT'
      );
    }
    throw new ApiClientError(
      'Backend sunucusuna ulaşılamadı. Ağ bağlantısını veya API_BASE_URL ayarını kontrol edin.',
      'NETWORK'
    );
  } finally {
    clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', forwardAbort);
    }
  }
}
