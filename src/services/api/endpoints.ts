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
