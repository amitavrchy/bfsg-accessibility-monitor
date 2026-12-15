import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../db/prisma';
import { requireAuth } from '../auth';
import { doc, IdParams, notFound, pageArgs, paged, PaginationQuery } from '../helpers';
import { scanWhere } from '../scope';

const ReportQuery = z.object({
  format: z.enum(['json', 'html', 'pdf']).default('html'),
  locale: z.enum(['de', 'en']).default('de'),
});
const IssueQuery = PaginationQuery.extend({
  impact: z.enum(['minor', 'moderate', 'serious', 'critical']).optional(),
  change: z.enum(['NEW', 'PERSISTING', 'REGRESSED']).optional(),
  wcag: z.string().regex(/^\d\.\d\.\d+$/).optional(),
  ruleId: z.string().max(100).optional(),
  pageType: z.string().max(30).optional(),
  pageId: z.string().optional(),
});
const ScanList = PaginationQuery.extend({
  siteId: z.string().optional(),
  status: z.enum(['QUEUED', 'RUNNING', 'COMPLETED', 'FAILED']).optional(),
  trigger: z.enum(['MANUAL', 'SCHEDULED']).optional(),
});

const CONTENT_TYPES = { json: 'application/json', html: 'text/html; charset=utf-8', pdf: 'application/pdf' } as const;
const tags = ['scans'];
const security = [{ apiKey: [] }];

/** Resolve a stored report path inside REPORTS_DIR (path traversal guard). */
export function resolveReportFile(relative: string): string | null {
  const dir = path.resolve(env().REPORTS_DIR);
  const file = path.resolve(dir, relative);
  return file.startsWith(dir + path.sep) ? file : null;
}

export async function scanRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireAuth);
  const db = () => prisma();
  const find = (id: string, req: { principal?: import('../scope').Principal }) => db().scan.findFirst({ where: { id, ...scanWhere(req.principal!) } });

  app.get('/scans', { schema: { tags, summary: 'List scans (filter by siteId/status/trigger)', security } }, async (req) => {
    const q = ScanList.parse(req.query);
    const where = { AND: [scanWhere(req.principal!), q.siteId ? { siteId: q.siteId } : {}, q.status ? { status: q.status } : {}, q.trigger ? { trigger: q.trigger } : {}] };
    const [items, total] = await Promise.all([
      db().scan.findMany({ where, ...pageArgs(q), orderBy: { createdAt: 'desc' }, include: { site: { select: { id: true, name: true, baseUrl: true } } } }),
      db().scan.count({ where }),
    ]);
    return paged(items, total, q);
  });

  app.get('/scans/:id', { schema: { tags, summary: 'Scan status, summary (totals, score, diff) and crawl metadata', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const scan = await db().scan.findFirst({ where: { id, ...scanWhere(req.principal!) }, include: { reports: { select: { locale: true, format: true, createdAt: true } } } });
    return scan ?? notFound(reply);
  });

  app.get('/scans/:id/pages', { schema: { tags, summary: 'Pages of a scan with issue counts', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const q = PaginationQuery.parse(req.query);
    if (!(await find(id, req))) return notFound(reply);
    const [items, total] = await Promise.all([
      db().page.findMany({ where: { scanId: id }, ...pageArgs(q), orderBy: { createdAt: 'asc' }, include: { _count: { select: { issues: true } } } }),
      db().page.count({ where: { scanId: id } }),
    ]);
    return paged(items, total, q);
  });

  app.get('/scans/:id/issues', { schema: { tags, summary: 'Issues of a scan; filters: impact, change, wcag, ruleId, pageType, pageId', security, querystring: doc(IssueQuery) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const q = IssueQuery.parse(req.query);
    if (!(await find(id, req))) return notFound(reply);
    const where = {
      scanId: id,
      ...(q.impact ? { impact: q.impact.toUpperCase() as 'MINOR' } : {}),
      ...(q.change ? { change: q.change } : {}),
      ...(q.wcag ? { wcagCriteria: { has: q.wcag } } : {}),
      ...(q.ruleId ? { ruleId: q.ruleId } : {}),
      ...(q.pageId ? { pageId: q.pageId } : {}),
      ...(q.pageType ? { page: { pageType: q.pageType.toUpperCase() as 'HOME' } } : {}),
    };
    const [items, total] = await Promise.all([
      db().issue.findMany({ where, ...pageArgs(q), orderBy: [{ impact: 'desc' }, { ruleId: 'asc' }, { id: 'asc' }], include: { page: { select: { url: true, pageType: true } } } }),
      db().issue.count({ where }),
    ]);
    return paged(items, total, q);
  });

  app.get('/scans/:id/report', { schema: { tags, summary: 'Download a report (format html|pdf|json, locale de|en)', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const { format, locale } = ReportQuery.parse(req.query);
    if (!(await find(id, req))) return notFound(reply);
    const report = await db().report.findUnique({
      where: { scanId_locale_format: { scanId: id, locale, format: format.toUpperCase() as 'JSON' | 'HTML' | 'PDF' } },
    });
    if (!report) return reply.code(404).send({ error: 'report not available' });
    const file = resolveReportFile(report.path);
    if (!file || !(await stat(file).catch(() => null))) return reply.code(404).send({ error: 'report file missing' });
    if (format === 'pdf') reply.header('content-disposition', `inline; filename="accessibility-report-${id}.${locale}.pdf"`);
    return reply.type(CONTENT_TYPES[format]).send(createReadStream(file));
  });
}
