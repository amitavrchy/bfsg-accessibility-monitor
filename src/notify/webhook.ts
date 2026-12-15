import { createHmac, timingSafeEqual } from 'node:crypto';

export const SIGNATURE_HEADER = 'x-bfsg-signature';
export const TIMESTAMP_HEADER = 'x-bfsg-timestamp';

/** HMAC-SHA256 over `${timestamp}.${body}`; the timestamp is part of the signature to prevent replays. */
export function signWebhook(secret: string, timestamp: string, body: string): string {
  return `sha256=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`;
}

export function verifyWebhook(secret: string, timestamp: string, body: string, signature: string): boolean {
  const expected = Buffer.from(signWebhook(secret, timestamp, body));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Only public http(s) endpoints; blocks obvious SSRF targets (localhost, private/link-local ranges). */
export function isAllowedWebhookUrl(raw: string, allowPrivate = false): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (allowPrivate) return true;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h === '[::1]' || h === '::1') return false;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return false;
  }
  return true;
}

/** Exponential backoff schedule (ms) for notification retries. */
export function notifyBackoffMs(attempt: number): number {
  return Math.min(30 * 60_000, 5_000 * 2 ** Math.max(0, attempt - 1));
}

export async function postWebhook(
  url: string,
  secret: string | undefined,
  body: string,
  timeoutMs: number,
): Promise<{ status: number }> {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const headers: Record<string, string> = { 'content-type': 'application/json', 'user-agent': 'BFSG-Accessibility-Monitor', [TIMESTAMP_HEADER]: timestamp };
  if (secret) headers[SIGNATURE_HEADER] = signWebhook(secret, timestamp, body);
  const res = await fetch(url, { method: 'POST', headers, body, signal: AbortSignal.timeout(timeoutMs), redirect: 'error' });
  if (!res.ok) throw new Error(`webhook responded ${res.status}`);
  return { status: res.status };
}
