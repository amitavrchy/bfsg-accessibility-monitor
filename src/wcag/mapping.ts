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
  'page-has-heading-one': ['1.3.1'],
  'heading-order': ['1.3.1'],
  'skip-link': ['2.4.1'],
  'empty-heading': ['1.3.1'],
};

export function tagToCriterionId(tag: string): string | null {
  const m = SC_TAG.exec(tag);
  if (!m) return null;
  return `${m[1]}.${m[2]}.${m[3]}`;
}

/** Map an axe rule (id + tags) to WCAG criterion IDs, sorted and de-duplicated. */
export function mapAxeRuleToWcag(ruleId: string, tags: string[] = []): string[] {
  const fromTags = tags.map(tagToCriterionId).filter((x): x is string => x !== null);
  const ids = fromTags.length > 0 ? fromTags : (RULE_FALLBACK[ruleId] ?? []);
  return [...new Set(ids)].sort(compareCriterionIds);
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

/** True if the criterion is in scope of WCAG 2.1 AA (BFSG via EN 301 549). Unknown IDs are kept (conservative). */
export function isInWcag21AA(id: string): boolean {
  const crit = WCAG_CRITERIA[id];
  if (!crit) return true;
  return crit.level !== 'AAA' && crit.version !== '2.2';
}

/** axe tags to run for a WCAG 2.1 AA audit. */
export const AXE_WCAG21AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];
