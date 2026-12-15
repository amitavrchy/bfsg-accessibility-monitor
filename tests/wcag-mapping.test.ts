import { describe, expect, it } from 'vitest';
import { normalizeViolations } from '../src/scanner/axeRunner';
import { WCAG_CRITERIA } from '../src/wcag/criteria';
import { compareCriterionIds, getCriterion, isInWcag21AA, mapAxeRuleToWcag, tagToCriterionId } from '../src/wcag/mapping';

describe('tagToCriterionId', () => {
  it('parses axe success-criterion tags', () => {
    expect(tagToCriterionId('wcag111')).toBe('1.1.1');
    expect(tagToCriterionId('wcag143')).toBe('1.4.3');
    expect(tagToCriterionId('wcag1410')).toBe('1.4.10');
    expect(tagToCriterionId('wcag412')).toBe('4.1.2');
  });

  it('ignores level and non-WCAG tags', () => {
    for (const tag of ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice', 'cat.color', 'EN-301-549']) {
      expect(tagToCriterionId(tag)).toBeNull();
    }
  });
});

describe('mapAxeRuleToWcag', () => {
  it('maps color-contrast to 1.4.3', () => {
    expect(mapAxeRuleToWcag('color-contrast', ['cat.color', 'wcag2aa', 'wcag143'])).toEqual(['1.4.3']);
  });

  it('dedupes and sorts numerically (1.4.10 after 1.4.3)', () => {
    expect(mapAxeRuleToWcag('x', ['wcag1410', 'wcag143', 'wcag143', 'wcag111'])).toEqual(['1.1.1', '1.4.3', '1.4.10']);
  });

  it('uses fallback mapping for best-practice rules', () => {
    expect(mapAxeRuleToWcag('region', ['cat.keyboard', 'best-practice'])).toEqual(['1.3.1']);
    expect(mapAxeRuleToWcag('unknown-rule', ['best-practice'])).toEqual([]);
  });
});

describe('criteria catalogue', () => {
  it('has German and English titles and EN 301 549 clause for every criterion', () => {
    for (const c of Object.values(WCAG_CRITERIA)) {
      expect(c.title.de).toBeTruthy();
      expect(c.title.en).toBeTruthy();
      expect(c.en301549).toBe(`9.${c.id}`);
    }
    expect(getCriterion('1.4.3')?.title.de).toBe('Kontrast (Minimum)');
  });

  it('treats A/AA criteria from 2.0/2.1 as in scope', () => {
    expect(isInWcag21AA('1.4.3')).toBe(true);
    expect(isInWcag21AA('1.4.10')).toBe(true);
  });

  it('compares criterion ids numerically', () => {
    expect(['1.4.10', '1.4.3', '1.1.1'].sort(compareCriterionIds)).toEqual(['1.1.1', '1.4.3', '1.4.10']);
  });
});

describe('normalizeViolations', () => {
  it('creates one issue per node with WCAG mapping and stable fingerprint', () => {
    const issues = normalizeViolations(
      [
        {
          id: 'image-alt',
          impact: 'critical',
          help: 'Images must have alternate text',
          description: 'Ensures <img> elements have alternate text',
          helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt',
          tags: ['cat.text-alternatives', 'wcag2a', 'wcag111'],
          nodes: [{ target: ['img.hero'] }, { target: ['img.logo'], impact: null }],
        },
      ],
      'https://shop.example.de/?utm_source=x',
      'home',
    );
    expect(issues).toHaveLength(2);
    expect(issues[0]).toMatchObject({ ruleId: 'image-alt', impact: 'critical', wcag: ['1.1.1'], selector: 'img.hero' });
    expect(issues[1].impact).toBe('critical');
    expect(issues[0].fingerprint).not.toBe(issues[1].fingerprint);

    const again = normalizeViolations(
      [{ id: 'image-alt', impact: 'critical', help: '', description: '', tags: ['wcag111'], nodes: [{ target: ['img.hero'] }] }],
      'https://shop.example.de/',
      'home',
    );
    expect(again[0].fingerprint).toBe(issues[0].fingerprint); // query string ignored
  });
});
