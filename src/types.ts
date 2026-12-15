/**
 * Core domain types shared by scanner, diffing, and reporting.
 * These are deliberately decoupled from Prisma models so the pure logic
 * (diff, WCAG mapping, report rendering) is testable without a database.
 */

export type Platform = 'shopify' | 'shopware' | 'woocommerce' | 'generic';

export type PageType = 'home' | 'category' | 'product' | 'cart' | 'checkout' | 'other';

export type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

export const IMPACT_ORDER: Impact[] = ['critical', 'serious', 'moderate', 'minor'];

export type WcagLevel = 'A' | 'AA' | 'AAA';

export interface WcagCriterion {
  /** e.g. "1.4.3" */
  id: string;
  level: WcagLevel;
  /** WCAG version in which the criterion was introduced */
  version: '2.0' | '2.1' | '2.2';
  title: { en: string; de: string };
  /** Corresponding EN 301 549 clause for web content (chapter 9), referenced by BFSG/BFSGV. */
  en301549: string;
}

/** A single axe violation node, normalised. */
export interface ScannedIssue {
  ruleId: string;
  impact: Impact;
  help: string;
  description: string;
  helpUrl?: string;
  selector: string;
  html?: string;
  pageUrl: string;
  pageType: PageType;
  /** WCAG criterion IDs, e.g. ["1.4.3"] */
  wcag: string[];
  /** Stable identity for diffing across scans. */
  fingerprint: string;
}

export interface ScannedPage {
  url: string;
  pageType: PageType;
  title?: string;
  httpStatus?: number;
  error?: string;
  issues: ScannedIssue[];
}

export interface ScanResult {
  siteUrl: string;
  platform: Platform;
  startedAt: string;
  finishedAt: string;
  pages: ScannedPage[];
}
