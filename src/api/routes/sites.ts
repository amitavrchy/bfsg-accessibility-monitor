import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../db/prisma';
import { enqueueScan } from '../../queue/queues';
import { requireClient } from '../auth';

const PageHints = z
  .object({
    home: z.string(),
    category: z.string(),
    product: z.string(),
    cart: z.string(),
    checkout: z.string(),
  })
  .partial();

const CreateSiteBody = z.object({
  name: z.string().min(1),
  baseUrl: z.string().url(),
  platform: z.enum(['SHOPIFY', 'SHOPWARE', 'WOOCOMMERCE', 'GENERIC']).default('GENERIC'),
  pageHints: PageHints.optional(),
  monthlyMonitoring: z.boolean().default(true),
});

const IdParams = z.object({ id: z.string().min(1) });

export async function siteRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireClient);

  app.get('/sites', async (req) =>
    prisma().site.findMany({ where: { clientId: req.client!.id }, include: { schedule: true } }),
  );

  app.post('/sites', async (req, reply) => {
    const { monthlyMonitoring, ...body } = CreateSiteBody.parse(req.body);
    const site = await prisma().site.create({
      data: {
        ...body,
        clientId: req.client!.id,
        schedule: monthlyMonitoring ? { create: {} } : undefined,
      },
      include: { schedule: true },
    });
    return reply.code(201).send(site);
  });

  app.get('/sites/:id', async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const site = await prisma().site.findFirst({
      where: { id, clientId: req.client!.id },
      include: { schedule: true, scans: { orderBy: { createdAt: 'desc' }, take: 12 } },
    });
    return site ?? reply.code(404).send({ error: 'not found' });
  });

  /** Trigger a manual scan. */
  app.post('/sites/:id/scans', async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const site = await prisma().site.findFirst({ where: { id, clientId: req.client!.id } });
    if (!site) return reply.code(404).send({ error: 'not found' });
    const scan = await prisma().scan.create({ data: { siteId: site.id, trigger: 'MANUAL' } });
    await enqueueScan(scan.id);
    return reply.code(202).send(scan);
  });
}
