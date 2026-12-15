import { changeIndex, type IssueChangeKind, type ScanDiff } from '../diff/diff';
import type {
  Branding,
  CrawlMeta,
  Impact,
  ManualCheckResult,
  PageType,
  Platform,
  ScanResult,
  ScannedIssue,
  StatementCheck,
} from '../types';
import { IMPACT_ORDER } from '../types';
import { MANUAL_CHECKS, type ManualCheckArea } from '../wcag/manualChecks';
import { compareCriterionIds, getCriterion } from '../wcag/mapping';
import { getFixHint } from '../wcag/remediation';
import { bfsgSeverity, SEVERITY_ORDER, type BfsgSeverity } from '../wcag/severity';
import { DEFAULT_PRIMARY } from './branding';
import type { Locale } from './i18n';
import { computeScore, type ScoreResult } from './score';

export const REPORT_SCHEMA_VERSION = 2;
/** Cap for list sections (diff lists, examples) so reports stay readable. */
export const MAX_DIFF_ENTRIES = 50;
export const MAX_EXAMPLES = 5;

export interface DiffEntry {
  ruleId: string;
  title: string;
  impact: Impact;
  pageUrl: string;
  pageType: PageType;
  selector: string;
}

export interface RuleSummary {
  ruleId: string;
  title: string;
  fix: string;
  platformHint?: string;
  impact: Impact;
  severity: BfsgSeverity;
  count: number;
  pages: number;
  wcag: string[];
  en301549: string[];
  helpUrl?: string;
}

export interface PageFinding {
  ruleId: string;
  title: string;
  impact: Impact;
  severity: BfsgSeverity;
  wcag: string[];
  count: number;
  isNew: boolean;
  isRegressed: boolean;
  examples: Array<{ selector: string; html?: string }>;
}

export type ReportIssue = ScannedIssue & { isNew: boolean; change: IssueChangeKind; severity: BfsgSeverity };

/** Serializable, localised report model — the JSON report format and the input to HTML/PDF rendering. */
export interface ReportModel {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  locale: Locale;
  generatedAt: string;
  branding: Branding;
  site: { name: string; url: string; platform: Platform; platformVariant?: string };
  client?: { name: string };
  scan: { id?: string; startedAt: string; finishedAt: string };
  totals: {
    pages: number;
    pagesFailed: number;
    issues: number;
    uniqueRules: number;
    byImpact: Record<Impact, number>;
    bySeverity: Record<BfsgSeverity, number>;
  };
  score: ScoreResult;
  diff?: {
    previousScanAt?: string;
    new: number;
    resolved: number;
    persisting: number;
    regressed: number;
    newFingerprints: string[];
    newIssues: DiffEntry[];
    resolvedIssues: DiffEntry[];
    regressedIssues: DiffEntry[];
  };
  rules: RuleSummary[];
  criteria: Array<{ id: string; title: { en: string; de: string }; level: string; en301549: string; count: number }>;
  /** Issues whose rule maps to no WCAG 2.1 A/AA criterion. */
  bestPracticeCount: number;
  pages: Array<{
    url: string;
    pageType: PageType;
    title?: string;
    httpStatus?: number;
    error?: string;
    notes: string[];
    score?: number;
    findings: PageFinding[];
    issues: ReportIssue[];
  }>;
  statement: StatementCheck;
  crawl: {
    legalPages: Partial<Record<PageType, string>>;
    consent?: CrawlMeta['consent'];
    cart?: CrawlMeta['cart'];
    robotsSkipped: string[];
    truncated?: CrawlMeta['truncated'];
  };
  manualChecks: Array<{
    id: string;
    area: ManualCheckArea;
    title: string;
    howToTest: string;
    criteria: string[];
    priority: string;
    status: ManualCheckResult['status'];
    note?: string;
  }>;
}

export interface BuildReportOptions {
  siteName: string;
  locale: Locale;
  scanId?: string;
  clientName?: string;
  diff?: ScanDiff<ScannedIssue>;
  previousScanAt?: string;
  branding?: Branding;
  manualChecks?: Record<string, ManualCheckResult>;
  now?: Date;
}

const impactRank = (i: Impact) => IMPACT_ORDER.indexOf(i);
const severityRank = (s: BfsgSeverity) => SEVERITY_ORDER.indexOf(s);
const worstImpact = (a: Impact, b: Impact) => (impactRank(a) <= impactRank(b) ? a : b);
const worstSeverity = (a: BfsgSeverity, b: BfsgSeverity) => (severityRank(a) <= severityRank(b) ? a : b);

export const DEFAULT_BRANDING: Branding = { name: 'BFSG Accessibility Monitor', primaryColor: DEFAULT_PRIMARY };

export function buildReportModel(scan: ScanResult, opts: BuildReportOptions): ReportModel {
  const locale = opts.locale;
  const allIssues = scan.pages.flatMap((p) => p.issues);
  const changes = opts.diff ? changeIndex(opts.diff) : new Map<string, IssueChangeKind>();
  const changeOf = (fp: string): IssueChangeKind => changes.get(fp) ?? (opts.diff ? 'new' : 'new');
  const hint = (ruleId: string, wcag: string[]) => getFixHint(ruleId, wcag, locale, scan.platform);

  const byImpact = Object.fromEntries(IMPACT_ORDER.map((i) => [i, 0])) as Record<Impact, number>;
  const bySeverity = Object.fromEntries(SEVERITY_ORDER.map((s) => [s, 0])) as Record<BfsgSeverity, number>;
  const criteriaCount = new Map<string, number>();
  const rules = new Map<string, RuleSummary & { pageSet: Set<string> }>();
  let bestPracticeCount = 0;

  for (const issue of allIssues) {
    const severity = bfsgSeverity(issue);
    byImpact[issue.impact]++;
    bySeverity[severity]++;
    if (issue.wcag.length === 0) bestPracticeCount++;
    for (const id of issue.wcag) criteriaCount.set(id, (criteriaCount.get(id) ?? 0) + 1);

    const existing = rules.get(issue.ruleId);
    if (existing) {
      existing.count++;
      existing.pageSet.add(issue.pageUrl);
      existing.impact = worstImpact(existing.impact, issue.impact);
      existing.severity = worstSeverity(existing.severity, severity);
    } else {
      const h = hint(issue.ruleId, issue.wcag);
      rules.set(issue.ruleId, {
        ruleId: issue.ruleId,
        title: h.title,
        fix: h.fix,
        platformHint: h.platformHint,
        impact: issue.impact,
        severity,
        count: 1,
        pages: 0,
        wcag: issue.wcag,
        en301549: issue.wcag.map((id) => getCriterion(id)?.en301549 ?? `9.${id}`),
        helpUrl: issue.helpUrl,
        pageSet: new Set([issue.pageUrl]),
      });
    }
  }

  const ruleList: RuleSummary[] = [...rules.values()]
    .map(({ pageSet, ...r }) => ({ ...r, pages: pageSet.size }))
    .sort(
      (a, b) =>
        severityRank(a.severity) - severityRank(b.severity) ||
        impactRank(a.impact) - impactRank(b.impact) ||
        b.count - a.count,
    );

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

  const toEntry = (i: ScannedIssue): DiffEntry => ({
    ruleId: i.ruleId,
    title: hint(i.ruleId, i.wcag).title,
    impact: i.impact,
    pageUrl: i.pageUrl,
    pageType: i.pageType,
    selector: i.selector,
  });
  const sortEntries = (list: ScannedIssue[]) =>
    [...list].sort((a, b) => impactRank(a.impact) - impactRank(b.impact)).slice(0, MAX_DIFF_ENTRIES).map(toEntry);

  const score = computeScore(scan.pages);
  const pageScore = new Map(score.perPage.map((p) => [p.url, p.score]));

  const pages = scan.pages.map((p) => {
    const issues: ReportIssue[] = [...p.issues]
      .sort((a, b) => impactRank(a.impact) - impactRank(b.impact))
      .map((i) => {
        const change = changeOf(i.fingerprint);
        return { ...i, change, isNew: opts.diff ? change === 'new' : false, severity: bfsgSeverity(i) };
      });
    const grouped = new Map<string, PageFinding>();
    for (const i of issues) {
      const f = grouped.get(i.ruleId);
      if (f) {
        f.count++;
        f.impact = worstImpact(f.impact, i.impact);
        f.severity = worstSeverity(f.severity, i.severity);
        f.isNew ||= i.isNew;
        f.isRegressed ||= i.change === 'regressed' && !!opts.diff;
        if (f.examples.length < MAX_EXAMPLES) f.examples.push({ selector: i.selector, html: i.html });
      } else {
        grouped.set(i.ruleId, {
          ruleId: i.ruleId,
          title: hint(i.ruleId, i.wcag).title,
          impact: i.impact,
          severity: i.severity,
          wcag: i.wcag,
          count: 1,
          isNew: i.isNew,
          isRegressed: i.change === 'regressed' && !!opts.diff,
          examples: [{ selector: i.selector, html: i.html }],
        });
      }
    }
    const findings = [...grouped.values()].sort(
      (a, b) => severityRank(a.severity) - severityRank(b.severity) || impactRank(a.impact) - impactRank(b.impact) || b.count - a.count,
    );
    return {
      url: p.url,
      pageType: p.pageType,
      title: p.title,
      httpStatus: p.httpStatus,
      error: p.error,
      notes: p.notes ?? [],
      score: p.error ? undefined : pageScore.get(p.url),
      findings,
      issues,
    };
  });

  const manualResults = opts.manualChecks ?? {};
  const manualChecks = MANUAL_CHECKS.map((c) => ({
    id: c.id,
    area: c.area,
    title: c.title[locale],
    howToTest: c.howToTest[locale],
    criteria: c.criteria,
    priority: c.priority,
    status: manualResults[c.id]?.status ?? ('open' as const),
    note: manualResults[c.id]?.note,
  }));

  const meta = scan.meta;
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    locale,
    generatedAt: (opts.now ?? new Date()).toISOString(),
    branding: opts.branding ?? DEFAULT_BRANDING,
    site: { name: opts.siteName, url: scan.siteUrl, platform: scan.platform, platformVariant: meta?.platformVariant },
    client: opts.clientName ? { name: opts.clientName } : undefined,
    scan: { id: opts.scanId, startedAt: scan.startedAt, finishedAt: scan.finishedAt },
    totals: {
      pages: scan.pages.length,
      pagesFailed: scan.pages.filter((p) => p.error).length,
      issues: allIssues.length,
      uniqueRules: ruleList.length,
      byImpact,
      bySeverity,
    },
    score,
    diff: opts.diff
      ? {
          previousScanAt: opts.previousScanAt,
          new: opts.diff.summary.new,
          resolved: opts.diff.summary.resolved,
          persisting: opts.diff.summary.persisting,
          regressed: opts.diff.summary.regressed,
          newFingerprints: opts.diff.newIssues.map((i) => i.fingerprint),
          newIssues: sortEntries(opts.diff.newIssues),
          resolvedIssues: sortEntries(opts.diff.resolvedIssues),
          regressedIssues: sortEntries(opts.diff.regressedIssues),
        }
      : undefined,
    rules: ruleList,
    criteria,
    bestPracticeCount,
    pages,
    statement: meta?.statement ?? { status: 'unknown' },
    crawl: {
      legalPages: meta?.legalPages ?? {},
      consent: meta?.consent,
      cart: meta?.cart,
      robotsSkipped: meta?.robots?.skipped ?? [],
      truncated: meta?.truncated,
    },
    manualChecks,
  };
}

export function renderJsonReport(model: ReportModel): string {
  return JSON.stringify(model, null, 2);
}
