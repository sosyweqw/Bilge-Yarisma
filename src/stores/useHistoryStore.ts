import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AssistantMessage,
  ContractAnalysisResult,
  ConversationThread,
  GeneratedDocumentRecord,
  LegalDomainId,
  RentCalculationResult,
  SavedAnswerRecord,
} from '@/types';
import { createId } from '@/utils/formatters';

const HISTORY_KEY = 'kirabilge_history_v1';

interface PersistedHistory {
  conversations: ConversationThread[];
  contractAnalyses: ContractAnalysisResult[];
  calculations: RentCalculationResult[];
  documents: GeneratedDocumentRecord[];
  savedAnswers?: SavedAnswerRecord[];
}

interface HistoryState {
  hydrated: boolean;
  conversations: ConversationThread[];
  contractAnalyses: ContractAnalysisResult[];
  calculations: RentCalculationResult[];
  documents: GeneratedDocumentRecord[];
  savedAnswers: SavedAnswerRecord[];
  activeConversationId: string | null;

  hydrate: () => Promise<void>;
  startNewConversation: (domainId?: LegalDomainId | null) => string;
  setActiveConversation: (id: string | null) => void;
  appendMessage: (
    conversationId: string,
    message: AssistantMessage,
    initialTitle?: string,
    domainId?: LegalDomainId | null
  ) => void;
  replaceLastAssistantError: (conversationId: string, errorText: string) => void;
  deleteConversation: (id: string) => void;
  restoreConversation: (thread: ConversationThread) => void;
  toggleSaveAnswer: (record: Omit<SavedAnswerRecord, 'id' | 'createdAt'>) => boolean;
  deleteSavedAnswer: (id: string) => void;
  restoreSavedAnswer: (record: SavedAnswerRecord) => void;
  addContractAnalysis: (analysis: ContractAnalysisResult) => void;
  deleteContractAnalysis: (id: string) => void;
  addCalculation: (result: RentCalculationResult) => void;
  deleteCalculation: (id: string) => void;
  addDocument: (doc: GeneratedDocumentRecord) => void;
  deleteDocument: (id: string) => void;
  clearAllHistory: () => Promise<void>;
}

async function saveHistory(state: PersistedHistory): Promise<void> {
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage error
  }
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  hydrated: false,
  conversations: [],
  contractAnalyses: [],
  calculations: [],
  documents: [],
  savedAnswers: [],
  activeConversationId: null,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedHistory>;
        set({
          hydrated: true,
          conversations: parsed.conversations ?? [],
          contractAnalyses: parsed.contractAnalyses ?? [],
          calculations: parsed.calculations ?? [],
          documents: parsed.documents ?? [],
          savedAnswers: parsed.savedAnswers ?? [],
        });
        return;
      }
    } catch {
      // Ignore corrupt cache
    }
    set({ hydrated: true });
  },

  startNewConversation: () => {
    const id = createId('conv');
    set({ activeConversationId: id });
    return id;
  },

  setActiveConversation: (activeConversationId) => set({ activeConversationId }),

  appendMessage: (conversationId, message, initialTitle, domainId) => {
    const s = get();
    const existing = s.conversations.find((c) => c.id === conversationId);
    const now = new Date().toISOString();

    let nextConversations: ConversationThread[];
    if (existing) {
      nextConversations = s.conversations
        .map((c) =>
          c.id === conversationId
            ? {
                ...c,
                updatedAt: now,
                domainId: domainId !== undefined ? domainId : c.domainId,
                messages: [...c.messages, message],
              }
            : c
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } else {
      const titleSource = initialTitle || message.content;
      const cleanTitle =
        titleSource.length > 56 ? `${titleSource.slice(0, 56).trim()}…` : titleSource;
      nextConversations = [
        {
          id: conversationId,
          title: cleanTitle,
          updatedAt: now,
          domainId: domainId ?? null,
          messages: [message],
        },
        ...s.conversations,
      ];
    }

    set({ conversations: nextConversations, activeConversationId: conversationId });
    void saveHistory({
      conversations: nextConversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  replaceLastAssistantError: (conversationId, errorText) => {
    const s = get();
    const nextConversations = s.conversations.map((c) => {
      if (c.id !== conversationId) return c;
      return {
        ...c,
        messages: [
          ...c.messages,
          {
            id: createId('err'),
            role: 'assistant' as const,
            content: '',
            error: errorText,
            createdAt: new Date().toISOString(),
          },
        ],
      };
    });
    set({ conversations: nextConversations });
    void saveHistory({
      conversations: nextConversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  deleteConversation: (id) => {
    const s = get();
    const next = s.conversations.filter((c) => c.id !== id);
    set({
      conversations: next,
      activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
    });
    void saveHistory({
      conversations: next,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  restoreConversation: (thread) => {
    const s = get();
    if (s.conversations.some((c) => c.id === thread.id)) return;
    const next = [thread, ...s.conversations].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
    set({ conversations: next });
    void saveHistory({
      conversations: next,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  toggleSaveAnswer: (record) => {
    const s = get();
    const exists = s.savedAnswers.find((a) => a.messageId === record.messageId);
    let next: SavedAnswerRecord[];
    let saved = false;
    if (exists) {
      next = s.savedAnswers.filter((a) => a.messageId !== record.messageId);
    } else {
      saved = true;
      next = [
        {
          ...record,
          id: createId('saved'),
          createdAt: new Date().toISOString(),
        },
        ...s.savedAnswers,
      ].slice(0, 60);
    }
    set({ savedAnswers: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: next,
    });
    return saved;
  },

  deleteSavedAnswer: (id) => {
    const s = get();
    const next = s.savedAnswers.filter((a) => a.id !== id);
    set({ savedAnswers: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: next,
    });
  },

  restoreSavedAnswer: (record) => {
    const s = get();
    if (s.savedAnswers.some((a) => a.id === record.id)) return;
    const next = [record, ...s.savedAnswers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    set({ savedAnswers: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: next,
    });
  },

  addContractAnalysis: (analysis) => {
    const s = get();
    const next = [analysis, ...s.contractAnalyses].slice(0, 30);
    set({ contractAnalyses: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: next,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  deleteContractAnalysis: (id) => {
    const s = get();
    const next = s.contractAnalyses.filter((item) => item.id !== id);
    set({ contractAnalyses: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: next,
      calculations: s.calculations,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  addCalculation: (result) => {
    const s = get();
    const next = [result, ...s.calculations].slice(0, 30);
    set({ calculations: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: next,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  deleteCalculation: (id) => {
    const s = get();
    const next = s.calculations.filter((item) => item.id !== id);
    set({ calculations: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: next,
      documents: s.documents,
      savedAnswers: s.savedAnswers,
    });
  },

  addDocument: (doc) => {
    const s = get();
    const next = [doc, ...s.documents].slice(0, 40);
    set({ documents: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: next,
      savedAnswers: s.savedAnswers,
    });
  },

  deleteDocument: (id) => {
    const s = get();
    const next = s.documents.filter((item) => item.id !== id);
    set({ documents: next });
    void saveHistory({
      conversations: s.conversations,
      contractAnalyses: s.contractAnalyses,
      calculations: s.calculations,
      documents: next,
      savedAnswers: s.savedAnswers,
    });
  },

  clearAllHistory: async () => {
    await AsyncStorage.removeItem(HISTORY_KEY);
    set({
      conversations: [],
      contractAnalyses: [],
      calculations: [],
      documents: [],
      savedAnswers: [],
      activeConversationId: null,
    });
  },
}));
