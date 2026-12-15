import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../db/prisma';
import { logger } from '../../lib/logger';
import { buildReportModel } from '../../report';
import { isLocale } from '../../report/i18n';
import { brandingFor } from '../../report/loadBranding';
import { ScanAlreadyActiveError, createAndEnqueueScan } from '../../scans/create';
import { buildStatementDraft, StatementInputSchema } from '../../statement/generator';
import { MANUAL_CHECKS } from '../../wcag/manualChecks';
import { isValidCron, syncSchedules } from '../../worker/scheduler';
import { requireAuth } from '../auth';
import { doc, IdParams, notFound, pageArgs, paged, PaginationQuery, publicUrl } from '../helpers';
import { clientWhere, siteWhere } from '../scope';
import type { ManualCheckResult, ScanResult } from '../../types';
import { fromDbPlatform } from '../../db/mappers';

const PageHints = z.object({ home: z.string(), category: z.string(), product: z.string(), cart: z.string(), checkout: z.string(), accessibility: z.string(), imprint: z.string(), privacy: z.string(), terms: z.string(), withdrawal: z.string() }).partial();
const ScheduleInput = z.object({
  cron: z.string().min(5).max(100).optional(),
  timezone: z.string().max(64).default('Europe/Berlin'),
  active: z.boolean().default(true),
});
const CreateSiteBody = z.object({
  /** Required for agency/admin keys; client keys always use their own client. */
  clientId: z.string().optional(),
  name: z.string().min(1).max(120),
  baseUrl: publicUrl,
  platform: z.enum(['SHOPIFY', 'SHOPWARE', 'WOOCOMMERCE', 'GENERIC']).default('GENERIC'),
  pageHints: PageHints.optional(),
  maxPages: z.number().int().min(1).max(100).optional(),
  respectRobots: z.boolean().optional(),
  monthlyMonitoring: z.boolean().default(true),
  schedule: ScheduleInput.optional(),
});
const UpdateSiteBody = z.object({
  name: z.string().min(1).max(120).optional(),
  platform: z.enum(['SHOPIFY', 'SHOPWARE', 'WOOCOMMERCE', 'GENERIC']).optional(),
  pageHints: PageHints.nullable().optional(),
  maxPages: z.number().int().min(1).max(100).nullable().optional(),
  respectRobots: z.boolean().optional(),
  active: z.boolean().optional(),
  statementInput: StatementInputSchema.nullable().optional(),
});
const ManualChecksBody = z.record(
  z.string().refine((id) => MANUAL_CHECKS.some((c) => c.id === id), 'unknown manual check id'),
  z.object({ status: z.enum(['open', 'pass', 'fail', 'not_applicable']), note: z.string().max(1000).optional() }),
);
const SiteList = PaginationQuery.extend({ clientId: z.string().optional(), active: z.enum(['true', 'false']).optional(), q: z.string().max(100).optional() });
const StatementQuery = z.object({ locale: z.enum(['de', 'en']).default('de'), format: z.enum(['html', 'md', 'json']).default('html') });

const tags = ['sites'];
const security = [{ apiKey: [] }];

export async function siteRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireAuth);
  const db = () => prisma();

  app.get('/sites', { schema: { tags, summary: 'List sites (paginated, filter by clientId/active/q)', security } }, async (req) => {
    const q = SiteList.parse(req.query);
    const where = {
      AND: [
        siteWhere(req.principal!),
        q.clientId ? { clientId: q.clientId } : {},
        q.active ? { active: q.active === 'true' } : {},
        q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' as const } }, { baseUrl: { contains: q.q, mode: 'insensitive' as const } }] } : {},
      ],
    };
    const [items, total] = await Promise.all([
      db().site.findMany({ where, ...pageArgs(q), orderBy: { createdAt: 'desc' }, include: { schedule: true } }),
      db().site.count({ where }),
    ]);
    return paged(items, total, q);
  });

  app.post('/sites', { schema: { tags, summary: 'Create a site (+ monthly monitoring schedule)', security, body: doc(CreateSiteBody) } }, async (req, reply) => {
    const p = req.principal!;
    const { clientId: bodyClient, monthlyMonitoring, schedule, ...body } = CreateSiteBody.parse(req.body);
    const clientId = p.kind === 'client' ? p.clientId : bodyClient;
    if (!clientId) return reply.code(400).send({ error: 'clientId is required' });
    const client = await db().client.findFirst({ where: { id: clientId, ...clientWhere(p) }, select: { id: true } });
    if (!client) return reply.code(404).send({ error: 'client not found' });
    if (schedule?.cron && !isValidCron(schedule.cron, schedule.timezone)) return reply.code(400).send({ error: 'invalid cron expression or timezone' });
    try {
      const site = await db().site.create({
        data: { ...body, clientId, schedule: monthlyMonitoring ? { create: { ...(schedule?.cron ? { cron: schedule.cron } : {}), timezone: schedule?.timezone ?? 'Europe/Berlin', active: schedule?.active ?? true } } : undefined },
        include: { schedule: true },
      });
      syncSchedules().catch((e) => logger.warn({ err: String(e) }, 'schedule sync after site create failed'));
      return reply.code(201).send(site);
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') return reply.code(409).send({ error: 'site with this baseUrl already exists for the client' });
      throw err;
    }
  });

  const findSite = (id: string, req: { principal?: import('../scope').Principal }) => db().site.findFirst({ where: { id, ...siteWhere(req.principal!) } });

  app.get('/sites/:id', { schema: { tags, summary: 'Get a site with schedule and latest scans', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const site = await db().site.findFirst({ where: { id, ...siteWhere(req.principal!) }, include: { schedule: true, scans: { orderBy: { createdAt: 'desc' }, take: 12 } } });
    return site ?? notFound(reply);
  });

  app.patch('/sites/:id', { schema: { tags, summary: 'Update a site', security, body: doc(UpdateSiteBody) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = UpdateSiteBody.parse(req.body);
    if (!(await findSite(id, req))) return notFound(reply);
    const { pageHints, statementInput, ...rest } = body;
    const site = await db().site.update({
      where: { id },
      data: {
        ...rest,
        ...(pageHints !== undefined ? { pageHints: pageHints ?? undefined } : {}),
        ...(statementInput !== undefined ? { statementInput: statementInput ?? undefined } : {}),
      },
      include: { schedule: true },
    });
    if (body.active !== undefined) syncSchedules().catch(() => undefined);
    return site;
  });

  app.delete('/sites/:id', { schema: { tags, summary: 'Delete a site with all scans and reports data', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    if (!(await findSite(id, req))) return notFound(reply);
    await db().site.delete({ where: { id } });
    syncSchedules().catch(() => undefined);
    return reply.code(204).send();
  });

  app.put('/sites/:id/schedule', { schema: { tags, summary: 'Create/replace the monitoring schedule (cron + timezone)', security, body: doc(ScheduleInput) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = ScheduleInput.parse(req.body);
    if (!(await findSite(id, req))) return notFound(reply);
    if (body.cron && !isValidCron(body.cron, body.timezone)) return reply.code(400).send({ error: 'invalid cron expression or timezone' });
    const data = { ...(body.cron ? { cron: body.cron } : {}), timezone: body.timezone, active: body.active };
    const schedule = await db().schedule.upsert({ where: { siteId: id }, create: { siteId: id, ...data }, update: data });
    await syncSchedules().catch((e) => logger.warn({ err: String(e) }, 'schedule sync failed'));
    return schedule;
  });

  app.delete('/sites/:id/schedule', { schema: { tags, summary: 'Remove the monitoring schedule', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    if (!(await findSite(id, req))) return notFound(reply);
    await db().schedule.deleteMany({ where: { siteId: id } });
    await syncSchedules().catch(() => undefined);
    return reply.code(204).send();
  });

  app.get('/sites/:id/manual-checks', { schema: { tags, summary: 'Manual checklist definition + recorded results', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const site = await findSite(id, req);
    if (!site) return notFound(reply);
    const results = (site.manualChecks ?? {}) as unknown as Record<string, ManualCheckResult>;
    return MANUAL_CHECKS.map((c) => ({ id: c.id, area: c.area, criteria: c.criteria, priority: c.priority, title: c.title, howToTest: c.howToTest, result: results[c.id] ?? { status: 'open' } }));
  });

  app.put('/sites/:id/manual-checks', { schema: { tags, summary: 'Record manual check results ({ [checkId]: { status, note } }), merged into existing', security, body: doc(ManualChecksBody) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = ManualChecksBody.parse(req.body);
    const site = await findSite(id, req);
    if (!site) return notFound(reply);
    const merged = { ...((site.manualChecks ?? {}) as unknown as Record<string, ManualCheckResult>) };
    const now = new Date().toISOString();
    for (const [k, v] of Object.entries(body)) merged[k] = { ...v, updatedAt: now };
    await db().site.update({ where: { id }, data: { manualChecks: merged as never } });
    return merged;
  });

  app.get('/sites/:id/scans', { schema: { tags, summary: 'Scan history of a site', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const q = PaginationQuery.parse(req.query);
    if (!(await findSite(id, req))) return notFound(reply);
    const [items, total] = await Promise.all([
      db().scan.findMany({ where: { siteId: id }, ...pageArgs(q), orderBy: { createdAt: 'desc' } }),
      db().scan.count({ where: { siteId: id } }),
    ]);
    return paged(items, total, q);
  });

  app.post('/sites/:id/scans', { schema: { tags, summary: 'Trigger a manual scan (queued)', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    if (!(await findSite(id, req))) return notFound(reply);
    try {
      return reply.code(202).send(await createAndEnqueueScan(id, 'MANUAL'));
    } catch (err) {
      if (err instanceof ScanAlreadyActiveError) return reply.code(409).send({ error: err.message, scanId: err.scanId });
      throw err;
    }
  });

  app.get('/sites/:id/statement', { schema: { tags, summary: 'Accessibility statement DRAFT (Barrierefreiheitserklärung) from the latest completed scan', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const q = StatementQuery.parse(req.query);
    const site = await db().site.findFirst({ where: { id, ...siteWhere(req.principal!) }, include: { client: { include: { agency: true } } } });
    if (!site) return notFound(reply);
    const scan = await db().scan.findFirst({
      where: { siteId: id, status: 'COMPLETED' },
      orderBy: { createdAt: 'desc' },
      include: { pages: { include: { issues: true } } },
    });
    if (!scan) return reply.code(409).send({ error: 'no completed scan yet' });
    const result: ScanResult = {
      siteUrl: site.baseUrl,
      platform: fromDbPlatform(scan.platform ?? site.platform),
      startedAt: (scan.startedAt ?? scan.createdAt).toISOString(),
      finishedAt: (scan.finishedAt ?? scan.createdAt).toISOString(),
      meta: (scan.meta ?? undefined) as ScanResult['meta'],
      pages: scan.pages.map((pg) => ({
        url: pg.url, pageType: pg.pageType.toLowerCase() as never, error: pg.error ?? undefined,
        issues: pg.issues.map((i) => ({ ruleId: i.ruleId, impact: i.impact.toLowerCase() as never, help: i.help, description: i.description ?? i.help, selector: i.selector, pageUrl: pg.url, pageType: pg.pageType.toLowerCase() as never, wcag: i.wcagCriteria, fingerprint: i.fingerprint })),
      })),
    };
    const locale = isLocale(q.locale) ? q.locale : 'de';
    const model = buildReportModel(result, { siteName: site.name, locale, branding: brandingFor(site.client.agency) });
    const input = StatementInputSchema.safeParse(site.statementInput ?? {});
    const draft = buildStatementDraft(model, input.success ? input.data : {}, locale);
    if (q.format === 'md') return reply.type('text/markdown; charset=utf-8').send(draft.markdown);
    if (q.format === 'json') return draft;
    return reply.type('text/html; charset=utf-8').send(draft.html);
  });
}
