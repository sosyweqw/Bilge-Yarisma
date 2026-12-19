export type ConfidenceLevel = 'yuksek' | 'orta' | 'dusuk';
export type RiskLevel = 'yuksek' | 'orta' | 'dusuk' | 'bilgi';
export type UserRole = 'kiraci' | 'ev_sahibi' | 'sozlesme_oncesi';
export type LegalDomainId =
  | 'anayasa'
  | 'ceza'
  | 'medeni'
  | 'borclar'
  | 'is'
  | 'ticaret'
  | 'idare'
  | 'vergi'
  | 'tuketici'
  | 'aile'
  | 'miras'
  | 'kira'
  | 'fikri'
  | 'bilisim'
  | 'icra';

export type DocumentTemplateId =
  | 'depozito_iade'
  | 'kira_artis_itiraz'
  | 'tamirat_bildirim'
  | 'tespit_on_ihtar';

export interface LegalCitation {
  article: string;
  law: string;
  title: string;
  excerpt: string;
  sourceUrl?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  domainId?: LegalDomainId | null;
  citations?: LegalCitation[];
  confidence?: ConfidenceLevel;
  confidenceReason?: string;
  followUpQuestions?: string[];
  isOutOfScope?: boolean;
  isMockResponse?: boolean;
  error?: string;
}

export interface SavedAnswerRecord {
  id: string;
  conversationId: string;
  messageId: string;
  question: string;
  answer: string;
  domainId?: LegalDomainId | null;
  citations?: LegalCitation[];
  createdAt: string;
}

export interface ConversationThread {
  id: string;
  title: string;
  updatedAt: string;
  domainId?: LegalDomainId | null;
  messages: AssistantMessage[];
}

export interface PiiMaskSummary {
  tcKimlik: number;
  iban: number;
  phone: number;
  email: number;
  address: number;
  total: number;
}

export interface ContractRiskClause {
  id: string;
  clauseNumber: string;
  clauseText: string;
  riskLevel: RiskLevel;
  issueTitle: string;
  explanation: string;
  legalBasis: string;
  recommendation: string;
}

export interface ContractAnalysisResult {
  id: string;
  createdAt: string;
  fileName: string;
  sourceType: 'text' | 'pdf' | 'image';
  summary: string;
  extractedClauseCount: number;
  risks: ContractRiskClause[];
  warnings: string[];
  piiSummary: PiiMaskSummary;
  isMockData: boolean;
}

export interface RentCalculationInput {
  currentRent: number;
  contractStartDate: string; // YYYY-MM-DD
  increaseDate: string; // YYYY-MM-DD
  manualTufeRate?: number; // % 12-month avg override
  proposedRent?: number; // optional landlord offer
}

export interface RentCalculationResult {
  id: string;
  createdAt: string;
  currentRent: number;
  contractStartDate: string;
  increaseDate: string;
  appliedLimitPercent: number;
  maxIncreaseAmount: number;
  maxLegalRent: number;
  ruleApplied: string;
  officialDataSource: string;
  dataReferenceDate: string;
  isFiveYearEligible: boolean;
  proposedRent?: number;
  proposedPercent?: number;
  differenceFromLegal?: number;
  isProposalAboveLimit?: boolean;
  breakdown: string[];
  disclaimer: string;
  isMockData: boolean;
}

export interface GeneratedDocumentRecord {
  id: string;
  createdAt: string;
  templateId: DocumentTemplateId;
  title: string;
  content: string;
  isMockData: boolean;
}

export interface BackendHealthStatus {
  state: 'connected' | 'mock' | 'error' | 'unconfigured' | 'checking';
  message: string;
  latencyMs?: number;
  checkedAt?: string;
  version?: string;
}

export type HistoryItemKind = 'all' | 'assistant' | 'saved' | 'contract' | 'calculator' | 'document';

export interface AuthUser {
  id: string;
  email: string;
  phone: string;
  createdAt: string;
  isLocalAccount: boolean;
}
