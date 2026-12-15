import { CronExpressionParser } from 'cron-parser';
import { prisma } from '../db/prisma';
import { logger } from '../lib/logger';
import { getSchedulerQueue } from '../queue/queues';
import { createAndEnqueueScan, ScanAlreadyActiveError } from '../scans/create';

const PREFIX = 'schedule:';

export function isValidCron(pattern: string, tz = 'Europe/Berlin'): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    CronExpressionParser.parse(pattern, { tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Reconcile BullMQ job schedulers with the Schedule table: one scheduler per active site schedule using
 * that schedule's cron + timezone; schedulers of deleted/inactive/changed schedules are removed.
 * Idempotent; called on worker start and periodically so API changes take effect.
 */
export async function syncSchedules(): Promise<{ upserted: number; removed: number }> {
  const queue = getSchedulerQueue();
  const schedules = await prisma().schedule.findMany({ where: { active: true, site: { active: true } } });
  const wanted = new Set<string>();
  let upserted = 0;
  for (const s of schedules) {
    if (!isValidCron(s.cron, s.timezone)) {
      logger.warn({ scheduleId: s.id, cron: s.cron }, 'invalid cron, schedule skipped');
      continue;
    }
    const id = `${PREFIX}${s.id}`;
    wanted.add(id);
    await queue.upsertJobScheduler(id, { pattern: s.cron, tz: s.timezone }, { name: 'scheduled-scan', data: { scheduleId: s.id } });
    upserted++;
  }
  let removed = 0;
  for (const js of await queue.getJobSchedulers(0, -1)) {
    if (js.key.startsWith(PREFIX) && !wanted.has(js.key)) {
      await queue.removeJobScheduler(js.key);
      removed++;
    }
  }
  return { upserted, removed };
}

/** Handler for a scheduler tick: enqueue a SCHEDULED scan for the site (skipped if one is already active). */
export async function runScheduledScan(scheduleId: string): Promise<string | null> {
  const db = prisma();
  const s = await db.schedule.findUnique({ where: { id: scheduleId }, include: { site: true } });
  if (!s || !s.active || !s.site.active) return null;
  try {
    const scan = await createAndEnqueueScan(s.siteId, 'SCHEDULED');
    await db.schedule.update({ where: { id: s.id }, data: { lastRunAt: new Date() } });
    logger.info({ scheduleId, siteId: s.siteId, scanId: scan.id }, 'scheduled scan enqueued');
    return scan.id;
  } catch (err) {
    if (err instanceof ScanAlreadyActiveError) {
      logger.warn({ scheduleId, scanId: err.scanId }, 'scheduled scan skipped: previous scan still active');
      return null;
    }
    throw err;
  }
}
