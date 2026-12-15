import type { BfsgPriority, Impact, PageType } from '../types';
import { WCAG_CRITERIA } from './criteria';

/** Prioritisation for remediation in a shop context. Not a legal assessment. */
export type BfsgSeverity = 'high' | 'medium' | 'low';
export const SEVERITY_ORDER: BfsgSeverity[] = ['high', 'medium', 'low'];

/** Pages on the purchase path: a barrier here can prevent buying, which BFSG is about. */
export const JOURNEY_CRITICAL_PAGES: PageType[] = ['product', 'cart', 'checkout'];

function maxPriority(wcag: string[]): BfsgPriority | null {
  let best: BfsgPriority | null = null;
  for (const id of wcag) {
    const p = WCAG_CRITERIA[id]?.bfsgPriority;
    if (p === 'high') return 'high';
    if (p === 'medium' || (p === 'low' && !best)) best = p;
  }
  return best;
}

/**
 * Combine axe impact, the criterion's BFSG priority and the page's role in the purchase journey.
 * Pure function.
 */
export function bfsgSeverity(issue: { impact: Impact; wcag: string[]; pageType: PageType }): BfsgSeverity {
  const priority = maxPriority(issue.wcag);
  const onJourney = JOURNEY_CRITICAL_PAGES.includes(issue.pageType);
  const bestPracticeOnly = issue.wcag.length === 0;

  let sev: BfsgSeverity;
  switch (issue.impact) {
    case 'critical':
      sev = 'high';
      break;
    case 'serious':
      sev = priority === 'high' || onJourney ? 'high' : 'medium';
      break;
    case 'moderate':
      sev = priority === 'high' ? 'medium' : onJourney ? 'medium' : 'low';
      break;
    default:
      sev = 'low';
  }
  // Best-practice rules (no WCAG SC) are never top priority.
  if (bestPracticeOnly && sev === 'high') sev = 'medium';
  return sev;
}
