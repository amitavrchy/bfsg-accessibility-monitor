import { prisma } from '../db/prisma';
import { logger } from '../lib/logger';
import { enqueueScan, getSchedulerQueue } from '../queue/queues';

export const MONTHLY_SCHEDULER_ID = 'monthly-monitoring';

/** Register (idempotently) the repeatable job that triggers monthly monitoring. */
export async function registerMonthlyScheduler(cron: string): Promise<void> {
  await getSchedulerQueue().upsertJobScheduler(MONTHLY_SCHEDULER_ID, { pattern: cron, tz: 'Europe/Berlin' }, {
    name: 'run-monthly-monitoring',
  });
  logger.info({ cron }, 'monthly monitoring scheduler registered');
}

/**
 * Enqueue a SCHEDULED scan for every active site with an active schedule.
 * TODO: honour per-site Schedule.cron (currently a single global cron triggers all active schedules).
 */
export async function runMonthlyMonitoring(): Promise<number> {
  const db = prisma();
  const schedules = await db.schedule.findMany({
    where: { active: true, site: { active: true } },
    select: { id: true, siteId: true },
  });
  for (const s of schedules) {
    const scan = await db.scan.create({ data: { siteId: s.siteId, trigger: 'SCHEDULED' } });
    await enqueueScan(scan.id);
    await db.schedule.update({ where: { id: s.id }, data: { lastRunAt: new Date() } });
  }
  logger.info({ count: schedules.length }, 'scheduled scans enqueued');
  return schedules.length;
}
