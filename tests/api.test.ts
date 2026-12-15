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
    const res = await app.inject({ method: 'GET', url: '/admin/agencies' });
    expect(res.statusCode).toBe(401);
  });

  it('rejects tenant routes without api key', async () => {
    const res = await app.inject({ method: 'GET', url: '/sites' });
    expect(res.statusCode).toBe(401);
  });
});

describe('API guards and docs', () => {
  const app = buildServer();
  afterAll(() => app.close());

  it('rejects a malformed api key on tenant routes', async () => {
    for (const url of ['/clients', '/sites', '/scans', '/api-keys', '/agency']) {
      const res = await app.inject({ method: 'GET', url, headers: { 'x-api-key': 'nope' } });
      expect(res.statusCode, url).toBe(401);
    }
  });

  it('rejects a wrong admin key', async () => {
    const res = await app.inject({ method: 'POST', url: '/admin/agencies', headers: { 'x-admin-key': 'wrong' }, payload: {} });
    expect(res.statusCode).toBe(401);
  });

  it('serves the OpenAPI document with the main paths', async () => {
    const res = await app.inject({ method: 'GET', url: '/docs/json' });
    expect(res.statusCode).toBe(200);
    const paths = Object.keys(res.json().paths);
    for (const p of ['/sites', '/scans/{id}/issues', '/clients', '/admin/agencies', '/sites/{id}/statement']) expect(paths).toContain(p);
  });

  it('redirects the dashboard to login without a cookie', async () => {
    const res = await app.inject({ method: 'GET', url: '/dashboard' });
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain('/dashboard/login');
    const login = await app.inject({ method: 'GET', url: '/dashboard/login?lang=de' });
    expect(login.statusCode).toBe(200);
    expect(login.body).toContain('<html lang="de">');
  });
});
