import { IMPACT_ORDER } from '../types';
import { formatDate, t, type Locale, type MessageKey } from './i18n';
import type { ReportModel } from './model';

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STYLES = `
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1a1a1a; margin: 2rem; line-height: 1.5; }
  h1 { font-size: 1.6rem; margin-bottom: 0; } h2 { margin-top: 2rem; border-bottom: 2px solid #ddd; }
  .muted { color: #555; } .disclaimer { background: #fff8e1; border-left: 4px solid #f0b400; padding: .75rem 1rem; }
  table { border-collapse: collapse; width: 100%; margin: 1rem 0; } th, td { border: 1px solid #ccc; padding: .4rem .6rem; text-align: left; vertical-align: top; }
  th { background: #f2f2f2; } code { font-size: .85em; word-break: break-all; }
  .impact-critical { color: #a00000; font-weight: 700; } .impact-serious { color: #b34700; font-weight: 700; }
  .impact-moderate { color: #6b5900; } .impact-minor { color: #333; }
  .badge-new { background: #a00000; color: #fff; padding: 0 .35rem; border-radius: 3px; font-size: .75em; }
  @media print { body { margin: 0; } h2 { page-break-after: avoid; } tr { page-break-inside: avoid; } }
`;

/** Render a self-contained, accessible HTML report (also used as PDF source). */
export function renderHtmlReport(model: ReportModel, locale: Locale = model.locale): string {
  const tr = (key: MessageKey, params?: Record<string, string | number>) => escapeHtml(t(locale, key, params));

  const summaryRows: Array<[string, string | number]> = [
    [t(locale, 'summary.pages'), model.totals.pages],
    [t(locale, 'summary.issues'), model.totals.issues],
    ...IMPACT_ORDER.map((i): [string, number] => [t(locale, `impact.${i}`), model.totals.byImpact[i]]),
  ];
  if (model.diff) {
    summaryRows.push(
      [t(locale, 'summary.new'), model.diff.new],
      [t(locale, 'summary.resolved'), model.diff.resolved],
      [t(locale, 'summary.persisting'), model.diff.persisting],
    );
  }

  const criteriaTable = `
    <table>
      <thead><tr><th scope="col">${tr('criteria.criterion')}</th><th scope="col">${tr('criteria.level')}</th><th scope="col">${tr('criteria.en301549')}</th><th scope="col">${tr('criteria.count')}</th></tr></thead>
      <tbody>${model.criteria
        .map(
          (c) =>
            `<tr><td>${escapeHtml(c.id)} ${escapeHtml(c.title[locale])}</td><td>${escapeHtml(c.level)}</td><td>${escapeHtml(c.en301549)}</td><td>${c.count}</td></tr>`,
        )
        .join('')}</tbody>
    </table>`;

  const pagesHtml = model.pages
    .map((p) => {
      const heading = `<h3>${tr(`pageType.${p.pageType}`)}: <a href="${escapeHtml(p.url)}">${escapeHtml(p.url)}</a></h3>`;
      if (p.error) return `${heading}<p>${tr('pages.error', { error: p.error })}</p>`;
      if (p.issues.length === 0) return `${heading}<p>${tr('pages.noIssues')}</p>`;
      const rows = p.issues
        .map(
          (i) => `<tr>
            <td>${i.isNew ? `<span class="badge-new">${tr('issue.new')}</span> ` : ''}<code>${escapeHtml(i.ruleId)}</code><br>${escapeHtml(i.help)}</td>
            <td class="impact-${i.impact}">${tr(`impact.${i.impact}`)}</td>
            <td>${escapeHtml(i.wcag.join(', '))}</td>
            <td><code>${escapeHtml(i.selector)}</code></td>
            <td>${i.helpUrl ? `<a href="${escapeHtml(i.helpUrl)}">${escapeHtml(i.helpUrl)}</a>` : ''}</td>
          </tr>`,
        )
        .join('');
      return `${heading}
        <table>
          <thead><tr><th scope="col">${tr('issue.rule')}</th><th scope="col">${tr('issue.impact')}</th><th scope="col">${tr('issue.wcag')}</th><th scope="col">${tr('issue.element')}</th><th scope="col">${tr('issue.howToFix')}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${tr('report.title')} – ${escapeHtml(model.site.name)}</title>
  <style>${STYLES}</style>
</head>
<body>
  <main>
    <h1>${tr('report.title')}</h1>
    <p class="muted">${tr('report.subtitle', { siteUrl: model.site.url })}</p>
    <p>${tr('report.platform')}: <strong>${escapeHtml(model.site.platform)}</strong> ·
       ${tr('report.generatedAt')}: ${escapeHtml(formatDate(locale, model.generatedAt))}</p>
    <p class="disclaimer">${tr('report.disclaimer')}</p>

    <h2>${tr('summary.heading')}</h2>
    <table><tbody>${summaryRows
      .map(([k, v]) => `<tr><th scope="row">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
      .join('')}</tbody></table>

    <h2>${tr('criteria.heading')}</h2>
    ${criteriaTable}

    <h2>${tr('pages.heading')}</h2>
    ${pagesHtml}
  </main>
</body>
</html>`;
}
