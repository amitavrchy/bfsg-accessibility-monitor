import type { Branding } from '../types';

export const DEFAULT_PRIMARY = '#1f4e79';

/** Accept only hex colours (#rgb, #rrggbb) — the value ends up in CSS. */
export function sanitizeColor(value: string | null | undefined, fallback = DEFAULT_PRIMARY): string {
  if (!value) return fallback;
  const v = value.trim();
  if (/^#[0-9a-f]{3}$/i.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  return fallback;
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const h = sanitizeColor(hex);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two colours. */
export function contrastRatio(a: string, b: string): number {
  const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * The brand colour is used for headings and as background of white header text,
 * so it must reach 4.5:1 against white. Otherwise fall back to the accessible default.
 * (An accessibility report should not ship with its own contrast failure.)
 */
export function accessiblePrimary(color: string | null | undefined): string {
  const c = sanitizeColor(color);
  return contrastRatio(c, '#ffffff') >= 4.5 ? c : DEFAULT_PRIMARY;
}

export interface BrandingSource {
  brandName?: string | null;
  name?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  website?: string | null;
  footerText?: string | null;
}

/** Merge agency branding over the instance defaults. Pure. */
export function resolveBranding(agency: BrandingSource | null | undefined, defaults: Branding): Branding {
  if (!agency) return { ...defaults, primaryColor: accessiblePrimary(defaults.primaryColor) };
  return {
    name: agency.brandName || agency.name || defaults.name,
    logoUrl: agency.logoUrl || undefined,
    primaryColor: accessiblePrimary(agency.primaryColor || defaults.primaryColor),
    contactEmail: agency.contactEmail || undefined,
    contactPhone: agency.contactPhone || undefined,
    website: agency.website || undefined,
    footerText: agency.footerText || undefined,
  };
}
