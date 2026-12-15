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

export const REFLOW_RULE_ID = 'reflow-horizontal-scroll';
/** Viewport width (CSS px) for the WCAG 1.4.10 reflow check. */
export const REFLOW_WIDTH = 320;

/** Build the synthetic reflow issue. Pure. `scrollWidth` is the measured document width at 320 px. */
export function reflowIssue(pageUrl: string, pageType: PageType, scrollWidth: number): ScannedIssue | null {
  // Small tolerance for scrollbars / sub-pixel rounding.
  if (scrollWidth <= REFLOW_WIDTH + 20) return null;
  return {
    ruleId: REFLOW_RULE_ID,
    impact: 'serious',
    help: `Content requires horizontal scrolling at ${REFLOW_WIDTH} CSS px width (document width ${scrollWidth}px)`,
    description: 'Ensures content reflows without two-dimensional scrolling at a width equivalent to 320 CSS pixels (400% zoom).',
    selector: 'html',
    pageUrl,
    pageType,
    wcag: ['1.4.10'],
    fingerprint: issueFingerprint(REFLOW_RULE_ID, pageUrl, 'html'),
  };
}

/**
 * Automated hint for WCAG 1.4.10 (Reflow): render at 320 px width and measure horizontal overflow.
 * Restores the original viewport afterwards. Manual verification is still required.
 */
export async function runReflowCheck(page: Page, pageType: PageType): Promise<ScannedIssue | null> {
  const original = page.viewportSize();
  try {
    await page.setViewportSize({ width: REFLOW_WIDTH, height: 720 });
    await page.waitForTimeout(800);
    const width = (await page.evaluate(
      'Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0)',
    )) as number;
    return reflowIssue(page.url(), pageType, width);
  } finally {
    if (original) await page.setViewportSize(original).catch(() => undefined);
  }
}
