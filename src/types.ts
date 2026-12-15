/**
 * Core domain types shared by scanner, diffing, and reporting.
 * These are deliberately decoupled from Prisma models so the pure logic
 * (diff, WCAG mapping, report rendering) is testable without a database.
 */

export type Platform = 'shopify' | 'shopware' | 'woocommerce' | 'generic';

/** Journey pages first, then legal / statement pages. Keep in sync with the Prisma `PageType` enum. */
export type PageType =
  | 'home'
  | 'category'
  | 'product'
  | 'search'
  | 'cart'
  | 'checkout'
  | 'accessibility'
  | 'imprint'
  | 'privacy'
  | 'terms'
  | 'withdrawal'
  | 'other';

export const PAGE_TYPES: PageType[] = [
  'home',
  'category',
  'product',
  'search',
  'cart',
  'checkout',
  'accessibility',
  'imprint',
  'privacy',
  'terms',
  'withdrawal',
  'other',
];

/** Legal pages a German B2C shop is expected to have (Impressum, Datenschutz, AGB, Widerruf). */
export const LEGAL_PAGE_TYPES: PageType[] = ['imprint', 'privacy', 'terms', 'withdrawal'];

export type Impact = 'minor' | 'moderate' | 'serious' | 'critical';

export const IMPACT_ORDER: Impact[] = ['critical', 'serious', 'moderate', 'minor'];

export type WcagLevel = 'A' | 'AA' | 'AAA';

export interface LocalizedText {
  en: string;
  de: string;
}

/** How far automated tools (axe-core) can cover a criterion. */
export type Testability = 'automated' | 'partial' | 'manual';

/** Relevance for a B2C shop journey under BFSG (used for prioritisation, not a legal rating). */
export type BfsgPriority = 'high' | 'medium' | 'low';

export interface WcagCriterion {
  /** e.g. "1.4.3" */
  id: string;
  level: WcagLevel;
  /** WCAG version in which the criterion was introduced */
  version: '2.0' | '2.1' | '2.2';
  title: LocalizedText;
  /** Corresponding EN 301 549 clause for web content (chapter 9), referenced by BFSG/BFSGV. */
  en301549: string;
  /** WCAG principle: 1 perceivable, 2 operable, 3 understandable, 4 robust. */
  principle: 1 | 2 | 3 | 4;
  testability: Testability;
  bfsgPriority: BfsgPriority;
  /** Generic remediation guidance for the criterion. */
  guidance: LocalizedText;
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
  /** Free-form crawler notes, e.g. "cart filled via add-to-cart", "skipped: robots.txt". */
  notes?: string[];
  durationMs?: number;
  issues: ScannedIssue[];
}

export type StatementStatus = 'linked' | 'found_not_linked' | 'missing' | 'unknown';

/** Result of the Barrierefreiheitserklärung (accessibility statement) check. */
export interface StatementCheck {
  status: StatementStatus;
  url?: string;
  /** Visible link text, if linked from the home page. */
  linkText?: string;
  /** Content heuristics, only set if the statement page was loaded. */
  signals?: {
    mentionsBfsg: boolean;
    hasContact: boolean;
    mentionsMarketSurveillance: boolean;
  };
}

/** Crawl metadata stored alongside the scan (persisted as JSON). */
export interface CrawlMeta {
  platformSignals: string[];
  platformVariant?: string;
  consent?: { dismissed: boolean; cmp?: string };
  cart?: { attempted: boolean; filled: boolean; method?: string };
  robots?: { fetched: boolean; respected: boolean; crawlDelayMs?: number; skipped: string[] };
  legalPages: Partial<Record<PageType, string>>;
  statement: StatementCheck;
  /** True if the scan-level deadline or page limit stopped the crawl early. */
  truncated?: 'deadline' | 'page-limit';
  /** Wall-clock duration of the crawl. */
  durationMs?: number;
}

export interface ScanResult {
  siteUrl: string;
  platform: Platform;
  startedAt: string;
  finishedAt: string;
  pages: ScannedPage[];
  meta?: CrawlMeta;
}

/** Per-site manual check result (the checklist axe cannot cover). */
export type ManualCheckStatus = 'open' | 'pass' | 'fail' | 'not_applicable';

export interface ManualCheckResult {
  status: ManualCheckStatus;
  note?: string;
  updatedAt?: string;
}

/** White-label branding applied to reports, e-mails and the statement draft. */
export interface Branding {
  name: string;
  logoUrl?: string;
  primaryColor: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  footerText?: string;
}
