import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { type FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { dashboardRoutes } from '../dashboard/routes';
import { healthRoutes } from './routes/health';
import { scanRoutes } from './routes/scans';
import { siteRoutes } from './routes/sites';
import { adminRoutes, tenantRoutes } from './routes/tenants';

export interface BuildServerOptions {
  logger?: boolean;
}

/** Build the Fastify app without listening (used by the entrypoint and tests). */
export function buildServer(opts: BuildServerOptions = {}): FastifyInstance {
  const app = Fastify({ logger: opts.logger ? { level: env().LOG_LEVEL } : false, bodyLimit: 1_000_000 });

  // Schemas are documentation only (generated from zod); the handlers validate with zod and map ZodError to 400.
  app.setValidatorCompiler(() => (data) => ({ value: data }));

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: 'validation_error', issues: err.issues });
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) app.log.error(err);
    return reply.code(status).send({ error: status >= 500 ? 'internal_error' : (err as Error).message });
  });
  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ error: 'not found' }));

  app.register(swagger, {
    openapi: {
      info: {
        title: 'BFSG Accessibility Monitor API',
        version: '0.3.0',
        description:
          'Multi-tenant API for BFSG/EAA accessibility scans. Automated checks cover only part of WCAG; reports never certify legal compliance.',
      },
      components: {
        securitySchemes: {
          apiKey: { type: 'apiKey', in: 'header', name: 'x-api-key' },
          adminKey: { type: 'apiKey', in: 'header', name: 'x-admin-key' },
        },
      },
      tags: [
        { name: 'admin', description: 'Bootstrap (ADMIN_API_KEY)' },
        { name: 'tenants', description: 'Agencies, clients, API keys' },
        { name: 'sites' },
        { name: 'scans' },
      ],
    },
  });
  app.register(swaggerUi, { routePrefix: '/docs' });

  app.register(healthRoutes);
  app.register(adminRoutes);
  app.register(tenantRoutes);
  app.register(siteRoutes);
  app.register(scanRoutes);
  app.register(dashboardRoutes);
  return app;
}
