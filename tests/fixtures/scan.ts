import { issueFingerprint } from '../../src/lib/fingerprint';
import type { Impact, PageType, ScanResult, ScannedIssue } from '../../src/types';

export function makeIssue(
  ruleId: string,
  selector: string,
  opts: { impact?: Impact; pageUrl?: string; pageType?: PageType; wcag?: string[] } = {},
): ScannedIssue {
  const pageUrl = opts.pageUrl ?? 'https://shop.example.de/';
  return {
    ruleId,
    impact: opts.impact ?? 'serious',
    help: `Help for ${ruleId}`,
    description: `Description for ${ruleId}`,
    helpUrl: `https://dequeuniversity.com/rules/axe/4.10/${ruleId}`,
    selector,
    html: '<div></div>',
    pageUrl,
    pageType: opts.pageType ?? 'home',
    wcag: opts.wcag ?? ['1.4.3'],
    fingerprint: issueFingerprint(ruleId, pageUrl, selector),
  };
}

export function makeScan(issues: ScannedIssue[]): ScanResult {
  return {
    siteUrl: 'https://shop.example.de',
    platform: 'shopify',
    startedAt: '2026-12-01T02:00:00.000Z',
    finishedAt: '2026-12-01T02:05:00.000Z',
    pages: [
      { url: 'https://shop.example.de/', pageType: 'home', title: 'Home', httpStatus: 200, issues },
      { url: 'https://shop.example.de/cart', pageType: 'cart', title: 'Cart', httpStatus: 200, issues: [] },
      { url: 'https://shop.example.de/checkout', pageType: 'checkout', error: 'Timeout 30000ms exceeded', issues: [] },
    ],
  };
}
