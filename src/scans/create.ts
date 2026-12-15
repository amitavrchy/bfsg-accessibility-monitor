import { prisma } from '../db/prisma';
import { enqueueScan } from '../queue/queues';

export class ScanAlreadyActiveError extends Error {
  constructor(public readonly scanId: string) {
    super('a scan for this site is already queued or running');
  }
}

/** Create a scan row and enqueue it. Refuses to double-queue a site that already has an active scan. */
export async function createAndEnqueueScan(siteId: string, trigger: 'MANUAL' | 'SCHEDULED') {
  const db = prisma();
  const active = await db.scan.findFirst({ where: { siteId, status: { in: ['QUEUED', 'RUNNING'] } }, select: { id: true } });
  if (active) throw new ScanAlreadyActiveError(active.id);
  const scan = await db.scan.create({ data: { siteId, trigger } });
  try {
    await enqueueScan(scan.id);
  } catch (err) {
    await db.scan.update({ where: { id: scan.id }, data: { status: 'FAILED', error: 'could not enqueue', finishedAt: new Date() } });
    throw err;
  }
  return scan;
}
