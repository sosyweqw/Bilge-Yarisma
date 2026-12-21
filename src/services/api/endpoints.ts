import { apiRequest } from '@/services/api/client';
import {
  ChatHistoryResponseSchema,
  ChatRequestSchema,
  ChatResponseSchema,
  ContractAnalyzeRequestSchema,
  ContractAnalyzeResponseSchema,
  DocumentGenerateRequestSchema,
  DocumentGenerateResponseSchema,
  EXPECTED_ENDPOINTS,
  HealthCheckResponse,
  RentCalculateRequestSchema,
  RentCalculateResponseSchema,
} from '@/services/api/schemas';
import {
  mockAnalyzeContract,
  mockCalculateRent,
  mockChatRequest,
  mockGenerateDocument,
  mockHealthCheck,
} from '@/services/api/mockAdapter';

export interface ApiClientConfig {
  baseUrl: string;
  mockMode: boolean;
  token?: string | null;
}

export async function checkBackendHealth(config: ApiClientConfig): Promise<HealthCheckResponse> {
  if (config.mockMode) {
    return mockHealthCheck();
  }
  return apiRequest<HealthCheckResponse>({
    baseUrl: config.baseUrl,
    path: EXPECTED_ENDPOINTS.health,
    method: 'GET',
    token: config.token,
    timeoutMs: 8000,
  });
}

export async function sendChatMessage(
  config: ApiClientConfig,
  payload: ChatRequestSchema
): Promise<{ data: ChatResponseSchema; isMockData: boolean }> {
  if (config.mockMode) {
    const data = await mockChatRequest(payload);
    return { data, isMockData: true };
  }
  const data = await apiRequest<ChatResponseSchema>({
    baseUrl: config.baseUrl,
    path: EXPECTED_ENDPOINTS.chat,
    method: 'POST',
    body: { ...payload, stream: false },
    token: config.token,
    timeoutMs: 35000,
  });
  return { data, isMockData: false };
}

export async function fetchChatHistory(
  config: ApiClientConfig
): Promise<ChatHistoryResponseSchema> {
  if (config.mockMode) {
    return { conversations: [] };
  }
  return apiRequest<ChatHistoryResponseSchema>({
    baseUrl: config.baseUrl,
    path: EXPECTED_ENDPOINTS.chatHistory,
    method: 'GET',
    token: config.token,
  });
}

export async function analyzeContract(
  config: ApiClientConfig,
  payload: ContractAnalyzeRequestSchema
): Promise<{ data: ContractAnalyzeResponseSchema; isMockData: boolean }> {
  if (config.mockMode) {
    const data = await mockAnalyzeContract(payload);
    return { data, isMockData: true };
  }
  const data = await apiRequest<ContractAnalyzeResponseSchema>({
    baseUrl: config.baseUrl,
    path: EXPECTED_ENDPOINTS.analyzeContract,
    method: 'POST',
    body: payload,
    token: config.token,
    timeoutMs: 45000,
  });
  return { data, isMockData: false };
}

export async function calculateRentIncrease(
  config: ApiClientConfig,
  payload: RentCalculateRequestSchema
): Promise<{ data: RentCalculateResponseSchema; isMockData: boolean }> {
  if (config.mockMode) {
    const data = await mockCalculateRent(payload);
    return { data, isMockData: true };
  }
  const data = await apiRequest<RentCalculateResponseSchema>({
    baseUrl: config.baseUrl,
    path: EXPECTED_ENDPOINTS.calculateRent,
    method: 'POST',
    body: payload,
    token: config.token,
    timeoutMs: 15000,
  });
  return { data, isMockData: false };
}

export async function generateDocumentDraft(
  config: ApiClientConfig,
  payload: DocumentGenerateRequestSchema
): Promise<{ data: DocumentGenerateResponseSchema; isMockData: boolean }> {
  if (config.mockMode) {
    const data = await mockGenerateDocument(payload);
    return { data, isMockData: true };
  }
  const data = await apiRequest<DocumentGenerateResponseSchema>({
    baseUrl: config.baseUrl,
    path: EXPECTED_ENDPOINTS.generateDocument,
    method: 'POST',
    body: payload,
    token: config.token,
    timeoutMs: 25000,
  });
  return { data, isMockData: false };
}

export async function fetchModelsConfig(baseUrl = '') {
  return apiRequest<{
    provider: string;
    baseUrl: string;
    primaryModel: string;
    configured: boolean;
    promptVersions: Record<string, string>;
    datasetVersion: string;
    models: Array<{
      id: string;
      label: string;
      provider: string;
      role: string;
      description: string;
      contextWindow: number;
      defaultTemperature: number;
      defaultMaxTokens: number;
    }>;
  }>({
    baseUrl,
    path: EXPECTED_ENDPOINTS.models,
    method: 'GET',
    timeoutMs: 8000,
  });
}

export async function searchRagApi(
  baseUrl: string,
  params: { query: string; mode: string; includeHistorical?: boolean; domain?: string; topK?: number }
) {
  const sp = new URLSearchParams();
  sp.set('q', params.query);
  sp.set('mode', params.mode);
  if (params.includeHistorical) sp.set('include_historical', 'true');
  if (params.domain) sp.set('domain', params.domain);
  if (params.topK) sp.set('top_k', String(params.topK));
  return apiRequest<{
    query: string;
    mode: string;
    includeHistorical: boolean;
    latencyMs: number;
    totalCandidates: number;
    results: Array<{
      doc: {
        id: string;
        category: string;
        lawCode: string;
        lawName: string;
        articleNumber: string;
        title: string;
        text: string;
        effectiveStatus: string;
        version: number;
        isLatest: boolean;
        updatedAt: string;
        sourceUrl: string;
      };
      score: number;
      breakdown: { keyword: number; semantic: number; hybrid: number; rerank: number };
    }>;
  }>({
    baseUrl,
    path: `${EXPECTED_ENDPOINTS.ragSearch}?${sp.toString()}`,
    method: 'GET',
    timeoutMs: 10000,
  });
}

export async function fetchLegislationApi(baseUrl: string, includeHistorical = true) {
  return apiRequest<{
    stats: {
      version: string;
      totalDocs: number;
      activeDocs: number;
      historicalDocs: number;
      categories: Array<{ id: string; code: string; name: string; count: number; url: string }>;
    };
    docs: Array<{
      id: string;
      category: string;
      lawCode: string;
      lawName: string;
      articleNumber: string;
      title: string;
      text: string;
      effectiveStatus: string;
      version: number;
      isLatest: boolean;
      updatedAt: string;
      sourceUrl: string;
    }>;
  }>({
    baseUrl,
    path: `${EXPECTED_ENDPOINTS.ragLegislation}?include_historical=${includeHistorical ? 'true' : 'false'}`,
    method: 'GET',
    timeoutMs: 10000,
  });
}

export async function fetchLabDatasetApi(
  baseUrl: string,
  params?: { category?: string; abstain?: boolean; offset?: number; limit?: number }
) {
  const sp = new URLSearchParams();
  if (params?.category) sp.set('category', params.category);
  if (params?.abstain) sp.set('abstain', 'true');
  sp.set('offset', String(params?.offset ?? 0));
  sp.set('limit', String(params?.limit ?? 40));
  return apiRequest<{
    summary: {
      version: string;
      totalQuestions: number;
      answerableCount: number;
      abstainCount: number;
      piiFree: boolean;
      byCategory: Record<string, number>;
      byDomain: Record<string, number>;
    };
    totalFiltered: number;
    items: Array<{
      id: string;
      version: string;
      domain: string;
      category: string;
      difficulty: string;
      question: string;
      expectedArticles: string[];
      shouldAbstain: boolean;
    }>;
  }>({
    baseUrl,
    path: `${EXPECTED_ENDPOINTS.labDataset}?${sp.toString()}`,
    method: 'GET',
    timeoutMs: 10000,
  });
}

export async function fetchLabExperimentsApi(baseUrl: string) {
  return apiRequest<{
    experiments: Array<Record<string, unknown>>;
    groqConfigured: boolean;
  }>({
    baseUrl,
    path: EXPECTED_ENDPOINTS.labExperiments,
    method: 'GET',
    timeoutMs: 10000,
  });
}

export async function runLabExperimentApi(
  baseUrl: string,
  body: {
    mode: 'rag_only' | 'abc' | 'model_compare';
    sampleSize?: number;
    topK?: number;
    models?: string[];
    temperature?: number;
    maxTokens?: number;
  }
) {
  return apiRequest<Record<string, unknown>>({
    baseUrl,
    path: EXPECTED_ENDPOINTS.labRun,
    method: 'POST',
    body,
    timeoutMs: 120000,
  });
}

export async function deleteLabExperimentApi(baseUrl: string, id: string) {
  return apiRequest<{ deleted: boolean; id: string }>({
    baseUrl,
    path: `${EXPECTED_ENDPOINTS.labExperiments}/${encodeURIComponent(id)}`,
    method: 'DELETE',
    timeoutMs: 8000,
  });
}

