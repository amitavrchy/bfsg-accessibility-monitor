import { z } from 'zod';
import { escapeHtml, safeUrl } from '../report/html';
import { formatDate, t, type Locale } from '../report/i18n';
import type { ReportModel } from '../report/model';

/** Manual inputs for the statement draft (stored per site in `Site.statementInput`). */
export const StatementInputSchema = z.object({
  organisation: z.string().min(1).max(200).optional(),
  address: z.string().max(400).optional(),
  contactEmail: z.string().max(200).optional(),
  contactPhone: z.string().max(100).optional(),
  features: z.array(z.string().max(300)).max(20).optional(),
  manualAuditDone: z.boolean().optional(),
  authorityName: z.string().max(200).optional(),
  authorityUrl: z.string().max(300).optional(),
});
export type StatementInput = z.infer<typeof StatementInputSchema>;

export interface StatementDraft {
  locale: Locale;
  /** Always true: the output is a draft and must be reviewed before publication. */
  draft: true;
  title: string;
  html: string;
  markdown: string;
}

const MAX_KNOWN = 15;

/**
 * Build a Barrierefreiheitserklärung draft from a report model + manual inputs. Pure.
 * Missing inputs are rendered as clearly marked placeholders. The text never claims conformity.
 */
export function buildStatementDraft(model: ReportModel, input: StatementInput, locale: Locale): StatementDraft {
  const ph = t(locale, 'stmt.placeholder');
  const org = input.organisation?.trim() || ph;
  const url = model.site.url;
  const date = formatDate(locale, model.generatedAt).split(',')[0];
  const known = model.criteria.filter((c) => c.level === 'A' || c.level === 'AA').slice(0, MAX_KNOWN);
  const features = (input.features ?? []).filter(Boolean).join('; ') || ph;
  const contactLines = [input.organisation, input.address, input.contactEmail, input.contactPhone].filter(Boolean) as string[];
  if (contactLines.length === 0) contactLines.push(ph);
  const authority = [input.authorityName, input.authorityUrl].filter(Boolean).join(' – ') || ph;
  const hasIssues = known.length > 0;

  const sections: Array<{ h: string; paras: string[]; list?: string[] }> = [
    { h: t(locale, 'stmt.serviceHeading'), paras: [t(locale, 'stmt.serviceText', { url })] },
    { h: t(locale, 'stmt.statusHeading'), paras: [t(locale, hasIssues ? 'stmt.statusPartial' : 'stmt.statusPending')] },
    { h: t(locale, 'stmt.measuresHeading'), paras: [t(locale, 'stmt.measuresText', { features })] },
    {
      h: t(locale, 'stmt.knownIssuesHeading'),
      paras: [hasIssues ? t(locale, 'stmt.knownIssuesIntro', { date }) : t(locale, 'stmt.knownIssuesNone')],
      list: known.map(
        (c) => `${t(locale, 'stmt.criterion', { id: c.id, title: c.title[locale] })} (EN 301 549 ${c.en301549}, ${t(locale, 'stmt.occurrences', { count: c.count })})`,
      ),
    },
    {
      h: t(locale, 'stmt.preparedHeading'),
      paras: [t(locale, 'stmt.preparedText', { date, manual: input.manualAuditDone ? t(locale, 'stmt.preparedManual') : '' })],
    },
    { h: t(locale, 'stmt.feedbackHeading'), paras: [t(locale, 'stmt.feedbackText')], list: contactLines },
    { h: t(locale, 'stmt.enforcementHeading'), paras: [t(locale, 'stmt.enforcementText'), authority] },
  ];

  const title = t(locale, 'stmt.title');
  const intro = t(locale, 'stmt.intro', { organisation: org, url });
  const banner = t(locale, 'stmt.draftBanner');

  const markdown = [
    `> **${banner}**`,
    '',
    `# ${title}`,
    '',
    intro,
    '',
    ...sections.flatMap((s) => [`## ${s.h}`, '', ...s.paras.flatMap((p) => [p, '']), ...(s.list ? [...s.list.map((l) => `- ${l}`), ''] : [])]),
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} (${locale === 'de' ? 'Entwurf' : 'draft'})</title>
<style>body{font-family:system-ui,sans-serif;max-width:48rem;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#1a1a1a}.draft{background:#fff8e1;border-left:4px solid #8a6500;padding:.75rem 1rem;font-weight:600}</style></head>
<body><main>
<p class="draft" role="note">${escapeHtml(banner)}</p>
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(intro)}</p>
${sections
  .map(
    (s) =>
      `<h2>${escapeHtml(s.h)}</h2>${s.paras.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}${
        s.list ? `<ul>${s.list.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>` : ''
      }`,
  )
  .join('\n')}
${safeUrl(input.authorityUrl) ? `<p><a href="${escapeHtml(safeUrl(input.authorityUrl))}">${escapeHtml(input.authorityUrl)}</a></p>` : ''}
</main></body></html>`;

  return { locale, draft: true, title, html, markdown };
}
