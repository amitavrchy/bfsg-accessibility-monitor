import { escapeHtml } from '../report/html';
import { t, type Locale, type MessageKey } from '../report/i18n';

export interface Column<T> {
  header: MessageKey;
  cell: (row: T) => string;
}

const CSS = `
 body{font-family:system-ui,sans-serif;margin:0;color:#1a1a1a;line-height:1.5}
 header{background:#1f4e79;color:#fff;padding:.7rem 1.2rem;display:flex;gap:1rem;align-items:center;justify-content:space-between}
 header a{color:#fff} main{max-width:1100px;margin:0 auto;padding:1rem 1.2rem 3rem}
 table{border-collapse:collapse;width:100%;margin:.8rem 0} th,td{border:1px solid #bbb;padding:.35rem .55rem;text-align:left;vertical-align:top} th{background:#eef1f5}
 a{color:#0b4f9c} .muted{color:#555} .skip{position:absolute;left:-999px} .skip:focus{left:0;background:#fff;color:#000;padding:.5rem}
 input,button{font:inherit;padding:.4rem .6rem} label{display:block;margin:.5rem 0 .2rem} nav.pager{display:flex;gap:1rem}
 .status-COMPLETED{color:#1b6e2d;font-weight:600}.status-FAILED{color:#a00000;font-weight:600}.status-RUNNING,.status-QUEUED{color:#8f3b00;font-weight:600}
`;

/** Shared page shell with skip link, language switch and sign-out. Pure. */
export function layout(locale: Locale, title: string, body: string, opts: { signedIn: boolean; path?: string } = { signedIn: false }): string {
  const other: Locale = locale === 'de' ? 'en' : 'de';
  const here = opts.path ?? '/dashboard';
  const sep = here.includes('?') ? '&' : '?';
  return `<!DOCTYPE html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} – ${escapeHtml(t(locale, 'ui.title'))}</title><style>${CSS}</style></head><body>
<a class="skip" href="#main">${escapeHtml(t(locale, 'ui.skipToContent'))}</a>
<header><strong><a href="/dashboard?lang=${locale}">${escapeHtml(t(locale, 'ui.title'))}</a></strong>
<span><a href="${escapeHtml(here)}${sep}lang=${other}" hreflang="${other}" lang="${other}">${other.toUpperCase()}</a>
${opts.signedIn ? ` · <form method="post" action="/dashboard/logout" style="display:inline"><button type="submit">${escapeHtml(t(locale, 'ui.logout'))}</button></form>` : ''}</span></header>
<main id="main"><h1>${escapeHtml(title)}</h1>${body}<p class="muted">${escapeHtml(t(locale, 'ui.readOnly'))}</p></main></body></html>`;
}

export function table<T>(locale: Locale, cols: Array<Column<T>>, rows: T[]): string {
  if (rows.length === 0) return `<p>${escapeHtml(t(locale, 'ui.noData'))}</p>`;
  return `<table><thead><tr>${cols.map((c) => `<th scope="col">${escapeHtml(t(locale, c.header))}</th>`).join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${cols.map((c) => `<td>${c.cell(r)}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`;
}

export function pager(locale: Locale, basePath: string, page: number, totalPages: number): string {
  if (totalPages <= 1) return '';
  const q = (p: number) => `${basePath}${basePath.includes('?') ? '&' : '?'}page=${p}&lang=${locale}`;
  return `<nav class="pager" aria-label="${escapeHtml(t(locale, 'ui.page'))}">${page > 1 ? `<a href="${escapeHtml(q(page - 1))}">${escapeHtml(t(locale, 'ui.prev'))}</a>` : ''}<span>${page} / ${totalPages}</span>${
    page < totalPages ? `<a href="${escapeHtml(q(page + 1))}">${escapeHtml(t(locale, 'ui.next'))}</a>` : ''
  }</nav>`;
}

export function loginPage(locale: Locale, error?: boolean): string {
  return layout(
    locale,
    t(locale, 'ui.login'),
    `${error ? `<p role="alert"><strong>${escapeHtml(t(locale, 'ui.invalidKey'))}</strong></p>` : ''}<p>${escapeHtml(t(locale, 'ui.loginHelp'))}</p>
<form method="post" action="/dashboard/login"><input type="hidden" name="lang" value="${locale}">
<label for="key">${escapeHtml(t(locale, 'ui.apiKey'))}</label><input id="key" name="key" type="password" autocomplete="off" required size="48">
<p><button type="submit">${escapeHtml(t(locale, 'ui.login'))}</button></p></form>`,
    { signedIn: false },
  );
}

export const link = (href: string, text: string) => `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`;
