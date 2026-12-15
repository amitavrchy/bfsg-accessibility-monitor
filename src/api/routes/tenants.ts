import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../db/prisma';
import { generateApiKey } from '../../lib/apiKeys';
import { requireAdmin, requireAuth } from '../auth';
import { doc, emailList, hexColor, IdParams, notFound, pageArgs, paged, PaginationQuery, publicUrl, slugSchema, stripSecrets } from '../helpers';
import { canManageClients, clientWhere, type Principal } from '../scope';

const Branding = {
  brandName: z.string().max(120).nullable().optional(),
  logoUrl: publicUrl.nullable().optional(),
  primaryColor: hexColor.nullable().optional(),
  contactEmail: z.string().email().max(200).nullable().optional(),
  contactPhone: z.string().max(60).nullable().optional(),
  website: publicUrl.nullable().optional(),
  footerText: z.string().max(500).nullable().optional(),
};
const Notify = {
  notifyEmails: emailList.optional(),
  webhookUrl: publicUrl.nullable().optional(),
  webhookSecret: z.string().min(16).max(200).nullable().optional(),
};

const AgencyCreate = z.object({ name: z.string().min(1).max(120), slug: slugSchema, ...Branding, ...Notify });
const AgencyUpdate = z.object({ name: z.string().min(1).max(120).optional(), ...Branding, ...Notify });
const ClientCreate = z.object({
  name: z.string().min(1).max(120),
  slug: slugSchema,
  locale: z.enum(['de', 'en']).default('de'),
  contactEmail: z.string().email().max(200).optional(),
  /** Admin only: assign to an agency. Agency keys always create clients in their own agency. */
  agencyId: z.string().optional(),
  ...Notify,
});
const ClientUpdate = z.object({ name: z.string().min(1).max(120).optional(), locale: z.enum(['de', 'en']).optional(), contactEmail: z.string().email().nullable().optional(), ...Notify });
const KeyCreate = z.object({ name: z.string().min(1).max(100).default('default'), scope: z.enum(['FULL', 'READ_ONLY']).default('FULL') });

const tags = ['tenants'];
const security = [{ apiKey: [] }];

async function mintKey(owner: { agencyId?: string; clientId?: string }, name: string, scope: 'FULL' | 'READ_ONLY') {
  const k = generateApiKey();
  const row = await prisma().apiKey.create({
    data: { name, prefix: k.prefix, hash: k.hash, scope, role: owner.agencyId ? 'AGENCY' : 'CLIENT', agencyId: owner.agencyId, clientId: owner.clientId },
    select: { id: true, name: true, prefix: true, role: true, scope: true, createdAt: true },
  });
  // The plaintext key exists only in this response.
  return { ...row, key: k.key, note: 'Store this key now; it cannot be shown again.' };
}

const keySelect = { id: true, name: true, prefix: true, role: true, scope: true, agencyId: true, clientId: true, lastUsedAt: true, revokedAt: true, createdAt: true } as const;

function keyWhere(p: Principal) {
  if (p.kind === 'admin') return {};
  if (p.kind === 'agency') return { OR: [{ agencyId: p.agencyId }, { client: { agencyId: p.agencyId } }] };
  return { clientId: p.clientId };
}

/** Admin bootstrap: agencies + their first API key. */
export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireAdmin);
  const adminSec = [{ adminKey: [] }];

  app.get('/admin/agencies', { schema: { tags: ['admin'], summary: 'List agencies', security: adminSec } }, async (req) => {
    const q = PaginationQuery.parse(req.query);
    const [rows, total] = await Promise.all([
      prisma().agency.findMany({ ...pageArgs(q), orderBy: { createdAt: 'desc' }, include: { _count: { select: { clients: true } } } }),
      prisma().agency.count(),
    ]);
    return paged(rows.map(stripSecrets), total, q);
  });

  app.post('/admin/agencies', { schema: { tags: ['admin'], summary: 'Create an agency (white-label partner) and its first API key', security: adminSec, body: doc(AgencyCreate) } }, async (req, reply) => {
    const body = AgencyCreate.parse(req.body);
    const agency = await prisma().agency.create({ data: body });
    const apiKey = await mintKey({ agencyId: agency.id }, 'initial', 'FULL');
    return reply.code(201).send({ agency: stripSecrets(agency), apiKey });
  });

  app.post('/admin/agencies/:id/api-keys', { schema: { tags: ['admin'], summary: 'Issue an additional agency API key', security: adminSec, body: doc(KeyCreate) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = KeyCreate.parse(req.body ?? {});
    if (!(await prisma().agency.findUnique({ where: { id }, select: { id: true } }))) return notFound(reply);
    return reply.code(201).send(await mintKey({ agencyId: id }, body.name, body.scope));
  });
}

/** Tenant management: agency self-service, clients, API keys. */
export async function tenantRoutes(app: FastifyInstance): Promise<void> {
  app.addHook('preHandler', requireAuth);
  const db = () => prisma();

  app.get('/agency', { schema: { tags, summary: 'Own agency incl. white-label branding (agency keys)', security } }, async (req, reply) => {
    const p = req.principal!;
    const agencyId = p.kind === 'agency' ? p.agencyId : p.kind === 'client' ? p.agencyId : null;
    if (!agencyId) return notFound(reply);
    const agency = await db().agency.findUnique({ where: { id: agencyId } });
    return agency ? stripSecrets(agency) : notFound(reply);
  });

  app.patch('/agency', { schema: { tags, summary: 'Update agency branding / notification settings (agency keys, full scope)', security, body: doc(AgencyUpdate) } }, async (req, reply) => {
    const p = req.principal!;
    if (p.kind !== 'agency') return reply.code(403).send({ error: 'agency key required' });
    const agency = await db().agency.update({ where: { id: p.agencyId }, data: AgencyUpdate.parse(req.body) });
    return stripSecrets(agency);
  });

  app.get('/clients', { schema: { tags, summary: 'List clients visible to the key', security } }, async (req) => {
    const q = PaginationQuery.parse(req.query);
    const where = clientWhere(req.principal!);
    const [rows, total] = await Promise.all([
      db().client.findMany({ where, ...pageArgs(q), orderBy: { createdAt: 'desc' }, include: { _count: { select: { sites: true } } } }),
      db().client.count({ where }),
    ]);
    return paged(rows.map(stripSecrets), total, q);
  });

  app.post('/clients', { schema: { tags, summary: 'Create a client (agency or admin key)', security, body: doc(ClientCreate) } }, async (req, reply) => {
    const p = req.principal!;
    if (!canManageClients(p)) return reply.code(403).send({ error: 'agency or admin key required' });
    const { agencyId, ...body } = ClientCreate.parse(req.body);
    const owner = p.kind === 'agency' ? p.agencyId : (agencyId ?? null);
    if (owner && !(await db().agency.findUnique({ where: { id: owner }, select: { id: true } }))) return reply.code(400).send({ error: 'unknown agencyId' });
    const client = await db().client.create({ data: { ...body, agencyId: owner } });
    const apiKey = await mintKey({ clientId: client.id }, 'initial', 'FULL');
    return reply.code(201).send({ client: stripSecrets(client), apiKey });
  });

  app.get('/clients/:id', { schema: { tags, summary: 'Get a client', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const client = await db().client.findFirst({ where: { id, ...clientWhere(req.principal!) } });
    return client ? stripSecrets(client) : notFound(reply);
  });

  app.patch('/clients/:id', { schema: { tags, summary: 'Update a client', security, body: doc(ClientUpdate) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = ClientUpdate.parse(req.body);
    const found = await db().client.findFirst({ where: { id, ...clientWhere(req.principal!) }, select: { id: true } });
    if (!found) return notFound(reply);
    return stripSecrets(await db().client.update({ where: { id }, data: body }));
  });

  app.post('/clients/:id/api-keys', { schema: { tags, summary: 'Issue a client API key (shown once)', security, body: doc(KeyCreate) } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const body = KeyCreate.parse(req.body ?? {});
    const found = await db().client.findFirst({ where: { id, ...clientWhere(req.principal!) }, select: { id: true } });
    if (!found) return notFound(reply);
    return reply.code(201).send(await mintKey({ clientId: id }, body.name, body.scope));
  });

  app.get('/api-keys', { schema: { tags, summary: 'List API keys in scope (hash is never exposed)', security } }, async (req) => {
    const q = PaginationQuery.parse(req.query);
    const where = keyWhere(req.principal!);
    const [rows, total] = await Promise.all([
      db().apiKey.findMany({ where, select: keySelect, ...pageArgs(q), orderBy: { createdAt: 'desc' } }),
      db().apiKey.count({ where }),
    ]);
    return paged(rows, total, q);
  });

  app.delete('/api-keys/:id', { schema: { tags, summary: 'Revoke an API key', security } }, async (req, reply) => {
    const { id } = IdParams.parse(req.params);
    const row = await db().apiKey.findFirst({ where: { id, ...keyWhere(req.principal!) }, select: { id: true } });
    if (!row) return notFound(reply);
    await db().apiKey.update({ where: { id }, data: { revokedAt: new Date() } });
    return reply.code(204).send();
  });
}
