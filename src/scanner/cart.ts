import type { Page } from 'playwright';
import type { Platform } from '../types';
import { looksLikeEmptyCart } from './discovery';
import { PLATFORM_PROFILES } from './platforms';

export interface AddToCartResult {
  attempted: boolean;
  ok: boolean;
  method?: string;
  error?: string;
}

/**
 * Shopify: add the first available variant via the public AJAX Cart API
 * (`/products/<handle>.js` + `/cart/add.js`). Independent of the theme markup.
 * Evaluated as a string so bundler helpers never leak into the browser context.
 */
const SHOPIFY_ADD_SCRIPT = `(async () => {
  const form = document.querySelector('form[action*="/cart/add"]');
  let body;
  if (form && form.querySelector('[name="id"]') && form.querySelector('[name="id"]').value) {
    body = new FormData(form);
    if (!body.get('quantity')) body.set('quantity', '1');
  } else {
    const path = location.pathname.replace(/\\/$/, '');
    const res = await fetch(path + '.js', { headers: { Accept: 'application/json' } });
    if (!res.ok) return { ok: false, error: 'product json ' + res.status };
    const product = await res.json();
    const variant = (product.variants || []).find((v) => v.available) || (product.variants || [])[0];
    if (!variant) return { ok: false, error: 'no variant' };
    body = JSON.stringify({ items: [{ id: variant.id, quantity: 1 }] });
  }
  const res = await fetch('/cart/add.js', {
    method: 'POST',
    body,
    headers: typeof body === 'string' ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
  });
  return { ok: res.ok, error: res.ok ? undefined : 'cart/add.js ' + res.status };
})()`;

/** WooCommerce variable products: pick the first real option in every attribute select. */
const WOO_SELECT_VARIATIONS_SCRIPT = `(() => {
  const selects = document.querySelectorAll('form.variations_form select');
  selects.forEach((s) => {
    const opt = Array.from(s.options).find((o) => o.value && !o.disabled);
    if (opt) { s.value = opt.value; s.dispatchEvent(new Event('change', { bubbles: true })); }
  });
  return selects.length;
})()`;

async function clickFirstVisible(page: Page, selectors: string[]): Promise<string | null> {
  for (const sel of selectors) {
    const loc = page.locator(sel).first();
    if (await loc.isVisible().catch(() => false)) {
      await loc.scrollIntoViewIfNeeded({ timeout: 2_000 }).catch(() => undefined);
      await loc.click({ timeout: 5_000 });
      return sel;
    }
  }
  return null;
}

/**
 * Best-effort add-to-cart on an already-loaded product page so that cart and checkout are scanned
 * non-empty. Never places an order and never submits checkout forms.
 */
export async function addToCart(page: Page, platform: Platform): Promise<AddToCartResult> {
  try {
    if (platform === 'shopify') {
      const r = (await page.evaluate(SHOPIFY_ADD_SCRIPT)) as { ok: boolean; error?: string };
      return { attempted: true, ok: r.ok, method: 'shopify-ajax-cart-api', error: r.error };
    }
    if (platform === 'woocommerce') {
      await page.evaluate(WOO_SELECT_VARIATIONS_SCRIPT).catch(() => 0);
      await page.waitForTimeout(700);
    }
    const profile = PLATFORM_PROFILES[platform];
    let used = await clickFirstVisible(page, profile.addToCartSelectors);
    if (!used) {
      const byText = page
        .getByRole('button', { name: /in den warenkorb|zum warenkorb hinzuf|add to (cart|bag|basket)|in den einkaufswagen|in winkelwagen/i })
        .first();
      if (await byText.isVisible().catch(() => false)) {
        await byText.click({ timeout: 5_000 });
        used = 'button-by-text';
      }
    }
    if (!used) return { attempted: true, ok: false, error: 'no add-to-cart button found' };
    // Either a full form POST (Woo classic) or an AJAX request + off-canvas (Shopware, themes).
    await page.waitForLoadState('networkidle', { timeout: 8_000 }).catch(() => undefined);
    await page.waitForTimeout(1_000);
    return { attempted: true, ok: true, method: `click:${used}` };
  } catch (err) {
    return { attempted: true, ok: false, error: err instanceof Error ? err.message.split('\n')[0] : String(err) };
  }
}

/** Inspect the loaded cart page: does it contain line items? */
export async function isCartFilled(page: Page, platform: Platform): Promise<boolean> {
  const profile = PLATFORM_PROFILES[platform];
  for (const sel of profile.cartItemSelectors) {
    if ((await page.locator(sel).count().catch(() => 0)) > 0) return true;
  }
  const text = await page.locator('main, body').first().innerText({ timeout: 3_000 }).catch(() => '');
  return text.length > 0 && !looksLikeEmptyCart(text) && platform !== 'generic';
}
