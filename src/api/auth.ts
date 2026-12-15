import { timingSafeEqual } from 'node:crypto';
import type { Client } from '@prisma/client';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { env } from '../config/env';
import { prisma } from '../db/prisma';

declare module 'fastify' {
  interface FastifyRequest {
    client?: Client;
  }
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Admin endpoints (tenant management). */
export async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const key = req.headers['x-admin-key'];
  if (typeof key !== 'string' || !safeEqual(key, env().ADMIN_API_KEY)) {
    await reply.code(401).send({ error: 'unauthorized' });
  }
}

/**
 * Tenant endpoints: resolve the Client from the `x-api-key` header.
 * TODO: store hashed API keys; support multiple keys per client and partner (agency) keys.
 */
export async function requireClient(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const key = req.headers['x-api-key'];
  if (typeof key !== 'string' || key.length === 0) {
    await reply.code(401).send({ error: 'missing x-api-key' });
    return;
  }
  const client = await prisma().client.findUnique({ where: { apiKey: key } });
  if (!client) {
    await reply.code(401).send({ error: 'invalid api key' });
    return;
  }
  req.client = client;
}
