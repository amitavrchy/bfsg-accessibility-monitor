import { createHash } from 'node:crypto';

/** Normalise a URL to its path (no query/hash, no trailing slash) so fingerprints survive tracking params. */
export function normalizePath(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/+$/, '');
    return path === '' ? '/' : path;
  } catch {
    return url;
  }
}

/** Stable identity of an issue across scans: rule + page path + CSS selector. */
export function issueFingerprint(ruleId: string, pageUrl: string, selector: string): string {
  return createHash('sha1')
    .update(`${ruleId}|${normalizePath(pageUrl)}|${selector.trim()}`)
    .digest('hex')
    .slice(0, 16);
}
