import "./config/loadEnvFile";
import { buildServer } from './api/server';
import { env } from './config/env';
import { disconnectPrisma } from './db/prisma';
import { closeQueues } from './queue/queues';

/** API entrypoint. */
async function main(): Promise<void> {
  const app = buildServer({ logger: true });
  const shutdown = async () => {
    await app.close();
    await closeQueues();
    await disconnectPrisma();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  await app.listen({ port: env().PORT, host: '0.0.0.0' });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
