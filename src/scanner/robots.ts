/**
 * Minimal robots.txt parser (RFC 9309 semantics: group matching by user-agent product token,
 * longest-match wins, Allow wins ties, `*` and `$` wildcards) plus non-standard Crawl-delay.
 * Pure: fetching happens in the crawler.
 */
export interface RobotsRule {
  allow: boolean;
  pattern: string;
}

export interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
  crawlDelaySec?: number;
}

export interface RobotsPolicy {
  groups: RobotsGroup[];
  sitemaps: string[];
}

export function parseRobots(text: string): RobotsPolicy {
  const groups: RobotsGroup[] = [];
  const sitemaps: string[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const field = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (field === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (field === 'sitemap') {
      sitemaps.push(value);
      continue;
    }
    if (!current) continue;
    if (field === 'allow' || field === 'disallow') {
      // An empty Disallow means "allow everything" and adds no rule.
      if (value === '') continue;
      current.rules.push({ allow: field === 'allow', pattern: value });
    } else if (field === 'crawl-delay') {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) current.crawlDelaySec = n;
    }
  }
  return { groups, sitemaps };
}

/** Product token of a User-Agent string, e.g. "BFSG-Accessibility-Monitor/0.2 (+url)" -> "bfsg-accessibility-monitor". */
export function productToken(userAgent: string): string {
  return userAgent.split(/[\s/]/)[0].toLowerCase();
}

function selectGroups(policy: RobotsPolicy, userAgent: string): RobotsGroup[] {
  const token = productToken(userAgent);
  const specific = policy.groups.filter((g) => g.agents.some((a) => a !== '*' && token.includes(a)));
  if (specific.length) return specific;
  return policy.groups.filter((g) => g.agents.includes('*'));
}

function patternToRegExp(pattern: string): RegExp {
  const anchored = pattern.endsWith('$');
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

/** Whether `url` may be fetched by `userAgent` under the policy. */
export function isAllowed(policy: RobotsPolicy | null, url: string, userAgent: string): boolean {
  if (!policy) return true;
  const groups = selectGroups(policy, userAgent);
  if (!groups.length) return true;
  let target: string;
  try {
    const u = new URL(url);
    target = u.pathname + u.search;
  } catch {
    return true;
  }
  if (target === '/robots.txt') return true;

  let best: { len: number; allow: boolean } | null = null;
  for (const rule of groups.flatMap((g) => g.rules)) {
    if (!patternToRegExp(rule.pattern).test(target)) continue;
    const len = rule.pattern.length;
    if (!best || len > best.len || (len === best.len && rule.allow && !best.allow)) best = { len, allow: rule.allow };
  }
  return best ? best.allow : true;
}

/** Crawl-delay for the user agent in milliseconds (capped at 30 s to keep scans bounded). */
export function crawlDelayMs(policy: RobotsPolicy | null, userAgent: string): number | undefined {
  if (!policy) return undefined;
  const delays = selectGroups(policy, userAgent)
    .map((g) => g.crawlDelaySec)
    .filter((d): d is number => d !== undefined);
  if (!delays.length) return undefined;
  return Math.min(Math.max(...delays) * 1000, 30_000);
}
