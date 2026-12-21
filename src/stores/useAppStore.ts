import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackendHealthStatus, DocumentTemplateId, LegalDomainId, UserRole } from '@/types';
import { PaletteId, ThemeMode } from '@/theme/tokens';
import {
  deleteSecureItem,
  getSecureItem,
  SECURE_STORAGE_KEYS,
  setSecureItem,
} from '@/utils/secureStorage';

const PREFS_KEY = 'kirabilge_app_prefs_v1';

interface PersistedPrefs {
  theme: ThemeMode;
  palette: PaletteId;
  onboardingCompleted: boolean;
  mockMode: boolean;
  userRole: UserRole;
  userCity: string;
  favoriteDomains?: LegalDomainId[];
}

interface PendingDraftPreset {
  templateId: DocumentTemplateId;
  fields: Record<string, string>;
}

interface AppState {
  hydrated: boolean;
  theme: ThemeMode;
  palette: PaletteId;
  onboardingCompleted: boolean;
  mockMode: boolean;
  userRole: UserRole;
  userCity: string;
  favoriteDomains: LegalDomainId[];
  activeDomainId: LegalDomainId | null;
  apiBaseUrl: string;
  backendStatus: BackendHealthStatus;
  pendingQuestion: string | null;
  pendingDraftPreset: PendingDraftPreset | null;

  hydrate: () => Promise<void>;
  setTheme: (theme: ThemeMode) => void;
  setPalette: (palette: PaletteId) => void;
  completeOnboarding: (role: UserRole, city?: string) => void;
  resetOnboarding: () => void;
  setUserRole: (role: UserRole) => void;
  setUserCity: (city: string) => void;
  setActiveDomain: (domainId: LegalDomainId | null) => void;
  toggleFavoriteDomain: (domainId: LegalDomainId) => void;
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
    ? process.env.EXPO_PUBLIC_ENABLE_MOCK_MODE === 'true'
    : false;

async function persistPrefs(state: PersistedPrefs): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage error
  }
}

export const useAppStore = create<AppState>((set, get) => {
  const saveCurrentPrefs = (overrides?: Partial<PersistedPrefs>) => {
    const s = get();
    void persistPrefs({
      theme: s.theme,
      palette: s.palette,
      onboardingCompleted: s.onboardingCompleted,
      mockMode: s.mockMode,
      userRole: s.userRole,
      userCity: s.userCity,
      favoriteDomains: s.favoriteDomains,
      ...overrides,
    });
  };

  return {
    hydrated: false,
    theme: 'dark',
    palette: 'crimson',
    onboardingCompleted: false,
    mockMode: envMockMode,
    userRole: 'kiraci',
    userCity: 'İstanbul',
    favoriteDomains: ['kira', 'tuketici', 'is'],
    activeDomainId: null,
    apiBaseUrl: envApiBaseUrl,
    backendStatus: {
      state: envMockMode ? 'mock' : 'unconfigured',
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
          palette: parsed.palette ?? 'crimson',
          onboardingCompleted: parsed.onboardingCompleted ?? false,
          mockMode: nextMock,
          userRole: parsed.userRole ?? 'kiraci',
          userCity: parsed.userCity ?? 'İstanbul',
          favoriteDomains: parsed.favoriteDomains ?? ['kira', 'tuketici', 'is'],
          apiBaseUrl: nextApiUrl,
          backendStatus: nextMock
            ? {
                state: 'mock',
                message: 'Örnek Mod etkin (canlı Groq bağlantısı değildir)',
              }
            : {
                state: 'connected',
                message: nextApiUrl
                  ? 'Harici API yapılandırıldı'
                  : 'Yerel KiraBilge 2.0 Groq + RAG sunucusu',
              },
        });
      } catch {
        set({ hydrated: true });
      }
    },

    setTheme: (theme) => {
      set({ theme });
      saveCurrentPrefs({ theme });
    },

    setPalette: (palette) => {
      set({ palette });
      saveCurrentPrefs({ palette });
    },

    completeOnboarding: (role, city) => {
      const nextCity = city?.trim() || get().userCity;
      set({ onboardingCompleted: true, userRole: role, userCity: nextCity });
      saveCurrentPrefs({ onboardingCompleted: true, userRole: role, userCity: nextCity });
    },

    resetOnboarding: () => {
      set({ onboardingCompleted: false });
      saveCurrentPrefs({ onboardingCompleted: false });
    },

    setUserRole: (userRole) => {
      set({ userRole });
      saveCurrentPrefs({ userRole });
    },

    setUserCity: (userCity) => {
      set({ userCity });
      saveCurrentPrefs({ userCity });
    },

    setActiveDomain: (activeDomainId) => set({ activeDomainId }),

    toggleFavoriteDomain: (domainId) => {
      const current = get().favoriteDomains;
      const next = current.includes(domainId)
        ? current.filter((d) => d !== domainId)
        : [...current, domainId];
      set({ favoriteDomains: next });
      saveCurrentPrefs({ favoriteDomains: next });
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
          ? { state: 'mock', message: 'Örnek Mod etkin (canlı Groq bağlantısı değildir)' }
          : {
              state: 'connected',
              message: get().apiBaseUrl ? 'Bağlantıyı test edin' : 'Yerel KiraBilge 2.0 Groq + RAG sunucusu',
            },
      });
      saveCurrentPrefs({ mockMode });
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
        palette: 'crimson',
        onboardingCompleted: false,
        mockMode: true,
        userRole: 'kiraci',
        userCity: 'İstanbul',
        favoriteDomains: ['kira', 'tuketici', 'is'],
        activeDomainId: null,
        apiBaseUrl: '',
        backendStatus: {
          state: 'mock',
          message: 'Örnek Mod etkin (veriler sıfırlandı)',
        },
        pendingQuestion: null,
        pendingDraftPreset: null,
      });
    },
  };
});
