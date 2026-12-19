/**
 * Pure JS validation & deterministic salted hashing helpers (zero external deps).
 * Used only for Örnek Mod local account storage; production authentication
 * runs on the FastAPI backend over HTTPS.
 */

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizePhoneTR(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length === 12) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 10 && digits.startsWith('5')) {
    return `0${digits}`;
  }
  return digits;
}

export function formatPhoneTR(phone: string): string {
  const d = normalizePhoneTR(phone);
  if (d.length === 11 && d.startsWith('05')) {
    return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 9)} ${d.slice(9, 11)}`;
  }
  return phone;
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(raw));
}

export function isValidPhoneTR(raw: string): boolean {
  const normalized = normalizePhoneTR(raw);
  return /^05\d{9}$/.test(normalized);
}

export function generateSalt(): string {
  const bytes = new Uint8Array(12);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Pure-JS non-reversible salted digest (multiple rounds) so passwords
 * are never stored in plaintext inside local mock storage.
 */
export function hashPasswordWithSalt(password: string, salt: string): string {
  const input = `${salt}::kirabilge::${password}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x1b873593;
  for (let round = 0; round < 64; round += 1) {
    for (let i = 0; i < input.length; i += 1) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ (ch + round), 0x01000193);
      h2 = Math.imul(h2 ^ ((ch << 3) ^ (round * 17)), 0x85ebca6b);
    }
    h1 ^= h2 >>> 13;
    h2 ^= h1 >>> 15;
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
