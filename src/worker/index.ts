import '../config/loadEnvFile';
import { Worker } from 'bullmq';
import { env } from '../config/env';
import { disconnectPrisma } from '../db/prisma';
import { logger } from '../lib/logger';
import { deliverNotification } from '../notify/deliver';
import { closeQueues, NOTIFY_QUEUE, redisConnection, SCAN_QUEUE, SCHEDULER_QUEUE, type NotifyJobData, type ScanJobData } from '../queue/queues';
import { processScanJob, runningScans } from './scanProcessor';
import { runScheduledScan, syncSchedules } from './scheduler';

/** Worker process: scans, notifications and per-site monitoring schedules. */
async function main(): Promise<void> {
  const cfg = env();
  const connection = redisConnection();

  const scanWorker = new Worker<ScanJobData>(SCAN_QUEUE, processScanJob, {
    connection,
    concurrency: cfg.SCAN_CONCURRENCY,
    // Stalled-job handling: a job whose worker died (no lock renewal) is re-queued; give up after 2 stalls.
    lockDuration: 120_000,
    stalledInterval: 60_000,
    maxStalledCount: 2,
  });
  scanWorker.on('failed', (job, err) => logger.error({ jobId: job?.id, attempt: job?.attemptsMade, err: err.message }, 'scan job failed'));
  scanWorker.on('stalled', (jobId) => logger.warn({ jobId }, 'scan job stalled'));

  const notifyWorker = new Worker<NotifyJobData>(
    NOTIFY_QUEUE,
    async (job) => deliverNotification(job.data.notificationId, job.attemptsMade + 1 >= (job.opts.attempts ?? 1)),
    { connection, concurrency: 5 },
  );
  notifyWorker.on('failed', (job, err) => logger.warn({ jobId: job?.id, err: err.message }, 'notification delivery failed'));

  const schedulerWorker = new Worker(
    SCHEDULER_QUEUE,
    async (job) => {
      const scheduleId = (job.data as { scheduleId?: string }).scheduleId;
      if (scheduleId) await runScheduledScan(scheduleId);
    },
    { connection },
  );

  const sync = () =>
    syncSchedules()
      .then((r) => logger.info(r, 'schedules synced'))
      .catch((err) => logger.error({ err: err.message }, 'schedule sync failed'));
  await sync();
  const syncTimer = setInterval(sync, 5 * 60_000);
  logger.info({ concurrency: cfg.SCAN_CONCURRENCY }, 'worker started');

  let stopping = false;
  const shutdown = async (signal: string) => {
    if (stopping) return;
    stopping = true;
    logger.info({ signal, graceMs: cfg.SHUTDOWN_GRACE_MS }, 'worker shutting down: waiting for running scans');
    clearInterval(syncTimer);
    // After the grace period abort running crawls so close() returns and jobs get retried/stalled-recovered.
    const force = setTimeout(() => {
      logger.warn('grace period over, aborting running scans');
      for (const c of runningScans.values()) c.abort(new Error('worker shutdown'));
    }, cfg.SHUTDOWN_GRACE_MS);
    try {
      await Promise.all([scanWorker.close(), notifyWorker.close(), schedulerWorker.close()]);
    } finally {
      clearTimeout(force);
      await closeQueues();
      await disconnectPrisma();
    }
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error(err, 'worker crashed');
  process.exit(1);
});
