import type { WcagCriterion } from '../types';
import { WCAG_CRITERIA } from './criteria';

/**
 * axe-core tags success criteria as e.g. "wcag111" (1.1.1) or "wcag1410" (1.4.10).
 * Level tags like "wcag2a", "wcag21aa" contain letters and are not matched.
 */
const SC_TAG = /^wcag(\d)(\d)(\d{1,2})$/;

/**
 * Fallback mapping for rules whose tags don't carry an SC (mostly "best-practice"
 * rules). Kept explicit so reports can still attribute them to the closest criterion.
 */
const RULE_FALLBACK: Record<string, string[]> = {
  region: ['1.3.1'],
  'landmark-one-main': ['1.3.1'],
  'landmark-unique': ['1.3.1'],
  'landmark-no-duplicate-banner': ['1.3.1'],
  'landmark-no-duplicate-contentinfo': ['1.3.1'],
  'landmark-no-duplicate-main': ['1.3.1'],
  'landmark-complementary-is-top-level': ['1.3.1'],
  'landmark-banner-is-top-level': ['1.3.1'],
  'landmark-contentinfo-is-top-level': ['1.3.1'],
  'landmark-main-is-top-level': ['1.3.1'],
  'page-has-heading-one': ['1.3.1'],
  'heading-order': ['1.3.1'],
  'empty-heading': ['1.3.1'],
  'empty-table-header': ['1.3.1'],
  'p-as-heading': ['1.3.1'],
  'presentation-role-conflict': ['1.3.1'],
  'skip-link': ['2.4.1'],
  'meta-viewport-large': ['1.4.4'],
  tabindex: ['2.4.3'],
  'focus-order-semantics': ['2.4.3'],
  'image-redundant-alt': ['1.1.1'],
  'label-title-only': ['3.3.2'],
  'aria-allowed-role': ['4.1.2'],
  'aria-dialog-name': ['4.1.2'],
  'aria-text': ['4.1.2'],
  'aria-treeitem-name': ['4.1.2'],
  'scrollable-region-focusable': ['2.1.1'],
  'reflow-horizontal-scroll': ['1.4.10'],
};

export function tagToCriterionId(tag: string): string | null {
  const m = SC_TAG.exec(tag);
  if (!m) return null;
  return `${m[1]}.${m[2]}.${m[3]}`;
}

/**
 * Map an axe rule (id + tags) to WCAG 2.1 A/AA criterion IDs, sorted and de-duplicated.
 * Criteria outside WCAG 2.1 AA (AAA, WCAG 2.2) are dropped: BFSG references EN 301 549 V3.2.1,
 * which incorporates WCAG 2.1 AA. An empty result means "best practice" (no direct SC).
 */
export function mapAxeRuleToWcag(ruleId: string, tags: string[] = []): string[] {
  const fromTags = tags.map(tagToCriterionId).filter((x): x is string => x !== null);
  const ids = fromTags.length > 0 ? fromTags : (RULE_FALLBACK[ruleId] ?? []);
  return [...new Set(ids)].filter(isInWcag21AA).sort(compareCriterionIds);
}

export function compareCriterionIds(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function getCriterion(id: string): WcagCriterion | undefined {
  return WCAG_CRITERIA[id];
}

/** True if the criterion is one of the 50 WCAG 2.1 A/AA criteria (BFSG via EN 301 549). */
export function isInWcag21AA(id: string): boolean {
  const crit = WCAG_CRITERIA[id];
  if (!crit) return false;
  return crit.level !== 'AAA' && crit.version !== '2.2';
}

/** axe tags to run for a WCAG 2.1 AA audit. */
export const AXE_WCAG21AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];
