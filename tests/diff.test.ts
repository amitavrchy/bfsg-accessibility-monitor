import { describe, expect, it } from 'vitest';
import { diffScans } from '../src/diff/diff';
import { makeIssue } from './fixtures/scan';

describe('diffScans', () => {
  const a = makeIssue('color-contrast', '.btn-primary', { impact: 'serious' });
  const b = makeIssue('image-alt', 'img.hero', { impact: 'critical', wcag: ['1.1.1'] });
  const c = makeIssue('label', '#email', { impact: 'critical', wcag: ['4.1.2'] });

  it('treats everything as new when there is no previous scan', () => {
    const d = diffScans(null, [a, b]);
    expect(d.summary).toMatchObject({ new: 2, resolved: 0, persisting: 0, netChange: 2 });
  });

  it('classifies new, resolved, persisting issues', () => {
    const d = diffScans([a, b], [b, c]);
    expect(d.newIssues.map((i) => i.ruleId)).toEqual(['label']);
    expect(d.resolvedIssues.map((i) => i.ruleId)).toEqual(['color-contrast']);
    expect(d.persistingIssues.map((i) => i.ruleId)).toEqual(['image-alt']);
    expect(d.summary.netChange).toBe(0);
    expect(d.summary.byImpact).toEqual({ critical: 2, serious: 0, moderate: 0, minor: 0 });
  });

  it('reports everything resolved when the current scan is clean', () => {
    const d = diffScans([a, b, c], []);
    expect(d.summary).toMatchObject({ new: 0, resolved: 3, persisting: 0, netChange: -3 });
  });

  it('collapses duplicate fingerprints within a scan', () => {
    const d = diffScans([a, a], [a, a, b]);
    expect(d.summary).toMatchObject({ new: 1, resolved: 0, persisting: 1, netChange: 1 });
  });

  it('matches issues across URLs differing only by query string / trailing slash', () => {
    const before = makeIssue('color-contrast', '.price', { pageUrl: 'https://shop.example.de/products/shirt/' });
    const after = makeIssue('color-contrast', '.price', { pageUrl: 'https://shop.example.de/products/shirt?variant=1' });
    expect(diffScans([before], [after]).summary.persisting).toBe(1);
  });
});

describe('diffScans regressions', () => {
  it('classifies issues seen in older scans as regressed, not new', () => {
    const a = makeIssue('image-alt', 'img.a');
    const b = makeIssue('link-name', 'a.b');
    const c = makeIssue('label', 'input.c');
    const d = diffScans([a], [a, b, c], new Set([b.fingerprint]));
    expect(d.summary).toMatchObject({ new: 1, regressed: 1, persisting: 1, resolved: 0 });
    expect(d.regressedIssues[0].ruleId).toBe('link-name');
  });
});
