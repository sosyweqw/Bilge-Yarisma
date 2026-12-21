import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');
const AUTH_STORE_FILE = path.join(DATA_DIR, 'auth.json');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const MAX_HISTORY_CONVERSATIONS = 40;
const MAX_MESSAGES_PER_CONV = 60;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function emptyStore() {
  return {
    users: [],
    sessions: [],
    chatHistory: {}, // { [userId]: [{ id, title, updated_at, messages }] }
  };
}

function readStore() {
  try {
    if (!fs.existsSync(AUTH_STORE_FILE)) return emptyStore();
    const raw = fs.readFileSync(AUTH_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      chatHistory: parsed.chatHistory && typeof parsed.chatHistory === 'object' ? parsed.chatHistory : {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store) {
  ensureDataDir();
  const tmpFile = `${AUTH_STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), { encoding: 'utf-8', mode: 0o600 });
  fs.renameSync(tmpFile, AUTH_STORE_FILE);
}

function normalizeEmail(raw) {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function normalizePhoneTR(raw) {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length === 12) return `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith('5')) return `0${digits}`;
  return digits;
}

function isValidEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(raw));
}

function isValidPhoneTR(raw) {
  return /^05\d{9}$/.test(normalizePhoneTR(raw));
}

function hashPassword(password, saltHex) {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

function verifyPassword(password, saltHex, expectedHex) {
  const actual = Buffer.from(hashPassword(password, saltHex), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization;
  if (typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const token = match[1].trim();
  if (!token || token.startsWith('local_')) return null;
  return token;
}

function pruneExpiredSessions(store) {
  const now = Date.now();
  store.sessions = store.sessions.filter((s) => s.expiresAt > now);
}

function makeAuthError(message, status = 400, code = 'AUTH_ERROR') {
  return Object.assign(new Error(message), { status, code });
}

function sanitizePublicUser(u) {
  return {
    id: u.id,
    email: u.email,
    phone: u.phone,
    created_at: u.createdAt,
  };
}

export function registerUser({ email, phone, password, password_confirm }) {
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhoneTR(phone);

  if (!isValidEmail(cleanEmail)) {
    throw makeAuthError('Geçerli bir e-posta adresi girin.', 400, 'INVALID_EMAIL');
  }
  if (!isValidPhoneTR(cleanPhone)) {
    throw makeAuthError('Geçerli bir Türkiye cep telefonu numarası girin (05XX XXX XX XX).', 400, 'INVALID_PHONE');
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    throw makeAuthError('Şifre 6 ile 128 karakter arasında olmalıdır.', 400, 'INVALID_PASSWORD');
  }
  if (password_confirm !== undefined && password !== password_confirm) {
    throw makeAuthError('Girilen şifreler birbiriyle eşleşmiyor.', 400, 'PASSWORD_MISMATCH');
  }

  const store = readStore();
  pruneExpiredSessions(store);

  if (store.users.some((u) => u.email === cleanEmail)) {
    throw makeAuthError('Bu e-posta adresi ile zaten bir hesap kayıtlı.', 409, 'EMAIL_EXISTS');
  }
  if (store.users.some((u) => u.phone === cleanPhone)) {
    throw makeAuthError('Bu telefon numarası ile zaten bir hesap kayıtlı.', 409, 'PHONE_EXISTS');
  }

  const saltHex = crypto.randomBytes(16).toString('hex');
  const user = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    email: cleanEmail,
    phone: cleanPhone,
    salt: saltHex,
    passwordHash: hashPassword(password, saltHex),
    createdAt: new Date().toISOString(),
  };

  const accessToken = crypto.randomBytes(32).toString('base64url');
  store.users.push(user);
  store.sessions.push({
    tokenHash: hashToken(accessToken),
    userId: user.id,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  });

  writeStore(store);

  return {
    access_token: accessToken,
    token_type: 'bearer',
    user: sanitizePublicUser(user),
  };
}

export function loginUser({ identifier, password }) {
  const trimmed = typeof identifier === 'string' ? identifier.trim() : '';
  if (!trimmed || typeof password !== 'string' || !password) {
    throw makeAuthError('E-posta/telefon ve şifre zorunludur.', 400, 'MISSING_CREDENTIALS');
  }

  const isEmailInput = trimmed.includes('@');
  const normalizedId = isEmailInput ? normalizeEmail(trimmed) : normalizePhoneTR(trimmed);

  const store = readStore();
  pruneExpiredSessions(store);

  const matched = store.users.find((u) =>
    isEmailInput ? u.email === normalizedId : u.phone === normalizedId
  );

  if (!matched || !verifyPassword(password, matched.salt, matched.passwordHash)) {
    throw makeAuthError('E-posta/telefon veya şifre hatalı.', 401, 'INVALID_CREDENTIALS');
  }

  const accessToken = crypto.randomBytes(32).toString('base64url');
  store.sessions.push({
    tokenHash: hashToken(accessToken),
    userId: matched.id,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  });

  writeStore(store);

  return {
    access_token: accessToken,
    token_type: 'bearer',
    user: sanitizePublicUser(matched),
  };
}

export function getUserFromRequest(req) {
  const rawToken = extractBearerToken(req);
  if (!rawToken) return null;

  const store = readStore();
  const now = Date.now();
  const tokenHash = hashToken(rawToken);
  const session = store.sessions.find((s) => s.tokenHash === tokenHash && s.expiresAt > now);
  if (!session) return null;

  const user = store.users.find((u) => u.id === session.userId);
  if (!user) return null;
  return sanitizePublicUser(user);
}

export function requireAuthUser(req) {
  const user = getUserFromRequest(req);
  if (!user) {
    throw makeAuthError('Bu işlem için geçerli bir oturum gerekiyor.', 401, 'UNAUTHORIZED');
  }
  return user;
}

export function logoutRequest(req) {
  const rawToken = extractBearerToken(req);
  if (!rawToken) return { logged_out: true };

  const store = readStore();
  const tokenHash = hashToken(rawToken);
  store.sessions = store.sessions.filter((s) => s.tokenHash !== tokenHash);
  pruneExpiredSessions(store);
  writeStore(store);
  return { logged_out: true };
}

export function saveChatExchange(userId, conversationId, userMessage, assistantMessage) {
  if (!userId) return;
  const store = readStore();
  const list = Array.isArray(store.chatHistory[userId]) ? store.chatHistory[userId] : [];
  let conv = list.find((c) => c.id === conversationId);
  const nowIso = new Date().toISOString();

  if (!conv) {
    const titleBase = (userMessage?.content || 'Yeni sohbet').replace(/\s+/g, ' ').trim();
    conv = {
      id: conversationId,
      title: titleBase.length > 64 ? `${titleBase.slice(0, 61)}...` : titleBase,
      updated_at: nowIso,
      messages: [],
    };
    list.unshift(conv);
  }

  conv.updated_at = nowIso;
  if (userMessage) conv.messages.push(userMessage);
  if (assistantMessage) conv.messages.push(assistantMessage);
  if (conv.messages.length > MAX_MESSAGES_PER_CONV) {
    conv.messages = conv.messages.slice(-MAX_MESSAGES_PER_CONV);
  }

  store.chatHistory[userId] = list
    .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''))
    .slice(0, MAX_HISTORY_CONVERSATIONS);

  writeStore(store);
}

export function getChatHistoryForUser(userId) {
  const store = readStore();
  const list = Array.isArray(store.chatHistory[userId]) ? store.chatHistory[userId] : [];
  return { conversations: list };
}
