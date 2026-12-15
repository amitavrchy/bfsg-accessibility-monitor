import type { Browser, BrowserContext, Page } from 'playwright';
import { env } from '../config/env';
import { normalizePath } from '../lib/fingerprint';
import { logger } from '../lib/logger';
import type { CrawlMeta, PageType, Platform, ScanResult, ScannedPage } from '../types';
import { runAxe, runReflowCheck } from './axeRunner';
import { addToCart, isCartFilled } from './cart';
import { dismissConsent } from './consent';
import {
  analyzeStatementText,
  collectCandidates,
  findStatementLink,
  PAGE_PRIORITY,
  resolveSameSite,
  type Candidates,
  type ExtractedLink,
} from './discovery';
import { detectPlatformDetails, PLATFORM_PROFILES, STATEMENT_PROBE_PATHS } from './platforms';
import { crawlDelayMs, isAllowed, parseRobots, type RobotsPolicy } from './robots';

export interface CrawlOptions {
  platform?: Platform;
  /** Explicit per-page-type URL overrides (absolute or relative to baseUrl). */
  overrides?: Partial<Record<PageType, string>>;
  maxPages?: number;
  /** Per-page navigation/action timeout. */
  timeoutMs?: number;
  /** Absolute epoch-ms deadline for the whole crawl; remaining pages are skipped after it. */
  deadline?: number;
  /** Aborting closes the browser immediately (used for scan timeouts and shutdown). */
  signal?: AbortSignal;
  respectRobots?: boolean;
  requestDelayMs?: number;
  addToCart?: boolean;
  reflowCheck?: boolean;
  userAgent?: string;
}

/** Evaluated as a string so bundler helpers (e.g. esbuild's __name) never leak into the page. */
const EXTRACT_LINKS_SCRIPT = `Array.from(document.querySelectorAll('a[href]')).slice(0, 2000).map((a) => ({
  href: a.href,
  text: ((a.innerText || '').trim() || a.getAttribute('aria-label') || a.getAttribute('title') || '').trim().slice(0, 120),
  inFooter: !!a.closest('footer, [role="contentinfo"]'),
  inNav: !!a.closest('header, nav, [role="navigation"], [role="banner"]'),
}))`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      p,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchRobots(baseUrl: string, userAgent: string): Promise<{ policy: RobotsPolicy | null; fetched: boolean }> {
  try {
    const res = await fetch(new URL('/robots.txt', baseUrl), {
      headers: { 'User-Agent': userAgent },
      signal: AbortSignal.timeout(10_000),
      redirect: 'follow',
    });
    if (!res.ok) return { policy: null, fetched: res.status < 500 };
    return { policy: parseRobots(await res.text()), fetched: true };
  } catch {
    return { policy: null, fetched: false };
  }
}

async function firstHrefFor(page: Page, selector: string | undefined, baseUrl: string): Promise<string[]> {
  if (!selector) return [];
  const hrefs = (await page
    .evaluate(`Array.from(document.querySelectorAll(${JSON.stringify(selector)})).slice(0, 30).map((a) => a.href).filter(Boolean)`)
    .catch(() => [])) as string[];
  const out: string[] = [];
  for (const h of hrefs) {
    const u = resolveSameSite(h, baseUrl);
    if (u && !out.includes(u.toString())) out.push(u.toString());
  }
  return out;
}

const errMessage = (err: unknown) => (err instanceof Error ? err.message.split('\n')[0] : String(err)).slice(0, 300);

/**
 * Crawl the key shop journey (home → category → product → [add to cart] → cart → checkout) plus the
 * accessibility statement and legal pages, and run axe on each page.
 *
 * - Robots-friendly: robots.txt Allow/Disallow + Crawl-delay are honoured (unless disabled per site).
 * - Polite: at least `requestDelayMs` between page loads.
 * - Isolated: each page runs in its own tab; a failing page is recorded and the crawl continues.
 * - Bounded: page limit, per-page timeout, crawl deadline and abort signal.
 *
 * TODO: mobile viewport axe pass; additional templates (account, search results with hits).
 */
export async function crawlSite(baseUrl: string, opts: CrawlOptions = {}): Promise<ScanResult> {
  const cfg = env();
  const started = Date.now();
  const timeout = opts.timeoutMs ?? cfg.SCAN_PAGE_TIMEOUT_MS;
  const maxPages = opts.maxPages ?? cfg.SCAN_MAX_PAGES;
  const deadline = opts.deadline ?? started + cfg.SCAN_TIMEOUT_MS;
  const userAgent = opts.userAgent ?? cfg.SCAN_USER_AGENT;
  const respectRobots = opts.respectRobots ?? cfg.SCAN_RESPECT_ROBOTS;
  const startedAt = new Date(started).toISOString();
  const home = new URL('/', baseUrl).toString();

  const robots = respectRobots ? await fetchRobots(baseUrl, userAgent) : { policy: null, fetched: false };
  const robotsDelay = crawlDelayMs(robots.policy, userAgent);
  const minDelay = Math.max(opts.requestDelayMs ?? cfg.SCAN_REQUEST_DELAY_MS, robotsDelay ?? 0);

  const meta: CrawlMeta = {
    platformSignals: [],
    robots: { fetched: robots.fetched, respected: respectRobots, crawlDelayMs: robotsDelay, skipped: [] },
    legalPages: {},
    statement: { status: 'unknown' },
  };
  const pages: ScannedPage[] = [];
  const visited = new Set<string>();
  let platform: Platform = opts.platform ?? 'generic';
  let lastRequestAt = 0;

  const { chromium } = await import('playwright');
  const browser: Browser = await chromium.launch();
  const onAbort = () => void browser.close().catch(() => undefined);
  opts.signal?.addEventListener('abort', onAbort, { once: true });

  const context: BrowserContext = await browser.newContext({
    userAgent,
    locale: 'de-DE',
    viewport: { width: 1366, height: 900 },
    extraHTTPHeaders: { 'Accept-Language': 'de-DE,de;q=0.9,en;q=0.6' },
  });
  context.setDefaultTimeout(timeout);
  context.setDefaultNavigationTimeout(timeout);

  const stopReason = (): CrawlMeta['truncated'] | 'aborted' | null => {
    if (opts.signal?.aborted) return 'aborted';
    if (Date.now() >= deadline) return 'deadline';
    if (pages.length >= maxPages) return 'page-limit';
    return null;
  };

  const allowed = (url: string) => !respectRobots || isAllowed(robots.policy, url, userAgent);

  const politeWait = async () => {
    const wait = lastRequestAt + minDelay - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
  };

  /**
   * Load and scan one page. `after` runs on the open page after axe (link extraction, add-to-cart).
   * Returns null if the page was skipped (limit, robots, duplicate).
   */
  async function visit(
    pageType: PageType,
    url: string,
    after?: (page: Page, scanned: ScannedPage) => Promise<void>,
  ): Promise<ScannedPage | null> {
    const reason = stopReason();
    if (reason) {
      if (reason !== 'aborted' && !meta.truncated) meta.truncated = reason;
      return null;
    }
    const key = normalizePath(url) + new URL(url).search;
    if (visited.has(key)) return null;
    if (!allowed(url)) {
      meta.robots!.skipped.push(`${pageType}: ${url}`);
      logger.info({ url, pageType }, 'skipped (robots.txt)');
      return null;
    }
    visited.add(key);
    await politeWait();

    const t0 = Date.now();
    const scanned: ScannedPage = { url, pageType, issues: [], notes: [] };
    const page = await context.newPage();
    try {
      await withTimeout(
        (async () => {
          const res = await page.goto(url, { waitUntil: 'domcontentloaded' });
          await page.waitForLoadState('load', { timeout: Math.min(timeout, 15_000) }).catch(() => undefined);
          await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
          scanned.httpStatus = res?.status();
          scanned.url = page.url();
          scanned.title = await page.title().catch(() => undefined);
          if (scanned.url !== url) scanned.notes!.push(`redirected to ${scanned.url}`);
          visited.add(normalizePath(scanned.url) + new URL(scanned.url).search);

          if (pageType === 'home' && !opts.platform) {
            const cookies = await context.cookies().catch(() => []);
            const detection = detectPlatformDetails(
              await page.content(),
              res ? await res.allHeaders() : {},
              cookies.map((c) => c.name),
            );
            platform = detection.platform;
            meta.platformSignals = detection.signals;
            meta.platformVariant = detection.variant;
            logger.info({ baseUrl, ...detection }, 'detected platform');
          }

          if (scanned.httpStatus && scanned.httpStatus >= 400) {
            const blocked = [401, 403, 429, 503].includes(scanned.httpStatus);
            scanned.error = `HTTP ${scanned.httpStatus}${blocked ? ' (possibly bot protection / rate limit)' : ''}`;
            return;
          }
          scanned.issues = await runAxe(page, pageType);
          if (after) await after(page, scanned);
        })(),
        timeout * 3,
        `${pageType} page`,
      );
    } catch (err) {
      scanned.error = errMessage(err);
      logger.warn({ url, pageType, err: scanned.error }, 'page scan failed');
    } finally {
      scanned.durationMs = Date.now() - t0;
      await page.close().catch(() => undefined);
    }
    pages.push(scanned);
    return scanned;
  }

  /** Try candidate URLs in order; a 404 result is discarded and the next candidate is tried. */
  async function visitFirst(
    pageType: PageType,
    urls: string[],
    after?: (page: Page, scanned: ScannedPage) => Promise<void>,
  ): Promise<ScannedPage | null> {
    const override = opts.overrides?.[pageType];
    const list = override ? [new URL(override, baseUrl).toString()] : [...new Set(urls)];
    for (const [i, url] of list.entries()) {
      const scanned = await visit(pageType, url, after);
      if (scanned?.httpStatus === 404 && i < list.length - 1) {
        pages.splice(pages.indexOf(scanned), 1);
        continue;
      }
      if (scanned || stopReason()) return scanned;
    }
    return null;
  }

  const pick = (type: PageType, ...lists: Array<string[] | undefined>): string | undefined => {
    const override = opts.overrides?.[type];
    if (override) return new URL(override, baseUrl).toString();
    for (const list of lists) {
      const hit = list?.find((u) => !visited.has(normalizePath(u) + new URL(u).search));
      if (hit) return hit;
    }
    return undefined;
  };
  const platformPaths = (type: PageType) =>
    (PLATFORM_PROFILES[platform].hints[type]?.paths ?? []).map((p) => new URL(p, baseUrl).toString());

  let homeLinks: ExtractedLink[] = [];
  let homeCandidates: Candidates = {};
  const selectorHits: Partial<Record<PageType, string[]>> = {};

  try {
    // 1) Home (with cookie banner visible), then dismiss the banner for the rest of the journey.
    const homePage = await visit('home', opts.overrides?.home ? new URL(opts.overrides.home, baseUrl).toString() : home, async (page, scanned) => {
      meta.consent = await dismissConsent(page);
      if (opts.reflowCheck ?? true) {
        const reflow = await runReflowCheck(page, 'home').catch(() => null);
        if (reflow) scanned.issues.push(reflow);
      }
      homeLinks = ((await page.evaluate(EXTRACT_LINKS_SCRIPT).catch(() => [])) as ExtractedLink[]) ?? [];
      const profile = PLATFORM_PROFILES[platform];
      selectorHits.category = await firstHrefFor(page, profile.hints.category?.linkSelector, baseUrl);
      selectorHits.product = await firstHrefFor(page, profile.hints.product?.linkSelector, baseUrl);
    });
    homeCandidates = collectCandidates(homeLinks, baseUrl, platform);

    // Legal pages + statement link, known from the home page links (recorded even if not scanned).
    for (const type of ['imprint', 'privacy', 'terms', 'withdrawal'] as PageType[]) {
      const url = homeCandidates[type]?.[0] ?? (platform === 'shopify' ? platformPaths(type)[0] : undefined);
      if (url) meta.legalPages[type] = url;
    }
    const statementLink = homePage && !homePage.error ? findStatementLink(homeLinks, baseUrl, platform) : undefined;
    if (statementLink) {
      meta.statement = {
        status: 'linked',
        url: resolveSameSite(statementLink.href, baseUrl)?.toString(),
        linkText: statementLink.text,
      };
    } else if (homePage && !homePage.error) {
      meta.statement = { status: 'missing' };
    }

    // 2) Category
    let categoryLinks: ExtractedLink[] = [];
    const productSelectorHitsOnCategory: string[] = [];
    {
      const categoryUrls = [
        ...(selectorHits.category ?? []).slice(0, 2),
        ...(homeCandidates.category ?? []).slice(0, 2),
        ...platformPaths('category'),
      ];
      await visitFirst('category', categoryUrls, async (page) => {
        categoryLinks = ((await page.evaluate(EXTRACT_LINKS_SCRIPT).catch(() => [])) as ExtractedLink[]) ?? [];
        productSelectorHitsOnCategory.push(
          ...(await firstHrefFor(page, PLATFORM_PROFILES[platform].hints.product?.linkSelector, baseUrl)),
        );
      });
    }
    const categoryCandidates = collectCandidates(categoryLinks, baseUrl, platform);

    // 3) Product (+ add to cart)
    const productUrl = pick(
      'product',
      productSelectorHitsOnCategory,
      categoryCandidates.product,
      selectorHits.product,
      homeCandidates.product,
    );
    if (productUrl) {
      await visit('product', productUrl, async (page, scanned) => {
        if (opts.addToCart ?? true) {
          const r = await addToCart(page, platform);
          meta.cart = { attempted: r.attempted, filled: false, method: r.method };
          scanned.notes!.push(r.ok ? `add-to-cart: ${r.method}` : `add-to-cart failed: ${r.error ?? 'unknown'}`);
        }
      });
    }

    // 4) Cart
    {
      await visitFirst('cart', [...(homeCandidates.cart ?? []), ...platformPaths('cart')], async (page, scanned) => {
        const filled = await isCartFilled(page, platform);
        meta.cart = { ...(meta.cart ?? { attempted: false, method: undefined }), filled };
        scanned.notes!.push(filled ? 'cart contains items' : 'cart appears empty');
      });
    }

    // 5) Checkout entry (never submitted)
    {
      await visitFirst('checkout', [...(homeCandidates.checkout ?? []), ...platformPaths('checkout')], async (_page, scanned) => {
        if (!meta.cart?.filled) scanned.notes!.push('checkout scanned without items in cart (may show cart/redirect)');
      });
    }

    // 6) Accessibility statement: linked page, or probe common paths.
    if (meta.statement.status === 'missing') {
      for (const p of STATEMENT_PROBE_PATHS[platform]) {
        if (stopReason() === 'deadline' || stopReason() === 'aborted') break;
        const probeUrl = new URL(p, baseUrl).toString();
        if (!allowed(probeUrl)) continue;
        await politeWait();
        const ok = await fetch(probeUrl, {
          headers: { 'User-Agent': userAgent },
          redirect: 'follow',
          signal: AbortSignal.timeout(10_000),
        })
          .then((r) => r.ok && normalizePath(r.url) !== '/')
          .catch(() => false);
        if (ok) {
          meta.statement = { status: 'found_not_linked', url: probeUrl };
          break;
        }
      }
    }
    if (meta.statement.url) {
      await visit('accessibility', meta.statement.url, async (page) => {
        const text = await page.locator('body').innerText({ timeout: 5_000 }).catch(() => '');
        meta.statement.signals = analyzeStatementText(text);
      });
    }

    // 7) Legal pages, 8) search — lowest priority, dropped first by the page limit.
    for (const type of PAGE_PRIORITY.filter((t) => ['imprint', 'privacy', 'terms', 'withdrawal'].includes(t))) {
      const url = pick(type, meta.legalPages[type] ? [meta.legalPages[type]!] : undefined);
      if (url) await visit(type, url);
    }
    const searchUrl = pick('search', platformPaths('search'));
    if (searchUrl) await visit('search', searchUrl);

    if (!meta.truncated) {
      const reason = stopReason();
      if (reason === 'deadline') meta.truncated = 'deadline';
    }
  } finally {
    opts.signal?.removeEventListener('abort', onAbort);
    await browser.close().catch(() => undefined);
  }

  if (opts.signal?.aborted) throw new Error(`scan aborted: ${String(opts.signal.reason ?? 'aborted')}`);

  meta.durationMs = Date.now() - started;
  return { siteUrl: baseUrl, platform, startedAt, finishedAt: new Date().toISOString(), pages, meta };
}
