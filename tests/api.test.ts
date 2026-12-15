import { afterAll, describe, expect, it } from 'vitest';
import { buildServer } from '../src/api/server';

describe('API (no DB required)', () => {
  const app = buildServer();
  afterAll(() => app.close());

  it('GET /health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'ok' });
  });

  it('rejects admin routes without admin key', async () => {
    const res = await app.inject({ method: 'GET', url: '/admin/clients' });
    expect(res.statusCode).toBe(401);
  });

  it('rejects tenant routes without api key', async () => {
    const res = await app.inject({ method: 'GET', url: '/sites' });
    expect(res.statusCode).toBe(401);
  });
});
