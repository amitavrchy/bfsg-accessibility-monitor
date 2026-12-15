import { describe, expect, it } from 'vitest';
import { accessiblePrimary, contrastRatio, DEFAULT_PRIMARY, resolveBranding, sanitizeColor } from '../src/report/branding';
import { renderHtmlReport } from '../src/report/html';
import { buildReportModel } from '../src/report';
import { computeScore, scoreBand } from '../src/report/score';
import { isValidCron } from '../src/worker/scheduler';
import { makeIssue, makeScan } from './fixtures/scan';

describe('branding', () => {
  it('sanitizes colours and enforces contrast against white', () => {
    expect(sanitizeColor('#ABC')).toBe('#aabbcc');
    expect(sanitizeColor('red; background:url(x)')).toBe(DEFAULT_PRIMARY);
    expect(accessiblePrimary('#ffee00')).toBe(DEFAULT_PRIMARY);
    expect(accessiblePrimary('#7a1f1f')).toBe('#7a1f1f');
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });

  it('merges agency branding over defaults', () => {
    const d = { name: 'Default', primaryColor: DEFAULT_PRIMARY };
    expect(resolveBranding(null, d).name).toBe('Default');
    const b = resolveBranding({ name: 'Ag', brandName: 'Agentur X', primaryColor: '#123456', footerText: 'Foot', contactEmail: 'a@b.de' }, d);
    expect(b).toMatchObject({ name: 'Agentur X', primaryColor: '#123456', footerText: 'Foot', contactEmail: 'a@b.de' });
  });

  it('white-labels the HTML report and escapes branding values', () => {
    const model = buildReportModel(makeScan([makeIssue('color-contrast', '.x')]), {
      siteName: 'Shop', locale: 'de',
      branding: { name: 'Agentur <b>X</b>', primaryColor: '#123456', logoUrl: 'javascript:alert(1)', footerText: 'Fußzeile & Co', contactEmail: 'a@b.de' },
    });
    const html = renderHtmlReport(model, 'de');
    expect(html).toContain('Agentur &lt;b&gt;X&lt;/b&gt;');
    expect(html).toContain('#123456');
    expect(html).toContain('Fußzeile &amp; Co');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('Wichtiger Hinweis');
    expect(html).toContain('Manuelle Prüfliste');
  });
});

describe('score', () => {
  it('is 100 without issues, null without scannable pages, and decreases with impact', () => {
    expect(computeScore([{ url: 'u', pageType: 'home', issues: [] }]).score).toBe(100);
    expect(computeScore([{ url: 'u', pageType: 'home', error: 'x', issues: [] }]).score).toBeNull();
    const crit = computeScore([{ url: 'u', pageType: 'home', issues: [makeIssue('image-alt', 'a', { impact: 'critical' })] }]).score!;
    const minor = computeScore([{ url: 'u', pageType: 'home', issues: [makeIssue('x', 'a', { impact: 'minor' })] }]).score!;
    expect(crit).toBeLessThan(minor);
    expect(scoreBand(95)).toBe('good');
    expect(scoreBand(10)).toBe('critical');
  });
});

describe('cron validation', () => {
  it('accepts valid cron + timezone, rejects garbage', () => {
    expect(isValidCron('0 3 1 * *', 'Europe/Berlin')).toBe(true);
    expect(isValidCron('not cron')).toBe(false);
    expect(isValidCron('0 3 1 * *', 'Mars/Base')).toBe(false);
  });
});

describe('score band', () => {
  it('never rates a scan with a critical issue as good', () => {
    const r = computeScore([{ url: 'u', pageType: 'home', issues: [makeIssue('image-alt', 'a', { impact: 'critical' })] }, ...Array.from({ length: 9 }, (_, i) => ({ url: `u${i}`, pageType: 'other' as const, issues: [] }))]);
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.band).toBe('fair');
  });
});
