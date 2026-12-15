import { describe, expect, it } from 'vitest';
import { WCAG_21_AA_IDS, WCAG_CRITERIA, listCriteria } from '../src/wcag/criteria';
import { MANUAL_CHECKS, MANUAL_CHECK_AREAS, getManualCheck, listManualChecks } from '../src/wcag/manualChecks';
import { RULE_GUIDANCE, getFixHint, getRuleGuidance } from '../src/wcag/remediation';
import { compareCriterionIds } from '../src/wcag/mapping';

describe('WCAG criteria catalogue', () => {
  const all = Object.values(WCAG_CRITERIA);

  it('contains exactly the 50 WCAG 2.1 A/AA criteria (30 A + 20 AA, no AAA)', () => {
    expect(all).toHaveLength(50);
    expect(all.filter((c) => c.level === 'A')).toHaveLength(30);
    expect(all.filter((c) => c.level === 'AA')).toHaveLength(20);
    expect(all.filter((c) => c.level === 'AAA')).toHaveLength(0);
    for (const id of ['4.1.1', '1.3.4', '1.3.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13', '2.1.4', '2.5.1', '2.5.2', '2.5.3', '2.5.4', '4.1.3']) {
      expect(WCAG_CRITERIA[id], id).toBeDefined();
    }
  });

  it('has complete, consistent entries', () => {
    for (const c of all) {
      expect(c.title.de, c.id).toBeTruthy();
      expect(c.title.en, c.id).toBeTruthy();
      expect(c.guidance.de, c.id).toBeTruthy();
      expect(c.guidance.en, c.id).toBeTruthy();
      expect(c.en301549).toBe(`9.${c.id}`);
      expect(c.principle).toBe(Number(c.id.split('.')[0]));
      expect(['2.0', '2.1']).toContain(c.version);
    }
    expect(WCAG_CRITERIA['1.4.3'].title.de).toBe('Kontrast (Minimum)');
    expect(WCAG_CRITERIA['1.1.1'].title.de).toBe('Nicht-Text-Inhalt');
  });

  it('exports WCAG_21_AA_IDS and listCriteria sorted numerically', () => {
    expect(WCAG_21_AA_IDS).toHaveLength(50);
    expect(WCAG_21_AA_IDS).toEqual([...WCAG_21_AA_IDS].sort(compareCriterionIds));
    expect(WCAG_21_AA_IDS.indexOf('1.4.3')).toBeLessThan(WCAG_21_AA_IDS.indexOf('1.4.10'));
    expect(listCriteria().map((c) => c.id)).toEqual(WCAG_21_AA_IDS);
  });
});

describe('manual checks', () => {
  it('reference existing criteria only', () => {
    for (const m of MANUAL_CHECKS) {
      expect(m.criteria.length, m.id).toBeGreaterThan(0);
      for (const id of m.criteria) expect(WCAG_CRITERIA[id], `${m.id} -> ${id}`).toBeDefined();
    }
  });

  it('have unique kebab-case ids, known areas and complete texts', () => {
    const ids = MANUAL_CHECKS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of MANUAL_CHECKS) {
      expect(m.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(MANUAL_CHECK_AREAS).toContain(m.area);
      expect(m.title.de && m.title.en && m.howToTest.de && m.howToTest.en, m.id).toBeTruthy();
    }
  });

  it('can be looked up and filtered', () => {
    expect(getManualCheck('keyboard-full-journey')?.area).toBe('keyboard');
    expect(getManualCheck('does-not-exist')).toBeUndefined();
    expect(listManualChecks('statement').every((m) => m.area === 'statement')).toBe(true);
    expect(listManualChecks()).toHaveLength(MANUAL_CHECKS.length);
  });
});

describe('remediation guidance', () => {
  it('has non-empty de/en title and fix for every rule', () => {
    for (const [id, g] of Object.entries(RULE_GUIDANCE)) {
      expect(g.title.de && g.title.en && g.fix.de && g.fix.en, id).toBeTruthy();
      for (const p of Object.values(g.platforms ?? {})) expect(p.de && p.en, id).toBeTruthy();
    }
    expect(getRuleGuidance('reflow-horizontal-scroll')).toBeDefined();
    expect(getRuleGuidance('toString')).toBeUndefined();
  });

  it('returns a platform hint for known platform-specific rules', () => {
    const hint = getFixHint('color-contrast', ['1.4.3'], 'de', 'shopify');
    expect(hint.title).toBe('Unzureichender Farbkontrast');
    expect(hint.fix).toBeTruthy();
    expect(hint.platformHint).toBeTruthy();
  });

  it('omits the platform hint for generic platform', () => {
    const hint = getFixHint('color-contrast', ['1.4.3'], 'en', 'generic');
    expect(hint.fix).toBeTruthy();
    expect(hint.platformHint).toBeUndefined();
  });

  it('falls back to criterion guidance for unknown rules', () => {
    const hint = getFixHint('some-unknown-rule', ['9.9.9', '1.1.1'], 'de', 'shopware');
    expect(hint.title).toBe('Nicht-Text-Inhalt');
    expect(hint.fix).toBe(WCAG_CRITERIA['1.1.1'].guidance.de);
    expect(hint.platformHint).toBeUndefined();
  });

  it('falls back to generic guidance for unknown rules without criteria', () => {
    const hint = getFixHint('some-unknown-rule', [], 'en', 'woocommerce');
    expect(hint.title).toBeTruthy();
    expect(hint.fix).toBeTruthy();
    expect(hint.platformHint).toBeUndefined();
  });
});
