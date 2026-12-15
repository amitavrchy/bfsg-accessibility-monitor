import { escapeHtml } from './html';

export interface PdfOptions {
  /** Shown in the page footer (white-label brand name). */
  brandName?: string;
  /** Localised "Page" label for the page counter. */
  pageLabel?: string;
}

/**
 * Render an HTML report to PDF using Playwright's Chromium (page.pdf()).
 * Requires `npx playwright install chromium`. Adds a footer with brand name and page numbers.
 */
export async function renderPdfFromHtml(html: string, opts: PdfOptions = {}): Promise<Buffer> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const footer = `<div style="font-size:8px;width:100%;padding:0 12mm;color:#444;display:flex;justify-content:space-between;font-family:sans-serif">
      <span>${escapeHtml(opts.brandName ?? '')}</span><span>${escapeHtml(opts.pageLabel ?? 'Page')} <span class="pageNumber"></span>/<span class="totalPages"></span></span></div>`;
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate: footer,
      margin: { top: '15mm', bottom: '18mm', left: '12mm', right: '12mm' },
    });
  } finally {
    await browser.close();
  }
}
