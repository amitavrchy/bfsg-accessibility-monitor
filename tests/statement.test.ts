import { describe, expect, it } from 'vitest';
import { buildReportModel } from '../src/report';
import { buildStatementDraft } from '../src/statement/generator';
import { makeIssue, makeScan } from './fixtures/scan';

const now = new Date('2026-12-01T03:00:00.000Z');
const model = buildReportModel(makeScan([makeIssue('color-contrast', '.btn', { wcag: ['1.4.3'] })]), { siteName: 'Shop', locale: 'de', now });

describe('accessibility statement draft', () => {
  it('is clearly marked as draft and lists known barriers (de)', () => {
    const d = buildStatementDraft(model, { organisation: 'Muster GmbH', contactEmail: 'a11y@muster.de', manualAuditDone: true }, 'de');
    expect(d.draft).toBe(true);
    expect(d.html).toContain('ENTWURF');
    expect(d.html).toContain('Muster GmbH');
    expect(d.html).toContain('1.4.3');
    expect(d.html).toContain('<html lang="de">');
    expect(d.markdown).toContain('a11y@muster.de');
    expect(d.markdown).toContain('manuellen Prüfung');
  });

  it('uses placeholders for missing input and never claims compliance (en)', () => {
    const d = buildStatementDraft(model, {}, 'en');
    expect(d.html).toContain('[please complete]');
    expect(d.html).toContain('DRAFT');
    expect(d.markdown).toContain('partially compliant');
  });

  it('escapes inputs', () => {
    const d = buildStatementDraft(model, { organisation: '<script>x</script>' }, 'en');
    expect(d.html).not.toContain('<script>x');
  });
});
