import type { Browser, Page } from 'playwright';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import type { PageType, Platform, ScanResult, ScannedPage } from '../types';
import { runAxe } from './axeRunner';
import { detectPlatform, PLATFORM_PROFILES } from './platforms';

export interface CrawlOptions {
  platform?: Platform;
  /** Explicit per-page-type URL overrides (absolute or relative to baseUrl). */
  overrides?: Partial<Record<PageType, string>>;
  maxPages?: number;
  timeoutMs?: number;
}

const PAGE_ORDER: PageType[] = ['home', 'category', 'product', 'cart', 'checkout'];

async function discoverLink(page: Page, selector: string, baseUrl: string): Promise<string | null> {
  const href = await page
    .locator(selector)
    .first()
    .getAttribute('href', { timeout: 2_000 })
    .catch(() => null);
  if (!href) return null;
  const url = new URL(href, baseUrl);
  // stay on the same host
  return url.host === new URL(baseUrl).host ? url.toString() : null;
}

/**
 * Crawl the key shop journey (home → category → product → cart → checkout) and run axe on each page.
 *
 * TODO: add-to-cart step so cart/checkout are scanned non-empty.
 * TODO: cookie-banner handling (scan with banner, then dismissed).
 * TODO: respect robots.txt / rate limiting; additional templates (search, account, legal pages).
 * TODO: mobile viewport pass (reflow 1.4.10).
 */
export async function crawlSite(baseUrl: string, opts: CrawlOptions = {}): Promise<ScanResult> {
  const cfg = env();
  const timeout = opts.timeoutMs ?? cfg.SCAN_PAGE_TIMEOUT_MS;
  const maxPages = opts.maxPages ?? cfg.SCAN_MAX_PAGES;
  const startedAt = new Date().toISOString();

  const { chromium } = await import('playwright');
  const browser: Browser = await chromium.launch();
  const context = await browser.newContext({ userAgent: cfg.SCAN_USER_AGENT, locale: 'de-DE' });
  const page = await context.newPage();
  page.setDefaultTimeout(timeout);

  const pages: ScannedPage[] = [];
  const visitedByType = new Map<PageType, string>();
  let platform: Platform = opts.platform ?? 'generic';

  try {
    for (const pageType of PAGE_ORDER) {
      if (pages.length >= maxPages) break;
      const profile = PLATFORM_PROFILES[platform];
      const hint = profile.hints[pageType];

      let url: string | null = opts.overrides?.[pageType]
        ? new URL(opts.overrides[pageType]!, baseUrl).toString()
        : null;

      if (!url && hint?.linkSelector && hint.discoverFrom && visitedByType.has(hint.discoverFrom)) {
        await page.goto(visitedByType.get(hint.discoverFrom)!, { waitUntil: 'domcontentloaded' });
        url = await discoverLink(page, hint.linkSelector, baseUrl);
      }
      if (!url && hint?.paths?.length) url = new URL(hint.paths[0], baseUrl).toString();
      if (!url) continue;

      const scanned: ScannedPage = { url, pageType, issues: [] };
      try {
        const res = await page.goto(url, { waitUntil: 'load' });
        scanned.httpStatus = res?.status();
        scanned.title = await page.title();
        scanned.url = page.url();

        if (pageType === 'home' && platform === 'generic' && !opts.platform) {
          platform = detectPlatform(await page.content(), res ? await res.allHeaders() : {});
          logger.info({ baseUrl, platform }, 'detected platform');
        }
        scanned.issues = await runAxe(page, pageType);
        visitedByType.set(pageType, scanned.url);
      } catch (err) {
        scanned.error = err instanceof Error ? err.message : String(err);
        logger.warn({ url, err: scanned.error }, 'page scan failed');
      }
      pages.push(scanned);
    }
  } finally {
    await browser.close();
  }

  return { siteUrl: baseUrl, platform, startedAt, finishedAt: new Date().toISOString(), pages };
}
