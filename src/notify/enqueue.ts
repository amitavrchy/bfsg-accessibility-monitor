import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { logger } from '../lib/logger';
import { enqueueNotification } from '../queue/queues';
import { isLocale, type Locale } from '../report/i18n';
import { renderScanEmail, type ScanNotificationInput } from './templates';

export type ScanEvent = 'scan.completed' | 'scan.failed';

/**
 * Store one Notification row per recipient (client + agency e-mails and webhooks) and enqueue delivery.
 * Never throws: notification problems must not fail a scan.
 */
export async function queueScanNotifications(scanId: string, event: ScanEvent, extra: { error?: string } = {}): Promise<void> {
  try {
    const db = prisma();
    const scan = await db.scan.findUnique({
      where: { id: scanId },
      include: { site: { include: { client: { include: { agency: true } } } }, reports: true },
    });
    if (!scan) return;
    const { site } = scan;
    const client = site.client;
    const agency = client.agency;
    const locale: Locale = isLocale(client.locale) ? client.locale : env().DEFAULT_LOCALE;
    const brandName = agency?.brandName || agency?.name || env().BRAND_NAME;
    const summary = (scan.summary ?? {}) as {
      totals?: { issues: number };
      score?: number | null;
      diff?: { new: number; resolved: number; persisting: number; regressed: number };
    };
    const base = env().PUBLIC_BASE_URL.replace(/\/$/, '');
    const input: ScanNotificationInput = {
      locale,
      siteName: site.name,
      siteUrl: site.baseUrl,
      brandName,
      failed: event === 'scan.failed',
      error: extra.error,
      summary: {
        issues: summary.totals?.issues ?? 0,
        score: summary.score ?? null,
        new: summary.diff?.new ?? 0,
        resolved: summary.diff?.resolved ?? 0,
        persisting: summary.diff?.persisting ?? 0,
        regressed: summary.diff?.regressed ?? 0,
      },
      reportLinks: scan.reports
        .filter((r) => r.locale === locale && r.format !== 'JSON')
        .map((r) => ({ label: r.format, url: `${base}/scans/${scan.id}/report?format=${r.format.toLowerCase()}&locale=${r.locale}` })),
    };
    const mail = renderScanEmail(input);
    const emails = [...new Set([...client.notifyEmails, ...(agency?.notifyEmails ?? [])])];
    const webhooks = [...new Set([client.webhookUrl, agency?.webhookUrl].filter((x): x is string => !!x))];
    const payload = {
      event,
      scanId: scan.id,
      siteId: site.id,
      siteName: site.name,
      siteUrl: site.baseUrl,
      status: scan.status,
      error: extra.error,
      summary: scan.summary,
      links: input.reportLinks,
      sentAt: new Date().toISOString(),
    };
    const ids: string[] = [];
    for (const to of emails) {
      const n = await db.notification.create({
        data: { scanId, event, channel: 'EMAIL', target: to, subject: mail.subject, payload: { text: mail.text, html: mail.html } },
      });
      ids.push(n.id);
    }
    for (const url of webhooks) {
      const n = await db.notification.create({ data: { scanId, event, channel: 'WEBHOOK', target: url, payload } });
      ids.push(n.id);
    }
    for (const id of ids) await enqueueNotification(id);
  } catch (err) {
    logger.error({ err: err instanceof Error ? err.message : String(err), scanId }, 'could not queue notifications');
  }
}
