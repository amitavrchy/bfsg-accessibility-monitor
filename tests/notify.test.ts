import { describe, expect, it } from 'vitest';
import { renderScanEmail } from '../src/notify/templates';
import { isAllowedWebhookUrl, notifyBackoffMs, signWebhook, verifyWebhook } from '../src/notify/webhook';

describe('webhook signing', () => {
  it('verifies valid signatures and rejects tampering', () => {
    const sig = signWebhook('secret-secret-secret', '1700000000', '{"a":1}');
    expect(sig).toMatch(/^sha256=[0-9a-f]{64}$/);
    expect(verifyWebhook('secret-secret-secret', '1700000000', '{"a":1}', sig)).toBe(true);
    expect(verifyWebhook('secret-secret-secret', '1700000000', '{"a":2}', sig)).toBe(false);
    expect(verifyWebhook('secret-secret-secret', '1700000001', '{"a":1}', sig)).toBe(false);
    expect(verifyWebhook('other-other-other-x', '1700000000', '{"a":1}', sig)).toBe(false);
  });

  it('blocks private webhook targets unless allowed', () => {
    expect(isAllowedWebhookUrl('https://hooks.example.com/x')).toBe(true);
    for (const u of ['http://localhost:3000', 'http://127.0.0.1/x', 'http://10.0.0.5/', 'http://192.168.1.1/', 'http://169.254.169.254/', 'ftp://example.com', 'not a url']) {
      expect(isAllowedWebhookUrl(u), u).toBe(false);
    }
    expect(isAllowedWebhookUrl('http://localhost:3000', true)).toBe(true);
  });

  it('backs off exponentially with a cap', () => {
    expect(notifyBackoffMs(1)).toBe(5_000);
    expect(notifyBackoffMs(3)).toBe(20_000);
    expect(notifyBackoffMs(30)).toBe(30 * 60_000);
  });
});

describe('scan e-mail', () => {
  const base = { siteName: 'Shop', siteUrl: 'https://shop.de', brandName: 'Agentur <X>' };
  it('renders German completed mail with disclaimer and escapes html', () => {
    const m = renderScanEmail({ ...base, locale: 'de', summary: { new: 2, resolved: 1, persisting: 3, regressed: 0, issues: 5, score: 80 }, reportLinks: [{ label: 'PDF', url: 'https://x/y?a=1&b=2' }] });
    expect(m.subject).toContain('2');
    expect(m.text).toContain('https://x/y?a=1&b=2');
    expect(m.html).toContain('&lt;X&gt;');
    expect(m.html).toContain('a=1&amp;b=2');
    expect(m.text.toLowerCase()).toContain('rechtsberatung');
  });
  it('renders the failure variant', () => {
    const m = renderScanEmail({ ...base, locale: 'en', failed: true, error: 'boom' });
    expect(m.subject).toContain('failed');
    expect(m.text).toContain('boom');
  });
});
