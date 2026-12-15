import type { FastifyInstance } from 'fastify';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', { schema: { tags: ['system'], summary: 'Liveness' } }, async () => ({
    status: 'ok',
    service: 'bfsg-accessibility-monitor',
    time: new Date().toISOString(),
  }));
}
