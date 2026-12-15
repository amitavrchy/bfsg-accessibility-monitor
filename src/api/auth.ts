import type { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { extractApiKey, hashApiKey, looksLikeApiKey, safeEqual } from '../lib/apiKeys';
import { isWriteMethod, type Principal } from './scope';

declare module 'fastify' {
  interface FastifyRequest {
    principal?: Principal;
  }
}

const LAST_USED_THROTTLE_MS = 5 * 60_000;

export function isAdminKey(key: string | undefined): boolean {
  return typeof key === 'string' && key.length > 0 && safeEqual(key, env().ADMIN_API_KEY);
}

/**
 * Resolve a principal from a raw key: the admin key, or a hashed tenant API key.
 * Returns null for unknown or revoked keys. Only the SHA-256 hash is looked up.
 */
export async function resolvePrincipal(key: string | undefined): Promise<Principal | null> {
  if (!key) return null;
  if (isAdminKey(key)) return { kind: 'admin', readOnly: false };
  if (!looksLikeApiKey(key)) return null;

  const row = await prisma().apiKey.findUnique({
    where: { hash: hashApiKey(key) },
    include: { client: { select: { agencyId: true } } },
  });
  if (!row || row.revokedAt) return null;

  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > LAST_USED_THROTTLE_MS) {
    // Best effort; never block the request on bookkeeping.
    prisma()
      .apiKey.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } })
      .catch(() => undefined);
  }

  const readOnly = row.scope === 'READ_ONLY';
  if (row.role === 'AGENCY' && row.agencyId) return { kind: 'agency', agencyId: row.agencyId, readOnly, keyId: row.id };
  if (row.role === 'CLIENT' && row.clientId)
    return { kind: 'client', clientId: row.clientId, agencyId: row.client?.agencyId ?? null, readOnly, keyId: row.id };
  return null;
}

/** Admin endpoints (bootstrap / operator): `x-admin-key` must match ADMIN_API_KEY. */
export async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const key = req.headers['x-admin-key'];
  if (typeof key !== 'string' || !isAdminKey(key)) {
    await reply.code(401).send({ error: 'unauthorized' });
    return;
  }
  req.principal = { kind: 'admin', readOnly: false };
}

/**
 * Tenant endpoints: resolve the principal from `x-api-key` / `Authorization: Bearer`
 * (or the admin key via `x-admin-key`). Read-only keys may only use safe methods.
 * Every handler must then scope its queries with `clientWhere/siteWhere/scanWhere(req.principal)`.
 */
export async function requireAuth(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const adminHeader = req.headers['x-admin-key'];
  if (typeof adminHeader === 'string' && isAdminKey(adminHeader)) {
    req.principal = { kind: 'admin', readOnly: false };
    return;
  }
  const key = extractApiKey(req.headers);
  if (!key) {
    await reply.code(401).send({ error: 'missing x-api-key' });
    return;
  }
  const principal = await resolvePrincipal(key);
  if (!principal) {
    await reply.code(401).send({ error: 'invalid api key' });
    return;
  }
  if (principal.readOnly && isWriteMethod(req.method)) {
    await reply.code(403).send({ error: 'read-only api key' });
    return;
  }
  req.principal = principal;
}
