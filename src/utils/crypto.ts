export interface EncryptedPayload {
  salt: string;
  iv: string;
  data: string;
}

export interface LockoutState {
  attempts: number;
  lockedUntil: number | null;
}

export const MASTER_ADMIN_SHA256 =
  'bf57a5b356a4972bd38110ad9a89ba513c88cc3b500bc287fb6d695c86decb3e';

export const DEFAULT_CIPHER_APP_SHA256 =
  'cc0e98fd3f45eaef5114a7683d4d515e4580171727f3d62818966562d203e969';

export const MAX_AUTH_ATTEMPTS = 3;
export const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutes
const LOCKOUT_STORAGE_PREFIX = 'havyn_lockout_v1_';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptUrlAesGcm(
  plainUrl: string,
  password: string
): Promise<EncryptedPayload> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(password, salt);
  const encoded = new TextEncoder().encode(plainUrl);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
  );
  return {
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(ciphertext),
  };
}

export async function decryptUrlAesGcm(
  payload: EncryptedPayload,
  password: string
): Promise<string> {
  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const data = base64ToBytes(payload.data);
  const key = await deriveAesKey(password, salt);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    data as BufferSource
  );
  return new TextDecoder().decode(decrypted);
}

export function getLockoutState(scopeKey: string): LockoutState {
  try {
    const raw = window.localStorage.getItem(`${LOCKOUT_STORAGE_PREFIX}${scopeKey}`);
    if (!raw) return { attempts: 0, lockedUntil: null };
    const parsed = JSON.parse(raw) as LockoutState;
    if (parsed.lockedUntil && Date.now() >= parsed.lockedUntil) {
      clearLockoutState(scopeKey);
      return { attempts: 0, lockedUntil: null };
    }
    return {
      attempts: typeof parsed.attempts === 'number' ? parsed.attempts : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null,
    };
  } catch {
    return { attempts: 0, lockedUntil: null };
  }
}

export function recordFailedAttempt(scopeKey: string): LockoutState {
  const current = getLockoutState(scopeKey);
  const attempts = current.attempts + 1;
  const lockedUntil =
    attempts >= MAX_AUTH_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : null;
  const next: LockoutState = { attempts, lockedUntil };
  try {
    window.localStorage.setItem(
      `${LOCKOUT_STORAGE_PREFIX}${scopeKey}`,
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearLockoutState(scopeKey: string): void {
  try {
    window.localStorage.removeItem(`${LOCKOUT_STORAGE_PREFIX}${scopeKey}`);
  } catch {
    // Ignore storage errors
  }
}

export function formatRemainingTime(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
