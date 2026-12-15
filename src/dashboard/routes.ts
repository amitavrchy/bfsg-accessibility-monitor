import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { isLocale, t, type Locale } from '../report/i18n';
import { escapeHtml } from '../report/html';
import { resolveReportFile } from '../api/routes/scans';
import { resolvePrincipal } from '../api/auth';
import { clientWhere, scanWhere, siteWhere, type Principal } from '../api/scope';
import { env } from '../config/env';
import { layout, link, loginPage, pager, table } from './render';
import { formatDate } from '../report/i18n';

const COOKIE = 'bfsg_dashboard_key';
const PAGE_SIZE = 25;
const Q = z.object({ page: z.coerce.number().int().min(1).default(1), lang: z.string().optional() });

function cookieKey(req: FastifyRequest): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

/**
 * Minimal read-only, server-rendered dashboard (no frontend build). Authenticated with the same API keys
 * via an HttpOnly, SameSite=Strict cookie; every query is scoped with the principal like the JSON API.
 */
export async function dashboardRoutes(app: FastifyInstance): Promise<void> {
  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string' }, (_req, body, done) => {
    try {
      done(null, Object.fromEntries(new URLSearchParams(body as string)));
    } catch (e) {
      done(e as Error);
    }
  });

  const localeOf = (req: FastifyRequest): Locale => {
    const l = (req.query as { lang?: string } | undefined)?.lang;
    return isLocale(l) ? l : env().DEFAULT_LOCALE;
  };
  const html = (reply: FastifyReply, body: string) => reply.header('cache-control', 'no-store').type('text/html; charset=utf-8').send(body);

  async function principalOf(req: FastifyRequest, reply: FastifyReply): Promise<Principal | null> {
    const p = await resolvePrincipal(cookieKey(req));
    if (!p) {
      await reply.redirect(`/dashboard/login?lang=${localeOf(req)}`);
      return null;
    }
    return p;
  }

  app.get('/', async (_req, reply) => reply.redirect('/dashboard'));

  app.get('/dashboard/login', async (req, reply) => html(reply, loginPage(localeOf(req), (req.query as { error?: string }).error === '1')));

  app.post('/dashboard/login', async (req, reply) => {
    const body = (req.body ?? {}) as { key?: string; lang?: string };
    const lang = isLocale(body.lang) ? body.lang : env().DEFAULT_LOCALE;
    const principal = await resolvePrincipal(body.key?.trim());
    if (!principal) return reply.redirect(`/dashboard/login?error=1&lang=${lang}`);
    reply.header('set-cookie', `${COOKIE}=${encodeURIComponent(body.key!.trim())}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${env().NODE_ENV === 'production' ? '; Secure' : ''}`);
    return reply.redirect(`/dashboard?lang=${lang}`);
  });

  app.post('/dashboard/logout', async (_req, reply) => {
    reply.header('set-cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
    return reply.redirect('/dashboard/login');
  });

  app.get('/dashboard', async (req, reply) => {
    const p = await principalOf(req, reply);
    if (!p) return;
    const locale = localeOf(req);
    const q = Q.parse(req.query);
    const db = prisma();
    const L = `?lang=${locale}`;
    const sitesWhere = siteWhere(p);
    const [sites, siteCount, clients] = await Promise.all([
      db.site.findMany({ where: sitesWhere, include: { client: true, schedule: true, scans: { orderBy: { createdAt: 'desc' }, take: 1 } }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
      db.site.count({ where: sitesWhere }),
      db.client.findMany({ where: clientWhere(p), orderBy: { name: 'asc' }, take: 200, include: { agency: true, _count: { select: { sites: true } } } }),
    ]);
    const agencies = p.kind === 'admin' ? await db.agency.findMany({ orderBy: { name: 'asc' }, take: 200, include: { _count: { select: { clients: true } } } }) : [];
    const body = [
      agencies.length ? `<h2>${escapeHtml(t(locale, 'ui.agencies'))}</h2>${table(locale, [{ header: 'ui.name', cell: (a: (typeof agencies)[number]) => escapeHtml(a.name) }, { header: 'ui.clients', cell: (a) => String(a._count.clients) }], agencies)}` : '',
      `<h2>${escapeHtml(t(locale, 'ui.clients'))}</h2>${table(locale, [
        { header: 'ui.name', cell: (c: (typeof clients)[number]) => escapeHtml(c.name) },
        { header: 'ui.agency', cell: (c) => escapeHtml(c.agency?.name ?? '–') },
        { header: 'ui.sites', cell: (c) => String(c._count.sites) },
      ], clients)}`,
      `<h2>${escapeHtml(t(locale, 'ui.sites'))}</h2>${table(locale, [
        { header: 'ui.name', cell: (s: (typeof sites)[number]) => link(`/dashboard/sites/${s.id}${L}`, s.name) },
        { header: 'ui.client', cell: (s) => escapeHtml(s.client.name) },
        { header: 'ui.platform', cell: (s) => escapeHtml(s.platform) },
        { header: 'ui.schedule', cell: (s) => escapeHtml(s.schedule?.active ? `${s.schedule.cron} (${s.schedule.timezone})` : t(locale, 'ui.scheduleOff')) },
        { header: 'ui.status', cell: (s) => (s.scans[0] ? `<span class="status-${s.scans[0].status}">${s.scans[0].status}</span>` : '–') },
      ], sites)}${pager(locale, '/dashboard', q.page, Math.max(1, Math.ceil(siteCount / PAGE_SIZE)))}`,
    ].join('');
    return html(reply, layout(locale, t(locale, 'ui.title'), body, { signedIn: true, path: '/dashboard' }));
  });

  app.get('/dashboard/sites/:id', async (req, reply) => {
    const p = await principalOf(req, reply);
    if (!p) return;
    const locale = localeOf(req);
    const { id } = z.object({ id: z.string().max(64) }).parse(req.params);
    const q = Q.parse(req.query);
    const site = await prisma().site.findFirst({ where: { id, ...siteWhere(p) }, include: { client: true, schedule: true } });
    if (!site) return reply.code(404).type('text/html').send(layout(locale, '404', '<p>Not found</p>', { signedIn: true }));
    const [scans, total] = await Promise.all([
      prisma().scan.findMany({ where: { siteId: id }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
      prisma().scan.count({ where: { siteId: id } }),
    ]);
    const sum = (s: { summary: unknown }) => (s.summary ?? {}) as { totals?: { issues: number }; score?: number | null };
    const body = `<p>${link(site.baseUrl, site.baseUrl)} · ${escapeHtml(site.client.name)} · ${escapeHtml(site.platform)}</p><h2>${escapeHtml(t(locale, 'ui.scans'))}</h2>${table(locale, [
      { header: 'ui.date', cell: (s: (typeof scans)[number]) => link(`/dashboard/scans/${s.id}?lang=${locale}`, formatDate(locale, s.createdAt.toISOString())) },
      { header: 'ui.status', cell: (s) => `<span class="status-${s.status}">${s.status}</span>${s.error ? ` – ${escapeHtml(s.error)}` : ''}` },
      { header: 'ui.trigger', cell: (s) => s.trigger },
      { header: 'ui.issues', cell: (s) => String(sum(s).totals?.issues ?? '–') },
      { header: 'ui.score', cell: (s) => String(sum(s).score ?? '–') },
    ], scans)}${pager(locale, `/dashboard/sites/${id}`, q.page, Math.max(1, Math.ceil(total / PAGE_SIZE)))}`;
    return html(reply, layout(locale, site.name, body, { signedIn: true, path: `/dashboard/sites/${id}` }));
  });

  app.get('/dashboard/scans/:id', async (req, reply) => {
    const p = await principalOf(req, reply);
    if (!p) return;
    const locale = localeOf(req);
    const { id } = z.object({ id: z.string().max(64) }).parse(req.params);
    const scan = await prisma().scan.findFirst({ where: { id, ...scanWhere(p) }, include: { site: true, reports: true, pages: { include: { _count: { select: { issues: true } } }, orderBy: { createdAt: 'asc' } } } });
    if (!scan) return reply.code(404).type('text/html').send(layout(locale, '404', '<p>Not found</p>', { signedIn: true }));
    const top = await prisma().issue.groupBy({ by: ['ruleId'], where: { scanId: id }, _count: { _all: true }, orderBy: { _count: { ruleId: 'desc' } }, take: 10 });
    const summary = (scan.summary ?? {}) as { score?: number | null };
    const reports = scan.reports
      .filter((r) => r.format !== 'JSON')
      .map((r) => link(`/dashboard/scans/${id}/report?format=${r.format.toLowerCase()}&locale=${r.locale}`, `${r.format} (${r.locale.toUpperCase()})`));
    const body = `<p>${link(`/dashboard/sites/${scan.siteId}?lang=${locale}`, scan.site.name)} · <span class="status-${scan.status}">${scan.status}</span> · ${escapeHtml(t(locale, 'ui.score'))}: ${summary.score ?? '–'}</p>
      ${scan.error ? `<p role="alert">${escapeHtml(t(locale, 'ui.error'))}: ${escapeHtml(scan.error)}</p>` : ''}
      <h2>${escapeHtml(t(locale, 'ui.reports'))}</h2>${reports.length ? `<ul>${reports.map((r) => `<li>${r}</li>`).join('')}</ul>` : `<p>${escapeHtml(t(locale, 'ui.noData'))}</p>`}
      <h2>${escapeHtml(t(locale, 'ui.pagesScanned'))}</h2>${table(locale, [
        { header: 'ui.page', cell: (pg: (typeof scan.pages)[number]) => `${escapeHtml(pg.pageType)}: ${link(pg.url, pg.url)}${pg.error ? ` – ${escapeHtml(pg.error)}` : ''}` },
        { header: 'ui.issues', cell: (pg) => String(pg._count.issues) },
      ], scan.pages)}
      <h2>${escapeHtml(t(locale, 'ui.topIssues'))}</h2>${table(locale, [
        { header: 'ui.name', cell: (r: (typeof top)[number]) => `<code>${escapeHtml(r.ruleId)}</code>` },
        { header: 'ui.issues', cell: (r) => String(r._count._all) },
      ], top)}`;
    return html(reply, layout(locale, `${scan.site.name} – ${formatDate(locale, scan.createdAt.toISOString())}`, body, { signedIn: true, path: `/dashboard/scans/${id}` }));
  });

  app.get('/dashboard/scans/:id/report', async (req, reply) => {
    const p = await principalOf(req, reply);
    if (!p) return;
    const { id } = z.object({ id: z.string().max(64) }).parse(req.params);
    const { format, locale } = z.object({ format: z.enum(['html', 'pdf']).default('html'), locale: z.enum(['de', 'en']).default('de') }).parse(req.query);
    const scan = await prisma().scan.findFirst({ where: { id, ...scanWhere(p) }, select: { id: true } });
    const report = scan && (await prisma().report.findUnique({ where: { scanId_locale_format: { scanId: id, locale, format: format.toUpperCase() as 'HTML' | 'PDF' } } }));
    const file = report ? resolveReportFile(report.path) : null;
    if (!file || !(await stat(file).catch(() => null))) return reply.code(404).send({ error: 'report not available' });
    return reply.type(format === 'pdf' ? 'application/pdf' : 'text/html; charset=utf-8').send(createReadStream(file));
  });
}
