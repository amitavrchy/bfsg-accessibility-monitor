import type { ScanDiff } from '../diff/diff';
import type { Impact, PageType, Platform, ScanResult, ScannedIssue } from '../types';
import { IMPACT_ORDER } from '../types';
import { compareCriterionIds, getCriterion } from '../wcag/mapping';
import type { Locale } from './i18n';

/** Serializable report model — the JSON report format and the input to HTML/PDF rendering. */
export interface ReportModel {
  schemaVersion: 1;
  locale: Locale;
  generatedAt: string;
  site: { name: string; url: string; platform: Platform };
  scan: { id?: string; startedAt: string; finishedAt: string };
  totals: { pages: number; issues: number; byImpact: Record<Impact, number> };
  diff?: { new: number; resolved: number; persisting: number; newFingerprints: string[] };
  criteria: Array<{ id: string; title: { en: string; de: string }; level: string; en301549: string; count: number }>;
  pages: Array<{
    url: string;
    pageType: PageType;
    title?: string;
    error?: string;
    issues: Array<ScannedIssue & { isNew: boolean }>;
  }>;
}

export interface BuildReportOptions {
  siteName: string;
  locale: Locale;
  scanId?: string;
  diff?: ScanDiff<ScannedIssue>;
  now?: Date;
}

const impactRank = (i: Impact) => IMPACT_ORDER.indexOf(i);

export function buildReportModel(scan: ScanResult, opts: BuildReportOptions): ReportModel {
  const allIssues = scan.pages.flatMap((p) => p.issues);
  const newSet = new Set(opts.diff?.newIssues.map((i) => i.fingerprint) ?? []);

  const byImpact = Object.fromEntries(IMPACT_ORDER.map((i) => [i, 0])) as Record<Impact, number>;
  const criteriaCount = new Map<string, number>();
  for (const issue of allIssues) {
    byImpact[issue.impact]++;
    for (const id of issue.wcag) criteriaCount.set(id, (criteriaCount.get(id) ?? 0) + 1);
  }

  const criteria = [...criteriaCount.entries()]
    .sort(([a], [b]) => compareCriterionIds(a, b))
    .map(([id, count]) => {
      const crit = getCriterion(id);
      return {
        id,
        title: crit ? crit.title : { en: id, de: id },
        level: crit?.level ?? '?',
        en301549: crit?.en301549 ?? `9.${id}`,
        count,
      };
    });

  return {
    schemaVersion: 1,
    locale: opts.locale,
    generatedAt: (opts.now ?? new Date()).toISOString(),
    site: { name: opts.siteName, url: scan.siteUrl, platform: scan.platform },
    scan: { id: opts.scanId, startedAt: scan.startedAt, finishedAt: scan.finishedAt },
    totals: { pages: scan.pages.length, issues: allIssues.length, byImpact },
    diff: opts.diff
      ? {
          new: opts.diff.summary.new,
          resolved: opts.diff.summary.resolved,
          persisting: opts.diff.summary.persisting,
          newFingerprints: [...newSet],
        }
      : undefined,
    criteria,
    pages: scan.pages.map((p) => ({
      url: p.url,
      pageType: p.pageType,
      title: p.title,
      error: p.error,
      issues: [...p.issues]
        .sort((a, b) => impactRank(a.impact) - impactRank(b.impact))
        .map((i) => ({ ...i, isNew: newSet.has(i.fingerprint) })),
    })),
  };
}

export function renderJsonReport(model: ReportModel): string {
  return JSON.stringify(model, null, 2);
}
