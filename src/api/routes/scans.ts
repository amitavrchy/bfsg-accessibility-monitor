import { createReadStream } from 'node:fs';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../db/prisma';
import { requireClient } from '../auth';

const IdParams = z.object({ id: z.string().min(1) });
const ReportQuery = z.object({
  format: z.enum(['json', 'html', 'pdf']).default('html'),
  locale: z.enum(['de', 'en']).default('de'),
});

const CONTENT_TYPES = { json: 'application/json', html: 'text/html; charset=utf-8', pdf: 'application/pdf' } as const;

export async function scanRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireClient);

  const findScan = (id: string, clientId: string) =>
    prisma().scan.findFirst({ where: { id, site: { clientId } } });

  app.get('/scans/:id', async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const scan = await findScan(id, req.client!.id);
    return scan ?? reply.code(404).send({ error: 'not found' });
  });

  app.get('/scans/:id/issues', async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const scan = await findScan(id, req.client!.id);
    if (!scan) return reply.code(404).send({ error: 'not found' });
    // TODO: pagination + filters (impact, wcag criterion, page type, change=NEW)
    return prisma().issue.findMany({ where: { scanId: id }, include: { page: { select: { url: true, pageType: true } } } });
  });

  app.get('/scans/:id/report', async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const { format, locale } = ReportQuery.parse(req.query);
    const scan = await findScan(id, req.client!.id);
    if (!scan) return reply.code(404).send({ error: 'not found' });
    const report = await prisma().report.findUnique({
      where: { scanId_locale_format: { scanId: id, locale, format: format.toUpperCase() as 'JSON' | 'HTML' | 'PDF' } },
    });
    if (!report) return reply.code(404).send({ error: 'report not available yet' });
    const reportsDir = path.resolve(env().REPORTS_DIR);
    const file = path.resolve(reportsDir, report.path);
    if (!file.startsWith(reportsDir + path.sep)) return reply.code(400).send({ error: 'invalid report path' });
    return reply.type(CONTENT_TYPES[format]).send(createReadStream(file));
  });
}
