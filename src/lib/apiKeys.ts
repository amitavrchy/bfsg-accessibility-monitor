import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** Prefix of all tenant API keys; makes leaked keys easy to recognise in secret scanners. */
export const API_KEY_PREFIX = 'bfsg_';

export interface GeneratedApiKey {
  /** Plaintext key. Shown exactly once, never stored. */
  key: string;
  /** Non-secret identifier stored for display (e.g. "bfsg_1a2b3c4d"). */
  prefix: string;
  /** SHA-256 hex hash stored in the database. */
  hash: string;
}

/**
 * Keys carry 192 bits of randomness, so a fast hash (SHA-256) is sufficient:
 * brute-forcing the hash of a high-entropy random key is infeasible (unlike passwords).
 */
export function hashApiKey(key: string): string {
  return createHash('sha256').update(key, 'utf8').digest('hex');
}

export function generateApiKey(): GeneratedApiKey {
  const key = `${API_KEY_PREFIX}${randomBytes(24).toString('base64url')}`;
  return { key, prefix: key.slice(0, API_KEY_PREFIX.length + 8), hash: hashApiKey(key) };
}

export function looksLikeApiKey(value: string): boolean {
  return value.startsWith(API_KEY_PREFIX) && value.length >= API_KEY_PREFIX.length + 16 && value.length <= 128;
}

/** Constant-time string comparison (length leak only). */
export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Extract a key from `x-api-key` or `Authorization: Bearer <key>`. */
export function extractApiKey(headers: Record<string, string | string[] | undefined>): string | undefined {
  const direct = headers['x-api-key'];
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  const auth = headers.authorization;
  if (typeof auth === 'string') {
    const m = /^Bearer\s+(.+)$/i.exec(auth.trim());
    if (m) return m[1].trim();
  }
  return undefined;
}
