import type { Impact, ScannedPage } from '../types';
import { IMPACT_ORDER } from '../types';

/** Penalty per distinct rule on a page, by its worst impact. */
export const IMPACT_WEIGHT: Record<Impact, number> = { critical: 8, serious: 5, moderate: 2, minor: 1 };

export type ScoreBand = 'good' | 'fair' | 'poor' | 'critical';

export interface ScoreResult {
  /** 0–100, higher is better; null when no page could be scanned. */
  score: number | null;
  band: ScoreBand | null;
  perPage: Array<{ url: string; score: number }>;
}

export function scoreBand(score: number): ScoreBand {
  if (score >= 90) return 'good';
  if (score >= 75) return 'fair';
  if (score >= 50) return 'poor';
  return 'critical';
}

/**
 * Indicative automated score. Per page: 100 minus a penalty for each distinct violated rule
 * (weighted by worst impact, up to ×2 for many affected elements); overall = mean of page scores.
 * It summarises automated findings only and is NOT a conformance or compliance measure.
 */
export function computeScore(pages: ScannedPage[]): ScoreResult {
  const perPage: ScoreResult['perPage'] = [];
  for (const page of pages) {
    if (page.error) continue;
    const byRule = new Map<string, { impact: Impact; count: number }>();
    for (const issue of page.issues) {
      const cur = byRule.get(issue.ruleId);
      if (!cur) byRule.set(issue.ruleId, { impact: issue.impact, count: 1 });
      else {
        cur.count++;
        if (IMPACT_ORDER.indexOf(issue.impact) < IMPACT_ORDER.indexOf(cur.impact)) cur.impact = issue.impact;
      }
    }
    let penalty = 0;
    for (const { impact, count } of byRule.values()) {
      penalty += IMPACT_WEIGHT[impact] * (1 + Math.min(Math.log10(count), 1));
    }
    perPage.push({ url: page.url, score: Math.max(0, Math.round(100 - penalty)) });
  }
  if (!perPage.length) return { score: null, band: null, perPage };
  const score = Math.round(perPage.reduce((s, p) => s + p.score, 0) / perPage.length);
  // A page with a critical barrier must never read as "good", whatever the average says.
  const hasCritical = pages.some((p) => p.issues.some((i) => i.impact === 'critical'));
  const band = hasCritical && scoreBand(score) === 'good' ? 'fair' : scoreBand(score);
  return { score, band, perPage };
}
