import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { logger } from '../lib/logger';
import { isAllowedWebhookUrl, postWebhook } from './webhook';

type Transport = { sendMail(msg: Record<string, unknown>): Promise<unknown> };
let transport: Transport | null | undefined;

async function getTransport(): Promise<Transport | null> {
  if (transport !== undefined) return transport;
  const cfg = env();
  if (!cfg.SMTP_HOST) return (transport = null);
  const nodemailer = await import('nodemailer');
  transport = nodemailer.createTransport({
    host: cfg.SMTP_HOST,
    port: cfg.SMTP_PORT,
    secure: cfg.SMTP_SECURE,
    auth: cfg.SMTP_USER ? { user: cfg.SMTP_USER, pass: cfg.SMTP_PASS } : undefined,
  }) as unknown as Transport;
  return transport;
}

/** Resolve the signing secret of the configured webhook (client first, then agency) so it is never stored in the payload. */
async function webhookSecretFor(scanId: string | null, target: string): Promise<string | undefined> {
  if (!scanId) return undefined;
  const scan = await prisma().scan.findUnique({
    where: { id: scanId },
    select: { site: { select: { client: { select: { webhookUrl: true, webhookSecret: true, agency: { select: { webhookUrl: true, webhookSecret: true } } } } } } },
  });
  const client = scan?.site.client;
  if (client?.webhookUrl === target) return client.webhookSecret ?? undefined;
  if (client?.agency?.webhookUrl === target) return client.agency.webhookSecret ?? undefined;
  return undefined;
}

/**
 * Deliver one stored notification. E-mail without SMTP config is marked LOGGED (rendered and stored, not sent).
 * Throws on delivery failure so the BullMQ job retries with backoff; the final failure is recorded as FAILED.
 */
export async function deliverNotification(id: string, finalAttempt: boolean): Promise<void> {
  const db = prisma();
  const n = await db.notification.findUnique({ where: { id } });
  if (!n || n.status === 'SENT' || n.status === 'LOGGED') return;
  const payload = n.payload as Record<string, unknown>;
  try {
    if (n.channel === 'EMAIL') {
      const tr = await getTransport();
      if (!tr) {
        logger.info({ notificationId: id, to: n.target, subject: n.subject }, 'SMTP not configured: e-mail stored as LOGGED');
        await db.notification.update({ where: { id }, data: { status: 'LOGGED', attempts: { increment: 1 } } });
        return;
      }
      await tr.sendMail({ from: env().SMTP_FROM, to: n.target, subject: n.subject ?? '', text: String(payload.text ?? ''), html: String(payload.html ?? '') });
    } else {
      if (!isAllowedWebhookUrl(n.target, env().NODE_ENV !== 'production')) throw new Error('webhook url not allowed');
      const secret = await webhookSecretFor(n.scanId, n.target);
      const publicPayload = payload;
      await postWebhook(n.target, secret, JSON.stringify(publicPayload), env().WEBHOOK_TIMEOUT_MS);
    }
    await db.notification.update({ where: { id }, data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 }, error: null } });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await db.notification.update({
      where: { id },
      data: { attempts: { increment: 1 }, error: msg.slice(0, 500), status: finalAttempt ? 'FAILED' : 'PENDING' },
    });
    throw err;
  }
}
