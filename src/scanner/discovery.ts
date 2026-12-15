import type { PageType, Platform, StatementCheck } from '../types';

/** A link as extracted from a rendered page. */
export interface ExtractedLink {
  href: string;
  text: string;
  /** Link is inside <footer> / role=contentinfo. */
  inFooter?: boolean;
  /** Link is inside <header>/<nav> / role=navigation|banner. */
  inNav?: boolean;
}

/** Lower-case and transliterate German umlauts so "Erklärung" matches "erklaerung". */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ')
    .trim();
}

interface Pattern {
  type: PageType;
  path?: RegExp;
  text?: RegExp;
}

/** Order matters: the first matching pattern wins (statement before privacy etc.). */
const LEGAL_PATTERNS: Pattern[] = [
  {
    type: 'accessibility',
    path: /barrierefrei|accessibility|toegankelijkheid|barrierefreiheitserklaerung/,
    text: /barrierefrei|accessibility( statement)?$|toegankelijkheid/,
  },
  {
    type: 'imprint',
    path: /impressum|imprint|legal-notice|colofon|anbieterkennzeichnung/,
    text: /^impressum$|^imprint$|legal notice|anbieterkennzeichnung|^colofon$/,
  },
  {
    type: 'privacy',
    path: /datenschutz|privacy|privacybeleid|dsgvo/,
    text: /datenschutz|privacy|privacybeleid/,
  },
  {
    type: 'withdrawal',
    path: /widerruf|withdrawal|refund-policy|cancellation|herroeping|ruecktritt/,
    text: /widerruf|right of withdrawal|cancellation policy|refund policy|herroeping|ruecktrittsrecht/,
  },
  {
    type: 'terms',
    path: /(^|[/_-])agb([/_.-]|$)|terms|conditions|geschaeftsbedingungen|algemene-voorwaarden/,
    text: /^agb$|allgemeine geschaeftsbedingungen|terms|conditions|algemene voorwaarden/,
  },
];

const JOURNEY_PATTERNS: Record<Platform, Pattern[]> = {
  shopify: [
    { type: 'cart', path: /^\/cart\/?$/ },
    { type: 'product', path: /\/products\/[^/]+\/?$/ },
    { type: 'category', path: /\/collections\/[^/]+\/?$/ },
  ],
  shopware: [
    { type: 'cart', path: /^\/checkout\/cart\/?$/ },
    { type: 'checkout', path: /^\/checkout\/(confirm|register)\/?$/ },
    // Shopware 6 SEO URLs carry the product number, e.g. /Mein-Produkt/SW10001
    { type: 'product', path: /\/(sw\d{4,}|[a-z]{2}\d{4,})\/?$|\/detail\/|\/detail\/index\/sarticle\// },
  ],
  woocommerce: [
    { type: 'cart', path: /^\/(cart|warenkorb)\/?$/ },
    { type: 'checkout', path: /^\/(checkout|kasse)\/?$/ },
    { type: 'product', path: /\/(product|produkt)\/[^/]+\/?$/ },
    { type: 'category', path: /\/(product-category|produkt-kategorie)\/[^/]+/ },
  ],
  generic: [
    { type: 'cart', path: /^\/(cart|warenkorb|basket|winkelwagen)\/?$/ },
    { type: 'checkout', path: /^\/(checkout|kasse)\/?$/ },
    { type: 'product', path: /\/(p|product|products|produkt|artikel|item)\/[^/]+\/?$|-p\d+(\.html)?$/ },
    { type: 'category', path: /\/(c|category|categories|kategorie|collections|shop)\/[^/]+/ },
  ],
};

const SKIP_EXTENSIONS = /\.(pdf|jpe?g|png|gif|webp|svg|zip|mp4|mp3|xml|json|txt|ics|docx?)$/i;

/** Resolve an href against the base URL, keeping only same-site http(s) URLs (www-insensitive). */
export function resolveSameSite(href: string, baseUrl: string): URL | null {
  if (!href || /^(mailto|tel|javascript|data):/i.test(href) || href.startsWith('#')) return null;
  let url: URL;
  try {
    url = new URL(href, baseUrl);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const strip = (h: string) => h.replace(/^www\./, '');
  if (strip(url.hostname) !== strip(new URL(baseUrl).hostname)) return null;
  if (SKIP_EXTENSIONS.test(url.pathname)) return null;
  url.hash = '';
  return url;
}

/** Classify a link into a page type, or null if it is not interesting. Pure function. */
export function classifyLink(link: ExtractedLink, baseUrl: string, platform: Platform): PageType | null {
  const url = resolveSameSite(link.href, baseUrl);
  if (!url) return null;
  const path = normalizeText(decodeURIComponent(url.pathname));
  const text = normalizeText(link.text ?? '');
  if (path === '/' || path === '') return null;
  // Legal paths are matched on the last path segment only, so "/products/terms-sneaker" is not "terms".
  const lastSegment = `/${path.split('/').filter(Boolean).pop() ?? ''}`;
  const looksLikeProduct = /\/(products?|produkt|p)\//.test(path);

  for (const p of LEGAL_PATTERNS) {
    if (looksLikeProduct) break;
    if ((p.path && p.path.test(lastSegment)) || (p.text && text.length <= 60 && p.text.test(text))) return p.type;
  }
  const patterns = [...JOURNEY_PATTERNS[platform], ...(platform === 'generic' ? [] : JOURNEY_PATTERNS.generic)];
  for (const p of patterns) {
    if (p.path && p.path.test(path)) return p.type;
  }
  return null;
}

export type Candidates = Partial<Record<PageType, string[]>>;

/**
 * Group links into candidate URLs per page type (deduplicated, order-preserving).
 * Legal links found in the footer are ranked first; category links in navigation are ranked first.
 */
export function collectCandidates(links: ExtractedLink[], baseUrl: string, platform: Platform): Candidates {
  const ranked = new Map<PageType, Array<{ url: string; rank: number; idx: number }>>();
  links.forEach((link, idx) => {
    const type = classifyLink(link, baseUrl, platform);
    if (!type) return;
    const url = resolveSameSite(link.href, baseUrl)!.toString();
    const isLegal = ['accessibility', 'imprint', 'privacy', 'terms', 'withdrawal'].includes(type);
    const rank = isLegal ? (link.inFooter ? 0 : 1) : type === 'category' ? (link.inNav ? 0 : 1) : 0;
    const list = ranked.get(type) ?? [];
    if (!list.some((x) => x.url === url)) list.push({ url, rank, idx });
    ranked.set(type, list);
  });
  const out: Candidates = {};
  for (const [type, list] of ranked) {
    out[type] = list.sort((a, b) => a.rank - b.rank || a.idx - b.idx).map((x) => x.url);
  }
  return out;
}

/** Find the accessibility statement link among links (footer links preferred). */
export function findStatementLink(links: ExtractedLink[], baseUrl: string, platform: Platform): ExtractedLink | undefined {
  const matches = links.filter((l) => classifyLink(l, baseUrl, platform) === 'accessibility');
  return matches.find((l) => l.inFooter) ?? matches[0];
}

/** Content heuristics for a loaded statement page. Pure function on the page's visible text. */
export function analyzeStatementText(text: string): NonNullable<StatementCheck['signals']> {
  const t = normalizeText(text);
  return {
    mentionsBfsg: /bfsg|barrierefreiheitsstaerkungsgesetz|european accessibility act|\beaa\b|richtlinie \(eu\) 2019\/882/.test(t),
    hasContact: /[\w.+-]+@[\w-]+\.[\w.]+|kontakt|contact|feedback|telefon/.test(t),
    mentionsMarketSurveillance: /marktueberwachung|mlbf|market surveillance|schlichtung/.test(t),
  };
}

/** Text patterns indicating an empty cart (DE/EN/NL). */
export function looksLikeEmptyCart(text: string): boolean {
  const t = normalizeText(text);
  return /warenkorb ist (noch )?leer|ihr warenkorb ist leer|keine artikel im warenkorb|your cart is (currently )?empty|cart is empty|winkelwagen is leeg|der warenkorb ist leer/.test(t);
}

/**
 * Journey + legal page priority. When the page limit is reached, later entries are dropped first.
 */
export const PAGE_PRIORITY: PageType[] = [
  'home',
  'category',
  'product',
  'cart',
  'checkout',
  'accessibility',
  'imprint',
  'privacy',
  'terms',
  'withdrawal',
  'search',
];
