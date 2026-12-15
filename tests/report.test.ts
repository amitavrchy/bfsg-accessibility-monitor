import { describe, expect, it } from 'vitest';
import { diffScans } from '../src/diff/diff';
import { buildReportModel, escapeHtml, renderHtmlReport, renderJsonReport, t } from '../src/report';
import { de } from '../src/report/i18n/de';
import { en } from '../src/report/i18n/en';
import { makeIssue, makeScan } from './fixtures/scan';

const now = new Date('2026-12-01T03:00:00.000Z');

describe('i18n', () => {
  it('has the same keys in German and English', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });

  it('translates and interpolates', () => {
    expect(t('de', 'summary.issues')).toBe('Gefundene Probleme (betroffene Elemente)');
    expect(t('en', 'summary.issues')).toBe('Issues found (affected elements)');
    expect(t('de', 'report.subtitle', { siteUrl: 'https://x.de' })).toBe('Automatisierte Prüfung von https://x.de');
    expect(t('en', 'pages.error', {})).toContain('{error}');
  });
});

describe('buildReportModel', () => {
  const issues = [
    makeIssue('color-contrast', '.btn', { impact: 'serious', wcag: ['1.4.3'] }),
    makeIssue('image-alt', 'img.hero', { impact: 'critical', wcag: ['1.1.1'] }),
    makeIssue('link-name', 'a.icon', { impact: 'minor', wcag: ['2.4.4', '4.1.2'] }),
  ];

  it('aggregates totals, criteria and sorts issues by impact', () => {
    const model = buildReportModel(makeScan(issues), { siteName: 'Example Shop', locale: 'de', now });
    expect(model.totals).toMatchObject({ pages: 3, pagesFailed: 1, issues: 3, uniqueRules: 3, byImpact: { critical: 1, serious: 1, moderate: 0, minor: 1 } });
    expect(model.criteria.map((c) => c.id)).toEqual(['1.1.1', '1.4.3', '2.4.4', '4.1.2']);
    expect(model.criteria[1]).toMatchObject({ level: 'AA', en301549: '9.1.4.3' });
    expect(model.pages[0].issues.map((i) => i.impact)).toEqual(['critical', 'serious', 'minor']);
    expect(model.diff).toBeUndefined();
    expect(JSON.parse(renderJsonReport(model)).schemaVersion).toBe(2);
  });

  it('flags new issues when a diff is provided', () => {
    const diff = diffScans([issues[0]], issues);
    const model = buildReportModel(makeScan(issues), { siteName: 'Example Shop', locale: 'en', diff, now });
    expect(model.diff).toMatchObject({ new: 2, resolved: 0, persisting: 1 });
    const flagged = model.pages[0].issues.filter((i) => i.isNew).map((i) => i.ruleId);
    expect(flagged.sort()).toEqual(['image-alt', 'link-name']);
  });
});

describe('renderHtmlReport', () => {
  const scan = makeScan([makeIssue('color-contrast', 'button[aria-label="<script>"]', { wcag: ['1.4.3'] })]);
  const model = buildReportModel(scan, { siteName: 'Example Shop', locale: 'de', now });

  it('renders German report with lang attribute and translated headings', () => {
    const html = renderHtmlReport(model, 'de');
    expect(html).toContain('<html lang="de">');
    expect(html).toContain('Barrierefreiheits-Bericht');
    expect(html).toContain('1.4.3 Kontrast (Minimum)');
    expect(html).toContain('Startseite');
    expect(html).toContain('Seite konnte nicht geprüft werden: Timeout 30000ms exceeded');
    expect(html).toContain('Keine automatisch erkennbaren Probleme gefunden.');
  });

  it('renders English report from the same model', () => {
    const html = renderHtmlReport(model, 'en');
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('Accessibility Report');
    expect(html).toContain('1.4.3 Contrast (Minimum)');
    expect(html).not.toContain('Kontrast (Minimum)');
  });

  it('escapes untrusted content from scanned pages', () => {
    const html = renderHtmlReport(model, 'en');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(escapeHtml(`"'<>&`)).toBe('&quot;&#39;&lt;&gt;&amp;');
  });
});
