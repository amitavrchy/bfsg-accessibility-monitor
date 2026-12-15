import type { Impact } from '../types';
import { IMPACT_ORDER } from '../types';

/** Minimal shape needed for diffing — satisfied by ScannedIssue and by DB Issue rows. */
export interface DiffableIssue {
  fingerprint: string;
  ruleId: string;
  impact: Impact;
}

export type IssueChangeKind = 'new' | 'persisting' | 'regressed';

export interface ScanDiff<T extends DiffableIssue> {
  newIssues: T[];
  resolvedIssues: T[];
  persistingIssues: T[];
  /** Not in the previous scan, but seen in an earlier scan: the issue came back. */
  regressedIssues: T[];
  summary: {
    new: number;
    resolved: number;
    persisting: number;
    regressed: number;
    /** current-scan totals per impact (unique fingerprints) */
    byImpact: Record<Impact, number>;
    /** positive = more issues than before */
    netChange: number;
  };
}

function uniqueByFingerprint<T extends DiffableIssue>(issues: T[]): Map<string, T> {
  const map = new Map<string, T>();
  for (const i of issues) if (!map.has(i.fingerprint)) map.set(i.fingerprint, i);
  return map;
}

/**
 * Compare the issues of the previous scan with the current scan.
 * - new:        in current, not in previous, never seen in `history`
 * - regressed:  in current, not in previous, but present in an older scan (`history`)
 * - resolved:   in previous, not in current
 * - persisting: in both (returned from the current scan)
 * Duplicate fingerprints within one scan are collapsed.
 *
 * @param history fingerprints seen in completed scans *before* the previous one.
 */
export function diffScans<T extends DiffableIssue>(
  previous: T[] | null | undefined,
  current: T[],
  history: ReadonlySet<string> = new Set(),
): ScanDiff<T> {
  const prev = uniqueByFingerprint(previous ?? []);
  const curr = uniqueByFingerprint(current);

  const newIssues: T[] = [];
  const persistingIssues: T[] = [];
  const regressedIssues: T[] = [];
  for (const [fp, issue] of curr) {
    if (prev.has(fp)) persistingIssues.push(issue);
    else if (history.has(fp)) regressedIssues.push(issue);
    else newIssues.push(issue);
  }

  const resolvedIssues = [...prev.entries()].filter(([fp]) => !curr.has(fp)).map(([, i]) => i);

  const byImpact = Object.fromEntries(IMPACT_ORDER.map((i) => [i, 0])) as Record<Impact, number>;
  for (const issue of curr.values()) byImpact[issue.impact]++;

  return {
    newIssues,
    resolvedIssues,
    persistingIssues,
    regressedIssues,
    summary: {
      new: newIssues.length,
      resolved: resolvedIssues.length,
      persisting: persistingIssues.length,
      regressed: regressedIssues.length,
      byImpact,
      netChange: curr.size - prev.size,
    },
  };
}

/** Index a diff for O(1) lookups. */
export function changeIndex<T extends DiffableIssue>(diff: ScanDiff<T>): Map<string, IssueChangeKind> {
  const m = new Map<string, IssueChangeKind>();
  for (const i of diff.newIssues) m.set(i.fingerprint, 'new');
  for (const i of diff.persistingIssues) m.set(i.fingerprint, 'persisting');
  for (const i of diff.regressedIssues) m.set(i.fingerprint, 'regressed');
  return m;
}
