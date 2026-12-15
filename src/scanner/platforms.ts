import type { PageType, Platform } from '../types';

/**
 * Platform-specific crawl knowledge. For each page type we provide:
 *  - `paths`: fixed candidate paths (tried when discovery finds nothing), and/or
 *  - `linkSelector`: a CSS selector to discover a link on an already-loaded page (`discoverFrom`).
 * Pure data + pure functions only (no IO), so it is unit-testable.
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
  /** Add-to-cart buttons on a product page, tried in order. */
  addToCartSelectors: string[];
  /** Selectors that indicate a non-empty cart on the cart page. */
  cartItemSelectors: string[];
}

export const PLATFORM_PROFILES: Record<Platform, PlatformProfile> = {
  shopify: {
    platform: 'shopify',
    hints: {
      home: { paths: ['/'] },
      category: {
        paths: ['/collections/all'],
        linkSelector: 'header a[href*="/collections/"], nav a[href*="/collections/"], a[href*="/collections/"]',
        discoverFrom: 'home',
      },
      product: {
        linkSelector: 'main a[href*="/products/"], a[href*="/products/"]',
        discoverFrom: 'category',
      },
      search: { paths: ['/search?q=a'] },
      cart: { paths: ['/cart'] },
      checkout: { paths: ['/checkout'] },
      imprint: { paths: ['/policies/legal-notice'] },
      privacy: { paths: ['/policies/privacy-policy'] },
      terms: { paths: ['/policies/terms-of-service'] },
      withdrawal: { paths: ['/policies/refund-policy'] },
    },
    addToCartSelectors: [
      'form[action*="/cart/add"] button[type="submit"]:not([disabled])',
      'form[action*="/cart/add"] [name="add"]:not([disabled])',
      'button[name="add"]:not([disabled])',
    ],
    cartItemSelectors: ['form[action*="/cart"] [name^="updates"]', '.cart-item', '.cart__item', 'cart-items .cart-item', '[data-cart-item]'],
  },
  shopware: {
    platform: 'shopware',
    hints: {
      home: { paths: ['/'] },
      category: {
        linkSelector:
          '.main-navigation-link[href]:not([href$="/"]), .navigation--link[href]:not(.is--home), nav.main-navigation a[href]',
        discoverFrom: 'home',
      },
      product: {
        linkSelector: '.product-box a.product-name, .product-box a.product-image-link, .product--box a.product--title, .product--box a.product--image',
        discoverFrom: 'category',
      },
      search: { paths: ['/search?search=a'] },
      cart: { paths: ['/checkout/cart'] },
      checkout: { paths: ['/checkout/confirm'] },
    },
    addToCartSelectors: [
      'form.buy-widget button.btn-buy:not([disabled])',
      'button.btn-buy:not([disabled])',
      '.buybox--button:not([disabled])',
    ],
    cartItemSelectors: ['.line-item', '.cart-item', '.row--product', '.line-item-product'],
  },
  woocommerce: {
    platform: 'woocommerce',
    hints: {
      home: { paths: ['/'] },
      category: {
        paths: ['/shop/'],
        linkSelector: 'a[href*="/product-category/"], a[href*="/produkt-kategorie/"]',
        discoverFrom: 'home',
      },
      product: {
        linkSelector:
          'a.woocommerce-LoopProduct-link, .products a[href*="/product/"], .products a[href*="/produkt/"], a[href*="/product/"], .wc-block-grid__product-link',
        discoverFrom: 'category',
      },
      search: { paths: ['/?s=a&post_type=product'] },
      cart: { paths: ['/cart/', '/warenkorb/'] },
      checkout: { paths: ['/checkout/', '/kasse/'] },
    },
    addToCartSelectors: [
      'form.cart button.single_add_to_cart_button:not(.disabled):not([disabled])',
      'button.single_add_to_cart_button',
      '.wc-block-components-product-button__button',
    ],
    cartItemSelectors: ['.woocommerce-cart-form .cart_item', 'tr.cart_item', '.wc-block-cart-items__row', '.wc-block-cart-item'],
  },
  generic: {
    platform: 'generic',
    hints: {
      home: { paths: ['/'] },
    },
    addToCartSelectors: [
      'form[action*="cart"] button[type="submit"]',
      'button[name*="add-to-cart" i]',
      'button[class*="add-to-cart" i]',
      'button[class*="addtocart" i]',
    ],
    cartItemSelectors: ['[class*="cart-item" i]', '[class*="line-item" i]'],
  },
};

/** Paths probed for an accessibility statement when none is linked from the home page. */
export const STATEMENT_PROBE_PATHS: Record<Platform, string[]> = {
  shopify: ['/pages/barrierefreiheit', '/pages/barrierefreiheitserklaerung', '/pages/erklaerung-zur-barrierefreiheit', '/pages/accessibility'],
  shopware: ['/barrierefreiheit', '/barrierefreiheitserklaerung', '/erklaerung-zur-barrierefreiheit', '/accessibility'],
  woocommerce: ['/barrierefreiheit/', '/barrierefreiheitserklaerung/', '/erklaerung-zur-barrierefreiheit/', '/accessibility/'],
  generic: ['/barrierefreiheit', '/barrierefreiheitserklaerung', '/erklaerung-zur-barrierefreiheit', '/accessibility'],
};

export interface PlatformDetection {
  platform: Platform;
  /** e.g. "shopware6", "shopware5" */
  variant?: string;
  /** Human-readable evidence used for the decision (shown in reports/logs). */
  signals: string[];
}

/** Detect the shop platform from home page HTML, response headers and cookie names. Pure function. */
export function detectPlatformDetails(
  html: string,
  headers: Record<string, string> = {},
  cookieNames: string[] = [],
): PlatformDetection {
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]));
  const cookies = cookieNames.map((c) => c.toLowerCase());

  // Shopify
  const shopify: string[] = [];
  if (h['x-shopid']) shopify.push('header:x-shopid');
  if (h['x-shopify-stage']) shopify.push('header:x-shopify-stage');
  if (/shopify/i.test(h['powered-by'] ?? '')) shopify.push('header:powered-by');
  if (/cdn\.shopify\.com/i.test(html)) shopify.push('html:cdn.shopify.com');
  if (/Shopify\.theme|window\.Shopify\b|Shopify\.shop\s*=/i.test(html)) shopify.push('html:Shopify global');
  if (cookies.some((c) => c === '_shopify_y' || c === '_shopify_s' || c === 'cart_currency')) shopify.push('cookie:_shopify');
  if (shopify.length) return { platform: 'shopify', signals: shopify };

  // Shopware 6
  const sw6: string[] = [];
  if (h['sw-version-id'] || h['sw-context-token'] || h['sw-invalidation-states']) sw6.push('header:sw-*');
  if (/\/bundles\/storefront\//i.test(html)) sw6.push('html:/bundles/storefront/');
  if (/frontend\.checkout\.cart\.page|data-off-canvas-cart|window\.router\s*=/i.test(html)) sw6.push('html:storefront router');
  if (cookies.some((c) => c === 'sw-states' || c === 'sw-cache-hash' || c === 'sw-currency')) sw6.push('cookie:sw-*');
  if (sw6.length) return { platform: 'shopware', variant: 'shopware6', signals: sw6 };

  // Shopware 5
  const sw5: string[] = [];
  if (/\/themes\/Frontend\//i.test(html)) sw5.push('html:/themes/Frontend/');
  if (/\/web\/cache\/\d+_[0-9a-f]+\.(css|js)/i.test(html)) sw5.push('html:/web/cache/');
  if (/StateManager\.init|jQuery\.publish\('plugin\/sw/i.test(html)) sw5.push('html:Shopware 5 StateManager');
  if (sw5.length) return { platform: 'shopware', variant: 'shopware5', signals: sw5 };

  // WooCommerce
  const woo: string[] = [];
  if (/wp-content\/plugins\/woocommerce/i.test(html)) woo.push('html:woocommerce plugin assets');
  if (/class="[^"]*\bwoocommerce(-page|-no-js|-js)?\b/i.test(html)) woo.push('html:woocommerce body class');
  if (/wc_add_to_cart_params|wc-blocks|wc-block-/i.test(html)) woo.push('html:wc scripts/blocks');
  if (cookies.some((c) => c.startsWith('woocommerce_') || c.startsWith('wp_woocommerce_session'))) woo.push('cookie:woocommerce');
  if (woo.length) return { platform: 'woocommerce', signals: woo };

  // Weak signals (plain mentions) only after all strong signals failed.
  if (/<meta[^>]+generator[^>]+shopware/i.test(html) || /shopware/i.test(html)) {
    return { platform: 'shopware', signals: ['html:shopware'] };
  }
  if (/woocommerce/i.test(html)) return { platform: 'woocommerce', signals: ['html:woocommerce'] };

  return { platform: 'generic', signals: [] };
}

/** Back-compat helper returning just the platform. */
export function detectPlatform(html: string, headers: Record<string, string> = {}): Platform {
  return detectPlatformDetails(html, headers).platform;
}

/** Resolve fixed candidate URLs for a platform (no network). Site-level overrides win. */
export function resolveStaticUrls(
  baseUrl: string,
  platform: Platform,
  overrides: Partial<Record<PageType, string>> = {},
  types: PageType[] = ['home', 'category', 'product', 'cart', 'checkout'],
): Array<{ pageType: PageType; url: string }> {
  const profile = PLATFORM_PROFILES[platform];
  const out: Array<{ pageType: PageType; url: string }> = [];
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
