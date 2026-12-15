import { IMPACT_ORDER, type PageType } from '../types';
import { SEVERITY_ORDER } from '../wcag/severity';
import { accessiblePrimary, sanitizeColor } from './branding';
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

/** Only http(s) URLs may end up in href/src attributes of the report. */
export function safeUrl(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

const styles = (primary: string) => `
  :root { --primary: ${primary}; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1a1a1a; margin: 0; line-height: 1.5; font-size: 14px; }
  main { max-width: 1100px; margin: 0 auto; padding: 1.5rem; }
  header.brand { background: var(--primary); color: #fff; padding: 1rem 1.5rem; display: flex; align-items: center; gap: 1rem; }
  header.brand img { max-height: 48px; max-width: 200px; background: #fff; padding: 4px; border-radius: 4px; }
  header.brand .name { font-size: 1.2rem; font-weight: 700; }
  h1 { font-size: 1.7rem; margin: .5rem 0 0; color: var(--primary); }
  h2 { margin-top: 2.2rem; border-bottom: 2px solid var(--primary); color: var(--primary); padding-bottom: .2rem; }
  h3 { margin-bottom: .3rem; } a { color: #0b4f9c; }
  .muted { color: #555; }
  .disclaimer { background: #fff8e1; border-left: 4px solid #8a6500; padding: .75rem 1rem; }
  table { border-collapse: collapse; width: 100%; margin: .8rem 0; } th, td { border: 1px solid #bbb; padding: .35rem .55rem; text-align: left; vertical-align: top; }
  th { background: #eef1f5; } code { font-size: .85em; word-break: break-all; }
  .score { display: flex; gap: 1.5rem; align-items: center; margin: 1rem 0; }
  .score .num { font-size: 3rem; font-weight: 800; color: var(--primary); line-height: 1; }
  .band-good { color: #1b6e2d; } .band-fair { color: #5c5c00; } .band-poor { color: #a04500; } .band-critical { color: #a00000; }
  .impact-critical, .sev-high { color: #a00000; font-weight: 700; } .impact-serious, .sev-medium { color: #8f3b00; font-weight: 700; }
  .impact-moderate, .sev-low { color: #5c4a00; } .impact-minor { color: #333; }
  .badge { padding: 0 .4rem; border-radius: 3px; font-size: .75em; color: #fff; background: #a00000; white-space: nowrap; }
  .badge.regressed { background: #6a1b9a; }
  .hint { background: #f3f7fb; border-left: 3px solid var(--primary); padding: .4rem .7rem; margin: .3rem 0; }
  details { margin: .4rem 0; } summary { cursor: pointer; }
  footer.brand { margin-top: 3rem; border-top: 2px solid var(--primary); padding-top: .8rem; color: #444; font-size: .9em; }
  @media print { header.brand { -webkit-print-color-adjust: exact; print-color-adjust: exact; } h2, h3 { page-break-after: avoid; } tr, .hint { page-break-inside: avoid; } a { color: inherit; } }
`;

export function brandHeaderHtml(model: ReportModel): string {
  const logo = safeUrl(model.branding.logoUrl);
  return `<header class="brand">${logo ? `<img src="${escapeHtml(logo)}" alt="">` : ''}<span class="name">${escapeHtml(model.branding.name)}</span></header>`;
}

export function brandFooterHtml(model: ReportModel, locale: Locale): string {
  const b = model.branding;
  const contact = [b.contactEmail, b.contactPhone, safeUrl(b.website) ?? b.website].filter(Boolean).map(escapeHtml).join(' · ');
  return `<footer class="brand">
    <p><strong>${escapeHtml(b.name)}</strong>${contact ? ` — ${escapeHtml(t(locale, 'footer.contact'))}: ${contact}` : ''}</p>
    ${b.footerText ? `<p>${escapeHtml(b.footerText)}</p>` : ''}
  </footer>`;
}

/** Render a self-contained, accessible HTML report (also used as PDF source). */
export function renderHtmlReport(model: ReportModel, locale: Locale = model.locale): string {
  const tr = (key: MessageKey, params?: Record<string, string | number>) => escapeHtml(t(locale, key, params));
  const primary = accessiblePrimary(sanitizeColor(model.branding.primaryColor));
  const cell = (k: string, v: string | number) => `<tr><th scope="row">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`;

  // ---- Summary
  const score = model.score;
  const scoreHtml = `<div class="score"><div class="num ${score.band ? `band-${score.band}` : ''}" aria-label="${tr('summary.score')}">${
    score.score === null ? tr('score.na') : `${score.score}<small>/100</small>`
  }</div><div><strong>${tr('summary.score')}</strong>${score.band ? ` — ${tr(`score.band.${score.band}` as MessageKey)}` : ''}<br><span class="muted">${tr('summary.scoreNote')}</span></div></div>`;

  const rows: Array<[string, string | number]> = [
    [t(locale, 'summary.pages'), model.totals.pages],
    [t(locale, 'summary.pagesFailed'), model.totals.pagesFailed],
    [t(locale, 'summary.issues'), model.totals.issues],
    [t(locale, 'summary.uniqueRules'), model.totals.uniqueRules],
    ...IMPACT_ORDER.map((i): [string, number] => [t(locale, `impact.${i}`), model.totals.byImpact[i]]),
    ...SEVERITY_ORDER.map((s): [string, number] => [`${t(locale, 'severity.heading')}: ${t(locale, `severity.${s}`)}`, model.totals.bySeverity[s]]),
  ];
  if (model.diff) {
    rows.push(
      [t(locale, 'summary.new'), model.diff.new],
      [t(locale, 'summary.resolved'), model.diff.resolved],
      [t(locale, 'summary.persisting'), model.diff.persisting],
      [t(locale, 'summary.regressed'), model.diff.regressed],
    );
  }
  rows.push([t(locale, 'summary.statement'), t(locale, `statement.status.${model.statement.status}` as MessageKey)]);

  // ---- Diff
  const diffList = (heading: MessageKey, list: NonNullable<ReportModel['diff']>['newIssues'], total: number) =>
    `<h3>${tr(heading)} (${total})</h3>${
      list.length === 0
        ? `<p class="muted">${tr('diff.none')}</p>`
        : `<ul>${list
            .map(
              (e) =>
                `<li><span class="impact-${e.impact}">${tr(`impact.${e.impact}`)}</span> · ${escapeHtml(e.title)} — ${escapeHtml(e.pageUrl)} <code>${escapeHtml(e.selector)}</code></li>`,
            )
            .join('')}${total > list.length ? `<li class="muted">${tr('diff.more', { count: total - list.length })}</li>` : ''}</ul>`
    }`;
  const diffHtml = model.diff
    ? `<h2>${tr('diff.heading')}</h2>
       ${model.diff.previousScanAt ? `<p>${tr('diff.previousScan', { date: formatDate(locale, model.diff.previousScanAt) })}</p>` : ''}
       ${diffList('diff.newList', model.diff.newIssues, model.diff.new)}
       ${diffList('diff.regressedList', model.diff.regressedIssues, model.diff.regressed)}
       ${diffList('diff.resolvedList', model.diff.resolvedIssues, model.diff.resolved)}`
    : `<h2>${tr('diff.heading')}</h2><p>${tr('diff.firstScan')}</p>`;

  // ---- Rules
  const platformLabel = t(locale, `platform.${model.site.platform}` as MessageKey);
  const rulesHtml = model.rules.length
    ? `<table><thead><tr><th scope="col">${tr('rules.heading')}</th><th scope="col">${tr('severity.heading')}</th><th scope="col">${tr('issue.wcag')} / EN 301 549</th><th scope="col">${tr('rules.count')}</th><th scope="col">${tr('rules.pages')}</th></tr></thead><tbody>${model.rules
        .map(
          (r) => `<tr>
          <td><strong>${escapeHtml(r.title)}</strong> <code>${escapeHtml(r.ruleId)}</code>
            <div class="hint"><strong>${tr('rules.fix')}:</strong> ${escapeHtml(r.fix)}</div>
            ${r.platformHint ? `<div class="hint"><strong>${tr('rules.platformHint', { platform: platformLabel })}:</strong> ${escapeHtml(r.platformHint)}</div>` : ''}
            ${safeUrl(r.helpUrl) ? `<a href="${escapeHtml(safeUrl(r.helpUrl))}">${tr('rules.learnMore')}</a>` : ''}</td>
          <td class="sev-${r.severity}">${tr(`severity.${r.severity}`)}<br><span class="impact-${r.impact}">${tr(`impact.${r.impact}`)}</span></td>
          <td>${escapeHtml(r.wcag.join(', ') || '–')}<br><span class="muted">${escapeHtml(r.en301549.join(', '))}</span></td>
          <td>${r.count}</td><td>${r.pages}</td></tr>`,
        )
        .join('')}</tbody></table><p class="muted">${tr('severity.explain')}</p>`
    : `<p>${tr('rules.none')}</p>`;

  // ---- Criteria
  const criteriaHtml = `<table>
      <thead><tr><th scope="col">${tr('criteria.criterion')}</th><th scope="col">${tr('criteria.level')}</th><th scope="col">${tr('criteria.en301549')}</th><th scope="col">${tr('criteria.count')}</th></tr></thead>
      <tbody>${model.criteria
        .map((c) => `<tr><td>${escapeHtml(c.id)} ${escapeHtml(c.title[locale])}</td><td>${escapeHtml(c.level)}</td><td>${escapeHtml(c.en301549)}</td><td>${c.count}</td></tr>`)
        .join('')}${
        model.bestPracticeCount ? `<tr><td colspan="3">${tr('criteria.bestPractice')}</td><td>${model.bestPracticeCount}</td></tr>` : ''
      }</tbody></table>`;

  // ---- Pages
  const pagesHtml = model.pages
    .map((p) => {
      const heading = `<h3>${tr(`pageType.${p.pageType}` as MessageKey)}: <a href="${escapeHtml(safeUrl(p.url) ?? '#')}">${escapeHtml(p.url)}</a></h3>`;
      const notes = p.notes.length ? `<p class="muted">${tr('pages.notes')}: ${escapeHtml(p.notes.join('; '))}</p>` : '';
      if (p.error) return `${heading}<p>${tr('pages.error', { error: p.error })}</p>${notes}`;
      const scoreLine = p.score !== undefined ? `<p class="muted">${tr('pages.pageScore', { score: p.score })}</p>` : '';
      if (p.findings.length === 0) return `${heading}${scoreLine}<p>${tr('pages.noIssues')}</p>${notes}`;
      const rowsHtml = p.findings
        .map(
          (f) => `<tr>
            <td>${f.isNew ? `<span class="badge">${tr('issue.new')}</span> ` : ''}${f.isRegressed ? `<span class="badge regressed">${tr('issue.regressed')}</span> ` : ''}<strong>${escapeHtml(f.title)}</strong> <code>${escapeHtml(f.ruleId)}</code>
              <details><summary>${tr('pages.examples')}</summary><ul>${f.examples
                .map((e) => `<li><code>${escapeHtml(e.selector)}</code></li>`)
                .join('')}${f.count > f.examples.length ? `<li class="muted">${tr('pages.moreElements', { count: f.count - f.examples.length })}</li>` : ''}</ul></details></td>
            <td class="sev-${f.severity}">${tr(`severity.${f.severity}`)}<br><span class="impact-${f.impact}">${tr(`impact.${f.impact}`)}</span></td>
            <td>${escapeHtml(f.wcag.join(', ') || '–')}</td>
            <td>${f.count}</td></tr>`,
        )
        .join('');
      return `${heading}${scoreLine}<table><thead><tr><th scope="col">${tr('issue.rule')}</th><th scope="col">${tr('severity.heading')}</th><th scope="col">${tr('issue.wcag')}</th><th scope="col">${tr('rules.count')}</th></tr></thead><tbody>${rowsHtml}</tbody></table>${notes}`;
    })
    .join('\n');

  // ---- Statement
  const st = model.statement;
  const sig = st.signals;
  const yn = (b: boolean) => tr(b ? 'statement.yes' : 'statement.no');
  const statementHtml = `<h2>${tr('statement.heading')}</h2><p class="muted">${tr('statement.explain')}</p>
    <table><tbody>${cell(t(locale, 'summary.statement'), t(locale, `statement.status.${st.status}` as MessageKey))}
      ${st.url ? `<tr><th scope="row">${tr('statement.url')}</th><td><a href="${escapeHtml(safeUrl(st.url) ?? '#')}">${escapeHtml(st.url)}</a></td></tr>` : ''}
      ${st.linkText ? cell(t(locale, 'statement.linkText'), st.linkText) : ''}
      ${sig ? `<tr><th scope="row">${tr('statement.signal.bfsg')}</th><td>${yn(sig.mentionsBfsg)}</td></tr><tr><th scope="row">${tr('statement.signal.contact')}</th><td>${yn(sig.hasContact)}</td></tr><tr><th scope="row">${tr('statement.signal.surveillance')}</th><td>${yn(sig.mentionsMarketSurveillance)}</td></tr>` : ''}
    </tbody></table>
    ${st.status === 'missing' ? `<p>${tr('statement.adviceMissing')}</p>` : ''}${st.status === 'found_not_linked' ? `<p>${tr('statement.adviceNotLinked')}</p>` : ''}`;

  // ---- Scope
  const crawl = model.crawl;
  const legal = (['imprint', 'privacy', 'terms', 'withdrawal'] as PageType[])
    .map((k) => `${t(locale, `pageType.${k}` as MessageKey)}: ${crawl.legalPages[k] ? crawl.legalPages[k] : t(locale, 'scope.notFound')}`)
    .join('; ');
  const scopeHtml = `<h2>${tr('scope.heading')}</h2><p>${tr('scope.method')}</p><ul>
    <li>${tr('scope.legalPages')}: ${escapeHtml(legal)}</li>
    <li>${crawl.consent?.dismissed ? tr('scope.consentDismissed', { cmp: crawl.consent.cmp ?? '?' }) : tr('scope.consentNotFound')}</li>
    ${crawl.cart?.attempted ? `<li>${crawl.cart.filled ? tr('scope.cartFilled') : tr('scope.cartEmpty')}</li>` : ''}
    ${crawl.robotsSkipped.length ? `<li>${tr('scope.robotsSkipped', { pages: crawl.robotsSkipped.join(', ') })}</li>` : ''}
    ${crawl.truncated ? `<li>${tr(`scope.truncated.${crawl.truncated}` as MessageKey)}</li>` : ''}</ul>`;

  // ---- Manual checklist
  const manualHtml = `<h2>${tr('manual.heading')}</h2><p>${tr('manual.intro')}</p>
    <table><thead><tr><th scope="col">${tr('manual.check')}</th><th scope="col">${tr('manual.howToTest')}</th><th scope="col">${tr('manual.criteria')}</th><th scope="col">${tr('manual.status')}</th></tr></thead><tbody>${model.manualChecks
      .map(
        (c) => `<tr><td><strong>${escapeHtml(c.title)}</strong><br><span class="muted">${tr(`manual.area.${c.area}` as MessageKey)}</span></td><td>${escapeHtml(c.howToTest)}${c.note ? `<br><em>${escapeHtml(c.note)}</em>` : ''}</td><td>${escapeHtml(c.criteria.join(', '))}</td><td>${tr(`manual.status.${c.status}` as MessageKey)}</td></tr>`,
      )
      .join('')}</tbody></table>`;

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${tr('report.title')} – ${escapeHtml(model.site.name)}</title>
  <style>${styles(primary)}</style>
</head>
<body>
  ${brandHeaderHtml(model)}
  <main>
    <h1>${tr('report.title')}</h1>
    <p class="muted">${tr('report.subtitle', { siteUrl: model.site.url })}</p>
    <p>${escapeHtml(model.site.name)} · ${tr('report.platform')}: <strong>${escapeHtml(platformLabel)}</strong> ·
       ${tr('report.generatedAt')}: ${escapeHtml(formatDate(locale, model.generatedAt))}
       ${model.scan.id ? ` · ${tr('report.scanId')}: <code>${escapeHtml(model.scan.id)}</code>` : ''}
       ${model.client ? `<br>${tr('report.preparedFor', { name: model.client.name })}` : ''} · ${tr('report.preparedBy', { name: model.branding.name })}</p>
    <aside class="disclaimer" role="note"><strong>${tr('report.disclaimerHeading')}:</strong> ${tr('report.disclaimer')}</aside>

    <h2>${tr('summary.heading')}</h2>
    ${scoreHtml}
    <table><tbody>${rows.map(([k, v]) => cell(k, v)).join('')}</tbody></table>

    ${diffHtml}

    <h2>${tr('rules.heading')}</h2>
    <p>${tr('rules.intro')}</p>
    ${rulesHtml}

    <h2>${tr('criteria.heading')}</h2>
    ${criteriaHtml}

    <h2>${tr('pages.heading')}</h2>
    ${pagesHtml}

    ${statementHtml}
    ${scopeHtml}
    ${manualHtml}
    <aside class="disclaimer" role="note"><strong>${tr('report.disclaimerHeading')}:</strong> ${tr('report.disclaimer')}</aside>
    ${brandFooterHtml(model, locale)}
  </main>
</body>
</html>`;
}
