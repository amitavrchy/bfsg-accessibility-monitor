import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { adminRoutes } from './routes/admin';
import { healthRoutes } from './routes/health';
import { scanRoutes } from './routes/scans';
import { siteRoutes } from './routes/sites';

export interface BuildServerOptions {
  logger?: boolean;
}

/** Build the Fastify app without listening (used by the entrypoint and tests). */
export function buildServer(opts: BuildServerOptions = {}): FastifyInstance {
  const app = Fastify({ logger: opts.logger ? { level: env().LOG_LEVEL } : false });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: 'validation_error', issues: err.issues });
    app.log.error(err);
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    return reply.code(status).send({ error: status >= 500 ? 'internal_error' : (err as Error).message });
  });

  app.register(healthRoutes);
  app.register(adminRoutes);
  app.register(siteRoutes);
  app.register(scanRoutes);
  return app;
}
