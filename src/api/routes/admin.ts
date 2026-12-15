import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../db/prisma';
import { requireAdmin } from '../auth';

const CreateClientBody = z.object({
  name: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  locale: z.enum(['de', 'en']).default('de'),
  partnerId: z.string().optional(),
});

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireAdmin);

  app.get('/admin/clients', async () =>
    prisma().client.findMany({
      select: { id: true, name: true, slug: true, locale: true, partnerId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),
  );

  app.post('/admin/clients', async (req, reply) => {
    const body = CreateClientBody.parse(req.body);
    const apiKey = `bfsg_${randomBytes(24).toString('hex')}`;
    const client = await prisma().client.create({ data: { ...body, apiKey } });
    // The API key is only returned once on creation.
    return reply.code(201).send({ ...client });
  });
}
