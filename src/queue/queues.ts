import { Queue, type ConnectionOptions } from 'bullmq';
import { env } from '../config/env';

export const SCAN_QUEUE = 'scan';
export const NOTIFY_QUEUE = 'notify';
export const SCHEDULER_QUEUE = 'monitor-scheduler';

export interface ScanJobData {
  scanId: string;
}
export interface NotifyJobData {
  notificationId: string;
}

export function redisConnection(): ConnectionOptions {
  const url = new URL(env().REDIS_URL);
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username || undefined,
    password: url.password || undefined,
    db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) : undefined,
    tls: url.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null, // required by BullMQ workers
  };
}

let scanQueue: Queue<ScanJobData> | undefined;
let notifyQueue: Queue<NotifyJobData> | undefined;
let schedulerQueue: Queue | undefined;

/** Lazily created so importing this module never opens a Redis connection. */
export function getScanQueue(): Queue<ScanJobData> {
  if (!scanQueue) scanQueue = new Queue<ScanJobData>(SCAN_QUEUE, { connection: redisConnection() });
  return scanQueue;
}

export function getNotifyQueue(): Queue<NotifyJobData> {
  if (!notifyQueue) notifyQueue = new Queue<NotifyJobData>(NOTIFY_QUEUE, { connection: redisConnection() });
  return notifyQueue;
}

export function getSchedulerQueue(): Queue {
  if (!schedulerQueue) schedulerQueue = new Queue(SCHEDULER_QUEUE, { connection: redisConnection() });
  return schedulerQueue;
}

/** Scan jobs: retried with exponential backoff; jobId = scanId makes enqueueing idempotent. */
export async function enqueueScan(scanId: string): Promise<void> {
  await getScanQueue().add('scan', { scanId }, {
    jobId: scanId,
    attempts: env().SCAN_ATTEMPTS,
    backoff: { type: 'exponential', delay: 30_000 },
    removeOnComplete: 1000,
    removeOnFail: 1000,
  });
}

export async function enqueueNotification(notificationId: string): Promise<void> {
  await getNotifyQueue().add('notify', { notificationId }, {
    jobId: notificationId,
    attempts: env().NOTIFY_ATTEMPTS,
    backoff: { type: 'exponential', delay: 5_000 },
    removeOnComplete: 1000,
    removeOnFail: 1000,
  });
}

export async function closeQueues(): Promise<void> {
  await Promise.all([scanQueue?.close(), notifyQueue?.close(), schedulerQueue?.close()]);
  scanQueue = undefined;
  notifyQueue = undefined;
  schedulerQueue = undefined;
}
