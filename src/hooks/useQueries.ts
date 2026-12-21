import { useMutation } from '@tanstack/react-query';
import {
  analyzeContract,
  calculateRentIncrease,
  checkBackendHealth,
  generateDocumentDraft,
  sendChatMessage,
} from '@/services/api';
import {
  ChatRequestSchema,
  ContractAnalyzeRequestSchema,
  DocumentGenerateRequestSchema,
  RentCalculateRequestSchema,
} from '@/services/api/schemas';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';

function getApiConfig() {
  const { apiBaseUrl, mockMode } = useAppStore.getState();
  const { token } = useAuthStore.getState();
  return { baseUrl: apiBaseUrl, mockMode, token };
}

export function useHealthCheckMutation() {
  const setBackendStatus = useAppStore((s) => s.setBackendStatus);
  return useMutation({
    mutationFn: async () => {
      const config = getApiConfig();
      const started = Date.now();
      setBackendStatus({ state: 'checking', message: 'Bağlantı kontrol ediliyor...' });
      try {
        const res = await checkBackendHealth(config);
        const latencyMs = Date.now() - started;
        setBackendStatus({
          state: config.mockMode ? 'mock' : res.groqConfigured === false ? 'error' : 'connected',
          message: config.mockMode
            ? 'Örnek Mod etkin (canlı Groq bağlantısı değildir)'
            : res.groqConfigured === false
            ? 'Sunucu çalışıyor ancak GROQ_API_KEY eksik'
            : `${res.service} · ${res.model ?? 'llama-3.3-70b-versatile'}`,
          latencyMs,
          version: res.version,
          checkedAt: new Date().toISOString(),
        });
        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Bağlantı kurulamadı.';
        setBackendStatus({
          state: 'error',
          message: msg,
          checkedAt: new Date().toISOString(),
        });
        throw err;
      }
    },
  });
}

export function useChatMutation() {
  return useMutation({
    mutationFn: (payload: ChatRequestSchema) => sendChatMessage(getApiConfig(), payload),
  });
}

export function useContractAnalysisMutation() {
  return useMutation({
    mutationFn: (payload: ContractAnalyzeRequestSchema) => analyzeContract(getApiConfig(), payload),
  });
}

export function useRentCalculationMutation() {
  return useMutation({
    mutationFn: (payload: RentCalculateRequestSchema) =>
      calculateRentIncrease(getApiConfig(), payload),
  });
}

export function useDocumentDraftMutation() {
  return useMutation({
    mutationFn: (payload: DocumentGenerateRequestSchema) =>
      generateDocumentDraft(getApiConfig(), payload),
  });
}
