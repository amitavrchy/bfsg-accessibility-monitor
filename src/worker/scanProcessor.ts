import path from 'node:path';
import type { Job } from 'bullmq';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { fromDbImpact, fromDbPageType, fromDbPlatform, toDbImpact, toDbPageType, toDbPlatform } from '../db/mappers';
import { diffScans } from '../diff/diff';
import { logger } from '../lib/logger';
import { queueScanNotifications } from '../notify/enqueue';
import type { ScanJobData } from '../queue/queues';
import { buildReportModel, isLocale, writeReports, type Locale } from '../report';
import { brandingFor } from '../report/loadBranding';
import { crawlSite } from '../scanner/crawler';
import type { ManualCheckResult, PageType, ScannedIssue } from '../types';

/** Abort controllers of running scans; used by graceful shutdown to stop crawls. */
export const runningScans = new Map<string, AbortController>();

/**
 * Process one scan job: crawl + axe (bounded by SCAN_TIMEOUT_MS), persist pages/issues, diff against the
 * previous completed scan (incl. regression detection), write reports (JSON/HTML/PDF, DE+EN), notify.
 * Idempotent: a retry wipes partial results of the earlier attempt first.
 */
export async function processScanJob(job: Job<ScanJobData>): Promise<void> {
  const db = prisma();
  const cfg = env();
  const scan = await db.scan.findUniqueOrThrow({
    where: { id: job.data.scanId },
    include: { site: { include: { client: { include: { agency: true } } } } },
  });
  const { site } = scan;
  const attempt = job.attemptsMade + 1;
  const maxAttempts = job.opts.attempts ?? 1;

  await db.page.deleteMany({ where: { scanId: scan.id } });
  await db.report.deleteMany({ where: { scanId: scan.id } });
  await db.scan.update({
    where: { id: scan.id },
    data: { status: 'RUNNING', startedAt: new Date(), attempts: attempt, error: null, finishedAt: null },
  });

  const controller = new AbortController();
  runningScans.set(scan.id, controller);
  const timer = setTimeout(() => controller.abort(new Error(`scan timeout after ${cfg.SCAN_TIMEOUT_MS}ms`)), cfg.SCAN_TIMEOUT_MS + 60_000);

  try {
    const result = await crawlSite(site.baseUrl, {
      platform: site.platform === 'GENERIC' ? undefined : fromDbPlatform(site.platform),
      overrides: (site.pageHints as Partial<Record<PageType, string>> | null) ?? undefined,
      maxPages: site.maxPages ?? undefined,
      respectRobots: site.respectRobots ? undefined : false,
      deadline: Date.now() + cfg.SCAN_TIMEOUT_MS,
      signal: controller.signal,
    });
    if (result.pages.length === 0 || result.pages.every((p) => p.error)) {
      throw new Error(`no page could be scanned (${result.pages[0]?.error ?? 'no pages'})`);
    }

    // Previous completed scan + regression history
    const completed = await db.scan.findMany({
      where: { siteId: site.id, status: 'COMPLETED', id: { not: scan.id } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true, finishedAt: true },
      take: 12,
    });
    const previous = completed[0];
    const toScanned = (i: {
      ruleId: string; impact: Parameters<typeof fromDbImpact>[0]; help: string; description: string | null; helpUrl: string | null;
      selector: string; html: string | null; wcagCriteria: string[]; fingerprint: string; page: { url: string; pageType: Parameters<typeof fromDbPageType>[0] };
    }): ScannedIssue => ({
      ruleId: i.ruleId, impact: fromDbImpact(i.impact), help: i.help, description: i.description ?? i.help, helpUrl: i.helpUrl ?? undefined,
      selector: i.selector, html: i.html ?? undefined, pageUrl: i.page.url, pageType: fromDbPageType(i.page.pageType),
      wcag: i.wcagCriteria, fingerprint: i.fingerprint,
    });
    const previousIssues: ScannedIssue[] | null = previous
      ? (await db.issue.findMany({ where: { scanId: previous.id }, include: { page: true } })).map(toScanned)
      : null;
    const history = new Set<string>();
    if (completed.length > 1) {
      const older = await db.issue.findMany({
        where: { scanId: { in: completed.slice(1).map((c) => c.id) } },
        select: { fingerprint: true },
        distinct: ['fingerprint'],
      });
      for (const o of older) history.add(o.fingerprint);
    }

    const currentIssues = result.pages.flatMap((p) => p.issues);
    const diff = diffScans(previousIssues, currentIssues, history);
    const changeOf = new Map<string, 'NEW' | 'PERSISTING' | 'REGRESSED'>();
    for (const i of diff.newIssues) changeOf.set(i.fingerprint, 'NEW');
    for (const i of diff.persistingIssues) changeOf.set(i.fingerprint, 'PERSISTING');
    for (const i of diff.regressedIssues) changeOf.set(i.fingerprint, 'REGRESSED');

    for (const p of result.pages) {
      const page = await db.page.create({
        data: {
          scanId: scan.id, url: p.url, pageType: toDbPageType(p.pageType), title: p.title, httpStatus: p.httpStatus,
          error: p.error, notes: p.notes ?? [], durationMs: p.durationMs,
        },
      });
      if (p.issues.length) {
        await db.issue.createMany({
          data: p.issues.map((i) => ({
            scanId: scan.id, pageId: page.id, fingerprint: i.fingerprint, ruleId: i.ruleId, impact: toDbImpact(i.impact),
            wcagCriteria: i.wcag, selector: i.selector, html: i.html, help: i.help, description: i.description, helpUrl: i.helpUrl,
            change: changeOf.get(i.fingerprint) ?? 'NEW',
          })),
        });
      }
    }

    const agency = site.client.agency;
    const primary: Locale = isLocale(site.client.locale) ? site.client.locale : cfg.DEFAULT_LOCALE;
    const model = buildReportModel(result, {
      siteName: site.name,
      locale: primary,
      scanId: scan.id,
      clientName: site.client.name,
      diff: previousIssues ? diff : undefined,
      previousScanAt: previous?.finishedAt?.toISOString() ?? previous?.createdAt.toISOString(),
      branding: brandingFor(agency),
      manualChecks: (site.manualChecks as Record<string, ManualCheckResult> | null) ?? undefined,
    });
    const written = await writeReports(model, cfg.REPORTS_DIR, path.join(site.clientId, scan.id), {
      locales: ['de', 'en'],
      pdf: cfg.REPORT_PDF,
    });
    await db.report.createMany({
      data: written.map((r) => ({ scanId: scan.id, locale: r.locale, format: r.format.toUpperCase() as 'JSON' | 'HTML' | 'PDF', path: r.relativePath })),
    });

    const detected = toDbPlatform(result.platform);
    if (site.platform === 'GENERIC' && detected !== 'GENERIC') await db.site.update({ where: { id: site.id }, data: { platform: detected } });
    await db.scan.update({
      where: { id: scan.id },
      data: {
        status: 'COMPLETED', finishedAt: new Date(), previousScanId: previous?.id, platform: detected,
        meta: JSON.parse(JSON.stringify(result.meta ?? {})),
        summary: JSON.parse(JSON.stringify({ totals: model.totals, score: model.score.score, band: model.score.band, diff: previousIssues ? diff.summary : null })),
      },
    });
    logger.info({ scanId: scan.id, pages: model.totals.pages, issues: currentIssues.length, ...diff.summary }, 'scan completed');
    await queueScanNotifications(scan.id, 'scan.completed');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const finalAttempt = attempt >= maxAttempts;
    await db.scan.update({
      where: { id: scan.id },
      data: { status: finalAttempt ? 'FAILED' : 'QUEUED', error: message.slice(0, 1000), finishedAt: finalAttempt ? new Date() : null },
    });
    if (finalAttempt) await queueScanNotifications(scan.id, 'scan.failed', { error: message });
    throw err;
  } finally {
    clearTimeout(timer);
    runningScans.delete(scan.id);
  }
}
