import { describe, expect, it } from 'vitest';
import { detectPlatform, resolveStaticUrls } from '../src/scanner/platforms';

describe('detectPlatform', () => {
  it('detects Shopify, Shopware, WooCommerce and falls back to generic', () => {
    expect(detectPlatform('<script src="https://cdn.shopify.com/s/files/x.js"></script>')).toBe('shopify');
    expect(detectPlatform('<html>', { 'X-ShopId': '123' })).toBe('shopify');
    expect(detectPlatform('<meta name="generator" content="Shopware">')).toBe('shopware');
    expect(detectPlatform('<body class="home woocommerce-page">')).toBe('woocommerce');
    expect(detectPlatform('<html><body>Hello</body></html>')).toBe('generic');
  });
});

describe('resolveStaticUrls', () => {
  it('returns platform-specific fixed paths', () => {
    expect(resolveStaticUrls('https://shop.example.de', 'shopify')).toEqual([
      { pageType: 'home', url: 'https://shop.example.de/' },
      { pageType: 'category', url: 'https://shop.example.de/collections/all' },
      { pageType: 'cart', url: 'https://shop.example.de/cart' },
      { pageType: 'checkout', url: 'https://shop.example.de/checkout' },
    ]);
    const sw = resolveStaticUrls('https://sw.example.de', 'shopware').map((x) => x.url);
    expect(sw).toContain('https://sw.example.de/checkout/cart');
  });

  it('applies site-level overrides', () => {
    const urls = resolveStaticUrls('https://woo.example.de', 'woocommerce', { product: '/produkt/tasse/' });
    expect(urls.find((u) => u.pageType === 'product')?.url).toBe('https://woo.example.de/produkt/tasse/');
    expect(urls.find((u) => u.pageType === 'cart')?.url).toBe('https://woo.example.de/cart/');
  });
});
