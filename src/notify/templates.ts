import { escapeHtml } from '../report/html';
import { t, type Locale } from '../report/i18n';

export interface ScanNotificationInput {
  locale: Locale;
  siteName: string;
  siteUrl: string;
  brandName: string;
  failed?: boolean;
  error?: string;
  summary?: { new: number; resolved: number; persisting: number; regressed: number; issues: number; score: number | null };
  reportLinks?: Array<{ label: string; url: string }>;
}

/** Plain-text + HTML e-mail for a finished (or failed) scan. Pure. */
export function renderScanEmail(i: ScanNotificationInput): { subject: string; text: string; html: string } {
  const { locale } = i;
  const subject = i.failed
    ? t(locale, 'email.subject.failed', { site: i.siteName })
    : t(locale, 'email.subject.completed', { site: i.siteName, new: i.summary?.new ?? 0, resolved: i.summary?.resolved ?? 0 });
  const intro = i.failed
    ? t(locale, 'email.failed', { site: i.siteName, url: i.siteUrl, error: i.error ?? '?' })
    : t(locale, 'email.completed', { site: i.siteName, url: i.siteUrl });
  const lines: string[] = [];
  if (i.summary && !i.failed) {
    const s = i.summary;
    lines.push(
      `${t(locale, 'summary.issues')}: ${s.issues}`,
      `${t(locale, 'summary.score')}: ${s.score ?? t(locale, 'score.na')}`,
      `${t(locale, 'summary.new')}: ${s.new}`,
      `${t(locale, 'summary.regressed')}: ${s.regressed}`,
      `${t(locale, 'summary.resolved')}: ${s.resolved}`,
      `${t(locale, 'summary.persisting')}: ${s.persisting}`,
    );
  }
  const links = i.reportLinks ?? [];
  const text = [
    t(locale, 'email.greeting'),
    '',
    intro,
    '',
    ...lines,
    ...(links.length ? ['', `${t(locale, 'email.reportLinks')}:`, ...links.map((l) => `- ${l.label}: ${l.url}`)] : []),
    '',
    t(locale, 'report.disclaimer'),
    '',
    `${t(locale, 'email.signature')},`,
    i.brandName,
  ].join('\n');
  const html = `<p>${escapeHtml(t(locale, 'email.greeting'))}</p><p>${escapeHtml(intro)}</p>${
    lines.length ? `<ul>${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>` : ''
  }${links.length ? `<p>${escapeHtml(t(locale, 'email.reportLinks'))}:</p><ul>${links.map((l) => `<li><a href="${escapeHtml(l.url)}">${escapeHtml(l.label)}</a></li>`).join('')}</ul>` : ''}<p><small>${escapeHtml(
    t(locale, 'report.disclaimer'),
  )}</small></p><p>${escapeHtml(t(locale, 'email.signature'))},<br>${escapeHtml(i.brandName)}</p>`;
  return { subject, text, html };
}
