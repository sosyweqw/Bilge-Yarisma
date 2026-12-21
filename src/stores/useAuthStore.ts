import { create } from 'zustand';
import { AuthUser } from '@/types';
import { apiRequest, EXPECTED_ENDPOINTS } from '@/services/api';
import type { AuthResponseSchema } from '@/services/api/schemas';
import { useAppStore } from '@/stores/useAppStore';
import {
  generateSalt,
  hashPasswordWithSalt,
  isValidEmail,
  isValidPhoneTR,
  normalizeEmail,
  normalizePhoneTR,
} from '@/utils/authUtils';
import {
  deleteSecureItem,
  getSecureItem,
  SECURE_STORAGE_KEYS,
  setSecureItem,
} from '@/utils/secureStorage';
import { createId } from '@/utils/formatters';

interface StoredLocalAccount {
  id: string;
  email: string;
  phone: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface RegisterInput {
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

interface LoginInput {
  identifier: string;
  password: string;
}

interface AuthState {
  hydrated: boolean;
  user: AuthUser | null;
  token: string | null;
  loading: boolean;

  hydrate: () => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  logout: () => Promise<void>;
  clearAuthData: () => Promise<void>;
}

async function readLocalAccounts(): Promise<StoredLocalAccount[]> {
  const raw = await getSecureItem(SECURE_STORAGE_KEYS.localAccounts);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalAccount[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalAccounts(accounts: StoredLocalAccount[]): Promise<void> {
  await setSecureItem(SECURE_STORAGE_KEYS.localAccounts, JSON.stringify(accounts));
}

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  user: null,
  token: null,
  loading: false,

  hydrate: async () => {
    try {
      const [rawSession, token] = await Promise.all([
        getSecureItem(SECURE_STORAGE_KEYS.authSession),
        getSecureItem(SECURE_STORAGE_KEYS.apiSessionToken),
      ]);
      if (rawSession) {
        const user = JSON.parse(rawSession) as AuthUser;
        set({ hydrated: true, user, token: token ?? null });
        return;
      }
    } catch {
      // Ignore corrupt session
    }
    set({ hydrated: true, user: null, token: null });
  },

  register: async ({ email, phone, password, confirmPassword }) => {
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhoneTR(phone);

    if (!isValidEmail(cleanEmail)) {
      throw new Error('Geçerli bir e-posta adresi girin.');
    }
    if (!isValidPhoneTR(cleanPhone)) {
      throw new Error('Geçerli bir Türkiye cep telefonu numarası girin (05XX XXX XX XX).');
    }
    if (password.length < 6) {
      throw new Error('Şifre en az 6 karakter olmalıdır.');
    }
    if (password !== confirmPassword) {
      throw new Error('Girilen şifreler birbiriyle eşleşmiyor.');
    }

    set({ loading: true });
    try {
      const { mockMode, apiBaseUrl } = useAppStore.getState();

      if (mockMode) {
        const accounts = await readLocalAccounts();
        if (accounts.some((a) => a.email === cleanEmail)) {
          throw new Error('Bu e-posta adresi ile zaten bir hesap kayıtlı.');
        }
        if (accounts.some((a) => a.phone === cleanPhone)) {
          throw new Error('Bu telefon numarası ile zaten bir hesap kayıtlı.');
        }

        const salt = generateSalt();
        const newAccount: StoredLocalAccount = {
          id: createId('usr'),
          email: cleanEmail,
          phone: cleanPhone,
          salt,
          passwordHash: hashPasswordWithSalt(password, salt),
          createdAt: new Date().toISOString(),
        };

        await writeLocalAccounts([newAccount, ...accounts]);

        const user: AuthUser = {
          id: newAccount.id,
          email: newAccount.email,
          phone: newAccount.phone,
          createdAt: newAccount.createdAt,
          isLocalAccount: true,
        };
        const sessionToken = `local_${newAccount.id}`;
        await Promise.all([
          setSecureItem(SECURE_STORAGE_KEYS.authSession, JSON.stringify(user)),
          setSecureItem(SECURE_STORAGE_KEYS.apiSessionToken, sessionToken),
        ]);
        set({ user, token: sessionToken, loading: false });
        return;
      }

      const res = await apiRequest<AuthResponseSchema>({
        baseUrl: apiBaseUrl,
        path: EXPECTED_ENDPOINTS.authRegister,
        method: 'POST',
        body: {
          email: cleanEmail,
          phone: cleanPhone,
          password,
          password_confirm: confirmPassword,
        },
      });

      const user: AuthUser = {
        id: res.user.id,
        email: res.user.email,
        phone: res.user.phone,
        createdAt: res.user.created_at,
        isLocalAccount: false,
      };
      await Promise.all([
        setSecureItem(SECURE_STORAGE_KEYS.authSession, JSON.stringify(user)),
        setSecureItem(SECURE_STORAGE_KEYS.apiSessionToken, res.access_token),
      ]);
      set({ user, token: res.access_token, loading: false });
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  login: async ({ identifier, password }) => {
    const trimmed = identifier.trim();
    if (!trimmed) {
      throw new Error('E-posta adresi veya telefon numarası girin.');
    }
    if (!password) {
      throw new Error('Şifrenizi girin.');
    }

    set({ loading: true });
    try {
      const { mockMode, apiBaseUrl } = useAppStore.getState();

      if (mockMode) {
        const accounts = await readLocalAccounts();
        const isEmailInput = trimmed.includes('@');
        const normalizedId = isEmailInput ? normalizeEmail(trimmed) : normalizePhoneTR(trimmed);
        const matched = accounts.find((a) =>
          isEmailInput ? a.email === normalizedId : a.phone === normalizedId
        );

        if (!matched || hashPasswordWithSalt(password, matched.salt) !== matched.passwordHash) {
          throw new Error('E-posta/telefon veya şifre hatalı.');
        }

        const user: AuthUser = {
          id: matched.id,
          email: matched.email,
          phone: matched.phone,
          createdAt: matched.createdAt,
          isLocalAccount: true,
        };
        const sessionToken = `local_${matched.id}`;
        await Promise.all([
          setSecureItem(SECURE_STORAGE_KEYS.authSession, JSON.stringify(user)),
          setSecureItem(SECURE_STORAGE_KEYS.apiSessionToken, sessionToken),
        ]);
        set({ user, token: sessionToken, loading: false });
        return;
      }

      const res = await apiRequest<AuthResponseSchema>({
        baseUrl: apiBaseUrl,
        path: EXPECTED_ENDPOINTS.authLogin,
        method: 'POST',
        body: {
          identifier: trimmed.includes('@') ? normalizeEmail(trimmed) : normalizePhoneTR(trimmed),
          password,
        },
      });

      const user: AuthUser = {
        id: res.user.id,
        email: res.user.email,
        phone: res.user.phone,
        createdAt: res.user.created_at,
        isLocalAccount: false,
      };
      await Promise.all([
        setSecureItem(SECURE_STORAGE_KEYS.authSession, JSON.stringify(user)),
        setSecureItem(SECURE_STORAGE_KEYS.apiSessionToken, res.access_token),
      ]);
      set({ user, token: res.access_token, loading: false });
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  logout: async () => {
    const { mockMode, apiBaseUrl } = useAppStore.getState();
    const { token } = get();
    if (!mockMode && token && !token.startsWith('local_')) {
      try {
        await apiRequest({
          baseUrl: apiBaseUrl,
          path: EXPECTED_ENDPOINTS.authLogout,
          method: 'POST',
          token,
          timeoutMs: 6000,
        });
      } catch {
        // Proceed with local sign-out even if backend is unreachable
      }
    }
    await Promise.all([
      deleteSecureItem(SECURE_STORAGE_KEYS.authSession),
      deleteSecureItem(SECURE_STORAGE_KEYS.apiSessionToken),
    ]);
    set({ user: null, token: null });
  },

  clearAuthData: async () => {
    await Promise.all([
      deleteSecureItem(SECURE_STORAGE_KEYS.localAccounts),
      deleteSecureItem(SECURE_STORAGE_KEYS.authSession),
      deleteSecureItem(SECURE_STORAGE_KEYS.apiSessionToken),
    ]);
    set({ user: null, token: null });
  },
}));
