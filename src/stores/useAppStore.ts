import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackendHealthStatus, DocumentTemplateId, UserRole } from '@/types';
import { ThemeMode } from '@/theme/tokens';
import {
  deleteSecureItem,
  getSecureItem,
  SECURE_STORAGE_KEYS,
  setSecureItem,
} from '@/utils/secureStorage';

const PREFS_KEY = 'kirabilge_app_prefs_v1';

interface PersistedPrefs {
  theme: ThemeMode;
  onboardingCompleted: boolean;
  mockMode: boolean;
  userRole: UserRole;
  userCity: string;
}

interface PendingDraftPreset {
  templateId: DocumentTemplateId;
  fields: Record<string, string>;
}

interface AppState extends PersistedPrefs {
  hydrated: boolean;
  apiBaseUrl: string;
  backendStatus: BackendHealthStatus;
  pendingQuestion: string | null;
  pendingDraftPreset: PendingDraftPreset | null;

  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  completeOnboarding: (role: UserRole, city?: string) => void;
  resetOnboarding: () => void;
  setUserRole: (role: UserRole) => void;
  setUserCity: (city: string) => void;
  setApiBaseUrl: (url: string) => Promise<void>;
  setMockMode: (enabled: boolean) => void;
  setBackendStatus: (status: BackendHealthStatus) => void;
  setPendingQuestion: (q: string | null) => void;
  setPendingDraftPreset: (preset: PendingDraftPreset | null) => void;
  clearAllAppData: () => Promise<void>;
}

const envApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? '';
const envMockMode =
  process.env.EXPO_PUBLIC_ENABLE_MOCK_MODE !== undefined
    ? process.env.EXPO_PUBLIC_ENABLE_MOCK_MODE !== 'false'
    : !envApiBaseUrl;

async function persistPrefs(state: PersistedPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage error
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  hydrated: false,
  theme: 'dark',
  onboardingCompleted: false,
  mockMode: envMockMode,
  userRole: 'kiraci',
  userCity: 'İstanbul',
  apiBaseUrl: envApiBaseUrl,
  backendStatus: {
    state: envMockMode ? 'mock' : envApiBaseUrl ? 'unconfigured' : 'unconfigured',
    message: envMockMode
      ? 'Örnek Mod etkin (yerel geliştirme yanıtları)'
      : 'Backend bağlantısı henüz test edilmedi',
  },
  pendingQuestion: null,
  pendingDraftPreset: null,

  hydrate: async () => {
    try {
      const [rawPrefs, savedUrl] = await Promise.all([
        AsyncStorage.getItem(PREFS_KEY),
        getSecureItem(SECURE_STORAGE_KEYS.apiBaseUrl),
      ]);

      const parsed = rawPrefs ? (JSON.parse(rawPrefs) as Partial<PersistedPrefs>) : {};
      const nextApiUrl = savedUrl ?? envApiBaseUrl;
      const nextMock = parsed.mockMode !== undefined ? parsed.mockMode : envMockMode;

      set({
        hydrated: true,
        theme: parsed.theme ?? 'dark',
        onboardingCompleted: parsed.onboardingCompleted ?? false,
        mockMode: nextMock,
        userRole: parsed.userRole ?? 'kiraci',
        userCity: parsed.userCity ?? 'İstanbul',
        apiBaseUrl: nextApiUrl,
        backendStatus: nextMock
          ? {
              state: 'mock',
              message: 'Örnek Mod etkin (canlı BİLGE bağlantısı değildir)',
            }
          : {
              state: nextApiUrl ? 'unconfigured' : 'unconfigured',
              message: nextApiUrl
                ? 'Bağlantı kontrolü bekleniyor'
                : 'API_BASE_URL tanımlanmadı',
            },
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setTheme: (theme) => {
    set({ theme });
    const s = get();
    void persistPrefs({
      theme,
      onboardingCompleted: s.onboardingCompleted,
      mockMode: s.mockMode,
      userRole: s.userRole,
      userCity: s.userCity,
    });
  },

  completeOnboarding: (role, city) => {
    const nextCity = city?.trim() || get().userCity;
    set({ onboardingCompleted: true, userRole: role, userCity: nextCity });
    const s = get();
    void persistPrefs({
      theme: s.theme,
      onboardingCompleted: true,
      mockMode: s.mockMode,
      userRole: role,
      userCity: nextCity,
    });
  },

  resetOnboarding: () => {
    set({ onboardingCompleted: false });
    const s = get();
    void persistPrefs({
      theme: s.theme,
      onboardingCompleted: false,
      mockMode: s.mockMode,
      userRole: s.userRole,
      userCity: s.userCity,
    });
  },

  setUserRole: (userRole) => {
    set({ userRole });
    const s = get();
    void persistPrefs({
      theme: s.theme,
      onboardingCompleted: s.onboardingCompleted,
      mockMode: s.mockMode,
      userRole,
      userCity: s.userCity,
    });
  },

  setUserCity: (userCity) => {
    set({ userCity });
    const s = get();
    void persistPrefs({
      theme: s.theme,
      onboardingCompleted: s.onboardingCompleted,
      mockMode: s.mockMode,
      userRole: s.userRole,
      userCity,
    });
  },

  setApiBaseUrl: async (url) => {
    const cleaned = url.trim().replace(/\/+$/, '');
    set({ apiBaseUrl: cleaned });
    if (cleaned) {
      await setSecureItem(SECURE_STORAGE_KEYS.apiBaseUrl, cleaned);
    } else {
      await deleteSecureItem(SECURE_STORAGE_KEYS.apiBaseUrl);
    }
  },

  setMockMode: (mockMode) => {
    set({
      mockMode,
      backendStatus: mockMode
        ? { state: 'mock', message: 'Örnek Mod etkin (canlı BİLGE bağlantısı değildir)' }
        : {
            state: 'unconfigured',
            message: get().apiBaseUrl ? 'Bağlantıyı test edin' : 'API_BASE_URL tanımlanmadı',
          },
    });
    const s = get();
    void persistPrefs({
      theme: s.theme,
      onboardingCompleted: s.onboardingCompleted,
      mockMode,
      userRole: s.userRole,
      userCity: s.userCity,
    });
  },

  setBackendStatus: (backendStatus) => set({ backendStatus }),
  setPendingQuestion: (pendingQuestion) => set({ pendingQuestion }),
  setPendingDraftPreset: (pendingDraftPreset) => set({ pendingDraftPreset }),

  clearAllAppData: async () => {
    await AsyncStorage.removeItem(PREFS_KEY);
    await deleteSecureItem(SECURE_STORAGE_KEYS.apiBaseUrl);
    await deleteSecureItem(SECURE_STORAGE_KEYS.apiSessionToken);
    set({
      theme: 'dark',
      onboardingCompleted: false,
      mockMode: true,
      userRole: 'kiraci',
      userCity: 'İstanbul',
      apiBaseUrl: '',
      backendStatus: {
        state: 'mock',
        message: 'Örnek Mod etkin (veriler sıfırlandı)',
      },
      pendingQuestion: null,
      pendingDraftPreset: null,
    });
  },
}));
