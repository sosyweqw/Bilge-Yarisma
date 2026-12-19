import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AssistantMessage,
  ContractAnalysisResult,
  ConversationThread,
  GeneratedDocumentRecord,
  RentCalculationResult,
} from '@/types';
import { createId } from '@/utils/formatters';

const HISTORY_KEY = 'kirabilge_history_v1';

interface PersistedHistory {
  conversations: ConversationThread[];
  contractAnalyses: ContractAnalysisResult[];
  calculations: RentCalculationResult[];
  documents: GeneratedDocumentRecord[];
}

interface HistoryState extends PersistedHistory {
  hydrated: boolean;
  activeConversationId: string | null;

  hydrate: () => Promise<void>;
  startNewConversation: () => string;
  setActiveConversation: (id: string | null) => void;
  appendMessage: (conversationId: string, message: AssistantMessage, initialTitle?: string) => void;
  replaceLastAssistantError: (conversationId: string, errorText: string) => void;
  deleteConversation: (id: string) => void;
  restoreConversation: (thread: ConversationThread) => void;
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

  appendMessage: (conversationId, message, initialTitle) => {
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
    });
  },

  clearAllHistory: async () => {
    await AsyncStorage.removeItem(HISTORY_KEY);
    set({
      conversations: [],
      contractAnalyses: [],
      calculations: [],
      documents: [],
      activeConversationId: null,
    });
  },
}));
