import type { Impact } from '../types';
import { IMPACT_ORDER } from '../types';

/** Minimal shape needed for diffing — satisfied by ScannedIssue and by DB Issue rows. */
export interface DiffableIssue {
  fingerprint: string;
  ruleId: string;
  impact: Impact;
}

export interface ScanDiff<T extends DiffableIssue> {
  newIssues: T[];
  resolvedIssues: T[];
  persistingIssues: T[];
  summary: {
    new: number;
    resolved: number;
    persisting: number;
    /** current-scan totals per impact */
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
 * - new:        in current, not in previous
 * - resolved:   in previous, not in current
 * - persisting: in both (returned from the current scan)
 * Duplicate fingerprints within one scan are collapsed.
 */
export function diffScans<T extends DiffableIssue>(previous: T[] | null | undefined, current: T[]): ScanDiff<T> {
  const prev = uniqueByFingerprint(previous ?? []);
  const curr = uniqueByFingerprint(current);

  const newIssues: T[] = [];
  const persistingIssues: T[] = [];
  for (const [fp, issue] of curr) (prev.has(fp) ? persistingIssues : newIssues).push(issue);

  const resolvedIssues = [...prev.entries()].filter(([fp]) => !curr.has(fp)).map(([, i]) => i);

  const byImpact = Object.fromEntries(IMPACT_ORDER.map((i) => [i, 0])) as Record<Impact, number>;
  for (const issue of curr.values()) byImpact[issue.impact]++;

  return {
    newIssues,
    resolvedIssues,
    persistingIssues,
    summary: {
      new: newIssues.length,
      resolved: resolvedIssues.length,
      persisting: persistingIssues.length,
      byImpact,
      netChange: curr.size - prev.size,
    },
  };
}
