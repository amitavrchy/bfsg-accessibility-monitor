import path from 'node:path';
import type { Job } from 'bullmq';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { fromDbImpact, fromDbPageType, fromDbPlatform, toDbImpact, toDbPageType, toDbPlatform } from '../db/mappers';
import { diffScans } from '../diff/diff';
import { logger } from '../lib/logger';
import { buildReportModel, isLocale, writeReports, type Locale } from '../report';
import { crawlSite } from '../scanner/crawler';
import type { PageType, ScannedIssue } from '../types';
import type { ScanJobData } from '../queue/queues';

/**
 * Process one scan job: crawl + axe, persist pages/issues, diff against the previous
 * completed scan of the same site, write reports (JSON/HTML/PDF, DE+EN).
 */
export async function processScanJob(job: Job<ScanJobData>): Promise<void> {
  const db = prisma();
  const cfg = env();
  const scan = await db.scan.findUniqueOrThrow({
    where: { id: job.data.scanId },
    include: { site: { include: { client: true } } },
  });
  const { site } = scan;

  await db.scan.update({ where: { id: scan.id }, data: { status: 'RUNNING', startedAt: new Date() } });

  try {
    const result = await crawlSite(site.baseUrl, {
      platform: site.platform === 'GENERIC' ? undefined : fromDbPlatform(site.platform),
      overrides: (site.pageHints as Partial<Record<PageType, string>> | null) ?? undefined,
    });

    // Previous completed scan for diffing
    const previous = await db.scan.findFirst({
      where: { siteId: site.id, status: 'COMPLETED', id: { not: scan.id } },
      orderBy: { createdAt: 'desc' },
      include: { issues: { include: { page: true } } },
    });
    const previousIssues: ScannedIssue[] | null = previous
      ? previous.issues.map((i) => ({
          ruleId: i.ruleId,
          impact: fromDbImpact(i.impact),
          help: i.help,
          description: i.help,
          helpUrl: i.helpUrl ?? undefined,
          selector: i.selector,
          html: i.html ?? undefined,
          pageUrl: i.page.url,
          pageType: fromDbPageType(i.page.pageType),
          wcag: i.wcagCriteria,
          fingerprint: i.fingerprint,
        }))
      : null;

    const currentIssues = result.pages.flatMap((p) => p.issues);
    const diff = diffScans(previousIssues, currentIssues);
    const newSet = new Set(diff.newIssues.map((i) => i.fingerprint));

    // Persist pages + issues
    for (const p of result.pages) {
      const page = await db.page.create({
        data: {
          scanId: scan.id,
          url: p.url,
          pageType: toDbPageType(p.pageType),
          title: p.title,
          httpStatus: p.httpStatus,
          error: p.error,
        },
      });
      if (p.issues.length) {
        await db.issue.createMany({
          data: p.issues.map((i) => ({
            scanId: scan.id,
            pageId: page.id,
            fingerprint: i.fingerprint,
            ruleId: i.ruleId,
            impact: toDbImpact(i.impact),
            wcagCriteria: i.wcag,
            selector: i.selector,
            html: i.html,
            help: i.help,
            helpUrl: i.helpUrl,
            change: newSet.has(i.fingerprint) ? 'NEW' : 'PERSISTING',
          })),
        });
      }
    }

    // Reports
    const primary: Locale = isLocale(site.client.locale) ? site.client.locale : cfg.DEFAULT_LOCALE;
    const model = buildReportModel(result, {
      siteName: site.name,
      locale: primary,
      scanId: scan.id,
      diff: previousIssues ? diff : undefined,
    });
    const written = await writeReports(model, cfg.REPORTS_DIR, path.join(site.clientId, scan.id), {
      locales: ['de', 'en'],
      pdf: true,
    });
    await db.report.createMany({
      data: written.map((r) => ({
        scanId: scan.id,
        locale: r.locale,
        format: r.format.toUpperCase() as 'JSON' | 'HTML' | 'PDF',
        path: r.relativePath,
      })),
    });

    await db.site.update({ where: { id: site.id }, data: { platform: toDbPlatform(result.platform) } });
    await db.scan.update({
      where: { id: scan.id },
      data: {
        status: 'COMPLETED',
        finishedAt: new Date(),
        previousScanId: previous?.id,
        summary: { totals: model.totals, diff: diff.summary },
      },
    });
    logger.info({ scanId: scan.id, issues: currentIssues.length, ...diff.summary }, 'scan completed');
    // TODO: notify client (email digest of new issues) — via partner/white-label channel.
  } catch (err) {
    await db.scan.update({
      where: { id: scan.id },
      data: { status: 'FAILED', finishedAt: new Date(), error: err instanceof Error ? err.message : String(err) },
    });
    throw err;
  }
}
