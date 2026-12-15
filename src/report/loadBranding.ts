import { env } from '../config/env';
import type { Branding } from '../types';
import { accessiblePrimary, resolveBranding, type BrandingSource } from './branding';

/** Instance-level default branding from BRAND_* env vars. */
export function defaultBranding(): Branding {
  const c = env();
  return {
    name: c.BRAND_NAME,
    logoUrl: c.BRAND_LOGO_URL,
    primaryColor: accessiblePrimary(c.BRAND_PRIMARY_COLOR),
    contactEmail: c.BRAND_CONTACT_EMAIL,
    website: c.BRAND_WEBSITE,
    footerText: c.BRAND_FOOTER_TEXT,
  };
}

export function brandingFor(agency: BrandingSource | null | undefined): Branding {
  return resolveBranding(agency, defaultBranding());
}
