import { describe, expect, it } from 'vitest';
import { canManageClients, clientWhere, isWriteMethod, scanWhere, siteWhere, type Principal } from '../src/api/scope';
import { API_KEY_PREFIX, extractApiKey, generateApiKey, hashApiKey, looksLikeApiKey, safeEqual } from '../src/lib/apiKeys';

const agency: Principal = { kind: 'agency', agencyId: 'a1', readOnly: false, keyId: 'k' };
const client: Principal = { kind: 'client', clientId: 'c1', agencyId: 'a1', readOnly: true, keyId: 'k2' };
const admin: Principal = { kind: 'admin', readOnly: false };

describe('tenant scoping', () => {
  it('scopes clients, sites and scans by principal', () => {
    expect(clientWhere(admin)).toEqual({});
    expect(clientWhere(agency)).toEqual({ agencyId: 'a1' });
    expect(clientWhere(client)).toEqual({ id: 'c1' });
    expect(siteWhere(client)).toEqual({ client: { id: 'c1' } });
    expect(scanWhere(agency)).toEqual({ site: { client: { agencyId: 'a1' } } });
    expect(scanWhere(admin)).toEqual({});
  });

  it('only agency/admin keys with full scope manage clients', () => {
    expect(canManageClients(admin)).toBe(true);
    expect(canManageClients(agency)).toBe(true);
    expect(canManageClients(client)).toBe(false);
    expect(canManageClients({ ...agency, readOnly: true })).toBe(false);
  });

  it('classifies write methods', () => {
    expect(isWriteMethod('post')).toBe(true);
    expect(isWriteMethod('GET')).toBe(false);
  });
});

describe('api keys', () => {
  it('generates prefixed high-entropy keys and stores only the hash', () => {
    const a = generateApiKey();
    const b = generateApiKey();
    expect(a.key.startsWith(API_KEY_PREFIX)).toBe(true);
    expect(a.key).not.toBe(b.key);
    expect(a.hash).toBe(hashApiKey(a.key));
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).not.toContain(a.key);
    expect(a.key.startsWith(a.prefix)).toBe(true);
    expect(looksLikeApiKey(a.key)).toBe(true);
    expect(looksLikeApiKey('bfsg_short')).toBe(false);
  });

  it('extracts keys from headers and compares in constant time', () => {
    expect(extractApiKey({ 'x-api-key': ' abc ' })).toBe('abc');
    expect(extractApiKey({ authorization: 'Bearer xyz' })).toBe('xyz');
    expect(extractApiKey({})).toBeUndefined();
    expect(safeEqual('a', 'a')).toBe(true);
    expect(safeEqual('a', 'b')).toBe(false);
    expect(safeEqual('a', 'ab')).toBe(false);
  });
});
