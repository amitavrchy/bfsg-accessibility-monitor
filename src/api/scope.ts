import type { Prisma } from '@prisma/client';

/**
 * The authenticated caller. Pure data so scoping rules can be unit-tested without a DB.
 * - admin:  bootstrap/operator key from ADMIN_API_KEY (everything)
 * - agency: an agency's key (the agency and all of its clients)
 * - client: a client's key (that client only)
 */
export type Principal =
  | { kind: 'admin'; readOnly: false }
  | { kind: 'agency'; agencyId: string; readOnly: boolean; keyId: string }
  | { kind: 'client'; clientId: string; agencyId: string | null; readOnly: boolean; keyId: string };

/** Prisma filter selecting the clients a principal may see. */
export function clientWhere(p: Principal): Prisma.ClientWhereInput {
  switch (p.kind) {
    case 'admin':
      return {};
    case 'agency':
      return { agencyId: p.agencyId };
    case 'client':
      return { id: p.clientId };
  }
}

export function siteWhere(p: Principal): Prisma.SiteWhereInput {
  return p.kind === 'admin' ? {} : { client: clientWhere(p) };
}

export function scanWhere(p: Principal): Prisma.ScanWhereInput {
  return p.kind === 'admin' ? {} : { site: siteWhere(p) };
}

/** Whether the principal may manage (create/update) clients. Client keys cannot create sibling clients. */
export function canManageClients(p: Principal): boolean {
  return !p.readOnly && (p.kind === 'admin' || p.kind === 'agency');
}

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isWriteMethod(method: string): boolean {
  return WRITE_METHODS.has(method.toUpperCase());
}

export function describePrincipal(p: Principal): Record<string, unknown> {
  switch (p.kind) {
    case 'admin':
      return { kind: 'admin' };
    case 'agency':
      return { kind: 'agency', agencyId: p.agencyId, readOnly: p.readOnly };
    case 'client':
      return { kind: 'client', clientId: p.clientId, agencyId: p.agencyId, readOnly: p.readOnly };
  }
}
