import type { PageType, Platform } from '../types';

/**
 * Platform-specific URL hints. For each page type we provide either:
 *  - `paths`: fixed candidate paths tried in order, or
 *  - `linkSelector`: a CSS selector used to discover a link on an already-loaded page (home/category).
 * Checkout usually requires a filled cart — the crawler adds a product to cart first when
 * `addToCartSelector` is known (TODO: implement add-to-cart flow).
 */
export interface PageHint {
  paths?: string[];
  linkSelector?: string;
  /** Page type on which to look for `linkSelector`. */
  discoverFrom?: PageType;
}

export interface PlatformProfile {
  platform: Platform;
  hints: Partial<Record<PageType, PageHint>>;
  addToCartSelector?: string;
}

export const PLATFORM_PROFILES: Record<Platform, PlatformProfile> = {
  shopify: {
    platform: 'shopify',
    hints: {
      home: { paths: ['/'] },
      category: { paths: ['/collections/all'], linkSelector: 'a[href*="/collections/"]', discoverFrom: 'home' },
      product: { linkSelector: 'a[href*="/products/"]', discoverFrom: 'category' },
      cart: { paths: ['/cart'] },
      checkout: { paths: ['/checkout'] },
    },
    addToCartSelector: 'form[action*="/cart/add"] [type="submit"]',
  },
  shopware: {
    platform: 'shopware',
    hints: {
      home: { paths: ['/'] },
      category: { linkSelector: '.main-navigation-link, nav a[href]:not([href="/"])', discoverFrom: 'home' },
      product: { linkSelector: '.product-box a.product-name, .product-image-link', discoverFrom: 'category' },
      cart: { paths: ['/checkout/cart'] },
      checkout: { paths: ['/checkout/confirm', '/checkout/register'] },
    },
    addToCartSelector: '.btn-buy',
  },
  woocommerce: {
    platform: 'woocommerce',
    hints: {
      home: { paths: ['/'] },
      category: { paths: ['/shop/'], linkSelector: 'a[href*="/product-category/"]', discoverFrom: 'home' },
      product: { linkSelector: 'a.woocommerce-LoopProduct-link, a[href*="/product/"]', discoverFrom: 'category' },
      cart: { paths: ['/cart/', '/warenkorb/'] },
      checkout: { paths: ['/checkout/', '/kasse/'] },
    },
    addToCartSelector: 'button.single_add_to_cart_button',
  },
  generic: {
    platform: 'generic',
    hints: {
      home: { paths: ['/'] },
      // TODO: generic heuristics (sitemap.xml, schema.org Product markup)
    },
  },
};

/** Detect the shop platform from home page HTML (and optionally response headers). Pure function. */
export function detectPlatform(html: string, headers: Record<string, string> = {}): Platform {
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  if (h['x-shopid'] || h['x-shopify-stage'] || /cdn\.shopify\.com|Shopify\.theme/i.test(html)) return 'shopify';
  if (h['sw-version-id'] || h['sw-context-token'] || /shopware/i.test(html)) return 'shopware';
  if (/woocommerce|wp-content\/plugins\/woocommerce/i.test(html)) return 'woocommerce';
  return 'generic';
}

/** Resolve fixed candidate URLs for a platform (no network). Site-level overrides win. */
export function resolveStaticUrls(
  baseUrl: string,
  platform: Platform,
  overrides: Partial<Record<PageType, string>> = {},
): Array<{ pageType: PageType; url: string }> {
  const profile = PLATFORM_PROFILES[platform];
  const out: Array<{ pageType: PageType; url: string }> = [];
  const types: PageType[] = ['home', 'category', 'product', 'cart', 'checkout'];
  for (const pageType of types) {
    const override = overrides[pageType];
    if (override) {
      out.push({ pageType, url: new URL(override, baseUrl).toString() });
      continue;
    }
    const first = profile.hints[pageType]?.paths?.[0];
    if (first) out.push({ pageType, url: new URL(first, baseUrl).toString() });
  }
  return out;
}
