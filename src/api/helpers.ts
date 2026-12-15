import type { FastifyReply } from 'fastify';
import { z, type ZodTypeAny } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { env } from '../config/env';
import { isAllowedWebhookUrl } from '../notify/webhook';

export const IdParams = z.object({ id: z.string().min(1).max(64) });

export const PaginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});

export function pageArgs(q: { page: number; pageSize: number }) {
  return { skip: (q.page - 1) * q.pageSize, take: q.pageSize };
}

export function paged<T>(items: T[], total: number, q: { page: number; pageSize: number }) {
  return { items, page: q.page, pageSize: q.pageSize, total, totalPages: Math.max(1, Math.ceil(total / q.pageSize)) };
}

/** Validated absolute http(s) URL that is not a private/loopback target (relaxed outside production). */
export const publicUrl = z
  .string()
  .max(2000)
  .refine((u) => isAllowedWebhookUrl(u, env().NODE_ENV !== 'production'), { message: 'must be a public http(s) URL' });

export const hexColor = z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'hex colour like #1f4e79');
export const emailList = z.array(z.string().email().max(200)).max(20);
export const slugSchema = z.string().min(2).max(60).regex(/^[a-z0-9-]+$/);

/** Convert a zod schema to an OpenAPI 3 JSON schema (documentation only; validation is done by zod in handlers). */
export function doc(schema: ZodTypeAny): Record<string, unknown> {
  const out = zodToJsonSchema(schema, { target: 'openApi3', $refStrategy: 'none' }) as Record<string, unknown>;
  delete out.$schema;
  return out;
}

export const notFound = (reply: FastifyReply) => reply.code(404).send({ error: 'not found' });

/** Never expose webhook secrets (they are write-only). */
export function stripSecrets<T extends { webhookSecret?: string | null }>(row: T): Omit<T, 'webhookSecret'> & { webhookSecretSet: boolean } {
  const { webhookSecret, ...rest } = row;
  return { ...rest, webhookSecretSet: !!webhookSecret };
}
