import { Worker } from 'bullmq';
import { env } from '../config/env';
import { disconnectPrisma } from '../db/prisma';
import { logger } from '../lib/logger';
import { closeQueues, redisConnection, SCAN_QUEUE, SCHEDULER_QUEUE, type ScanJobData } from '../queue/queues';
import { processScanJob } from './scanProcessor';
import { registerMonthlyScheduler, runMonthlyMonitoring } from './scheduler';

/** Worker process: consumes scan jobs and runs the monthly monitoring scheduler. */
async function main(): Promise<void> {
  const cfg = env();
  const connection = redisConnection();

  const scanWorker = new Worker<ScanJobData>(SCAN_QUEUE, processScanJob, {
    connection,
    concurrency: cfg.SCAN_CONCURRENCY,
  });
  scanWorker.on('failed', (job, err) => logger.error({ jobId: job?.id, err: err.message }, 'scan job failed'));

  const schedulerWorker = new Worker(SCHEDULER_QUEUE, async () => runMonthlyMonitoring(), { connection });

  await registerMonthlyScheduler(cfg.MONITOR_CRON);
  logger.info('worker started');

  const shutdown = async () => {
    logger.info('worker shutting down');
    await Promise.all([scanWorker.close(), schedulerWorker.close()]);
    await closeQueues();
    await disconnectPrisma();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  logger.error(err, 'worker crashed');
  process.exit(1);
});
