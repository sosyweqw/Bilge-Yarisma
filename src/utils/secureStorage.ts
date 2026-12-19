import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Platform-safe encrypted credential storage.
 * - Android / iOS: Hardware-backed Expo Secure Store (Keychain / Keystore)
 * - Web preview: localStorage fallback
 */
export async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore storage quota errors in restricted web frames
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      return null;
    }
    return null;
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

export async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Ignore
  }
}

export const SECURE_STORAGE_KEYS = {
  apiBaseUrl: 'kirabilge_api_base_url',
  apiSessionToken: 'kirabilge_api_session_token',
  localAccounts: 'kirabilge_local_accounts_v1',
  authSession: 'kirabilge_auth_session_v1',
} as const;
