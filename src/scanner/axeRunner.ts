import type { Page } from 'playwright';
import { issueFingerprint } from '../lib/fingerprint';
import type { Impact, PageType, ScannedIssue } from '../types';
import { AXE_WCAG21AA_TAGS, mapAxeRuleToWcag } from '../wcag/mapping';

/** Minimal subset of axe-core's result shape that we depend on. */
export interface AxeViolationLike {
  id: string;
  impact?: string | null;
  help: string;
  description: string;
  helpUrl?: string;
  tags: string[];
  nodes: Array<{ target: unknown[]; html?: string; impact?: string | null }>;
}

const IMPACTS: Impact[] = ['minor', 'moderate', 'serious', 'critical'];
const toImpact = (x: string | null | undefined): Impact =>
  IMPACTS.includes(x as Impact) ? (x as Impact) : 'moderate';

/** Convert axe violations into normalised issues (one per affected node). Pure function. */
export function normalizeViolations(
  violations: AxeViolationLike[],
  pageUrl: string,
  pageType: PageType,
): ScannedIssue[] {
  const issues: ScannedIssue[] = [];
  for (const v of violations) {
    const wcag = mapAxeRuleToWcag(v.id, v.tags);
    for (const node of v.nodes) {
      const selector = node.target.map((t) => (Array.isArray(t) ? t.join(' >>> ') : String(t))).join(' ');
      issues.push({
        ruleId: v.id,
        impact: toImpact(node.impact ?? v.impact),
        help: v.help,
        description: v.description,
        helpUrl: v.helpUrl,
        selector,
        html: node.html?.slice(0, 500),
        pageUrl,
        pageType,
        wcag,
        fingerprint: issueFingerprint(v.id, pageUrl, selector),
      });
    }
  }
  return issues;
}

/** Run axe-core (WCAG 2.1 A/AA + best practices) on an already-loaded Playwright page. */
export async function runAxe(page: Page, pageType: PageType): Promise<ScannedIssue[]> {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const results = await new AxeBuilder({ page }).withTags(AXE_WCAG21AA_TAGS).analyze();
  return normalizeViolations(results.violations as AxeViolationLike[], page.url(), pageType);
}
