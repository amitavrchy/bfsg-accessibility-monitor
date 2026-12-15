/**
 * Render an HTML report to PDF using Playwright's Chromium (page.pdf()).
 * Requires `npx playwright install chromium`.
 *
 * TODO: add header/footer with client branding (white-label for agency partners).
 */
export async function renderPdfFromHtml(html: string): Promise<Buffer> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    return await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '15mm', bottom: '15mm', left: '12mm', right: '12mm' },
    });
  } finally {
    await browser.close();
  }
}
