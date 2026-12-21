import {
  AssistantMessage,
  ContractAnalysisResult,
  DocumentTemplateId,
  LegalCitation,
  RentCalculationInput,
  RentCalculationResult,
  UserRole,
} from '@/types';

/**
 * Backend API request & response schemas for KiraBilge 2.0 (Groq + Hybrid RAG + Research Lab).
 * API keys are strictly server-side and never included in client schemas.
 */

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  provider?: string;
  model?: string;
  groqConfigured?: boolean;
  legislation?: {
    version: string;
    activeDocs: number;
    historicalDocs: number;
  };
  benchmark?: {
    version: string;
    totalQuestions: number;
  };
  timestamp: string;
}

export interface ChatRequestSchema {
  question: string;
  conversation_id?: string;
  user_context?: {
    role?: UserRole;
    city?: string;
    legal_domain?: string;
    contract_start_date?: string;
    current_rent?: number;
  };
  stream?: boolean;
}

export interface ChatResponseSchema {
  conversation_id: string;
  message_id: string;
  answer: string;
  confidence: 'yuksek' | 'orta' | 'dusuk';
  confidence_reason: string;
  is_out_of_scope: boolean;
  abstained?: boolean;
  citations: LegalCitation[];
  evidence_chain?: import('@/types').EvidenceChainStep[];
  reliability?: import('@/types').ReliabilityAssessment;
  model_used?: string;
  prompt_version?: string;
  latency_ms?: number;
  follow_up_questions: string[];
  disclaimer: string;
  created_at: string;
}

export interface ChatHistoryResponseSchema {
  conversations: Array<{
    id: string;
    title: string;
    updated_at: string;
    messages: AssistantMessage[];
  }>;
}

export interface ContractAnalyzeRequestSchema {
  text?: string;
  file_name?: string;
  source_type: 'text' | 'pdf' | 'image';
  mime_type?: string;
  file_base64?: string;
  consent_accepted: boolean;
  pii_already_masked: boolean;
}

export interface ContractAnalyzeResponseSchema extends Omit<ContractAnalysisResult, 'isMockData'> {}

export interface RentCalculateRequestSchema extends RentCalculationInput {}

export interface RentCalculateResponseSchema extends Omit<RentCalculationResult, 'isMockData'> {}

export interface DocumentGenerateRequestSchema {
  template_id: DocumentTemplateId;
  fields: Record<string, string>;
  tone?: 'resmi' | 'sade';
  use_llm_polish?: boolean;
}

export interface DocumentGenerateResponseSchema {
  id: string;
  template_id: DocumentTemplateId;
  title: string;
  content: string;
  is_draft: true;
  disclaimer: string;
  created_at: string;
}

export interface AuthRegisterRequestSchema {
  email: string;
  phone: string;
  password: string;
  password_confirm: string;
}

export interface AuthLoginRequestSchema {
  identifier: string; // email or Turkish phone number
  password: string;
}

export interface AuthResponseSchema {
  access_token: string;
  token_type: 'bearer';
  user: {
    id: string;
    email: string;
    phone: string;
    created_at: string;
  };
}

export const EXPECTED_ENDPOINTS = {
  health: '/api/v1/health',
  models: '/api/v1/models',
  chat: '/api/v1/chat',
  chatHistory: '/api/v1/chat/history',
  ragSearch: '/api/v1/rag/search',
  ragLegislation: '/api/v1/rag/legislation',
  labDataset: '/api/v1/lab/dataset',
  labExperiments: '/api/v1/lab/experiments',
  labRun: '/api/v1/lab/run',
  analyzeContract: '/api/v1/contracts/analyze',
  calculateRent: '/api/v1/calculator/rent-increase',
  generateDocument: '/api/v1/documents/generate',
  authRegister: '/api/v1/auth/register',
  authLogin: '/api/v1/auth/login',
  authLogout: '/api/v1/auth/logout',
  authMe: '/api/v1/auth/me',
} as const;
