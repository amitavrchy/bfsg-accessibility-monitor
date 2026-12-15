import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { renderHtmlReport } from './html';
import type { Locale } from './i18n';
import { t } from './i18n';
import { renderJsonReport, type ReportModel } from './model';
import { renderPdfFromHtml } from './pdf';

export * from './model';
export * from './html';
export * from './i18n';
export { renderPdfFromHtml } from './pdf';

export type ReportFormatName = 'json' | 'html' | 'pdf';

export interface WrittenReport {
  format: ReportFormatName;
  locale: Locale;
  /** path relative to reportsDir */
  relativePath: string;
}

/** Write JSON/HTML (and optionally PDF) reports for a model into `<reportsDir>/<folder>/`. */
export async function writeReports(
  model: ReportModel,
  reportsDir: string,
  folder: string,
  opts: { locales: Locale[]; pdf: boolean },
): Promise<WrittenReport[]> {
  const dir = path.join(reportsDir, folder);
  await mkdir(dir, { recursive: true });
  const out: WrittenReport[] = [];

  for (const locale of opts.locales) {
    const localized: ReportModel = { ...model, locale };
    const jsonName = `report.${locale}.json`;
    await writeFile(path.join(dir, jsonName), renderJsonReport(localized));
    out.push({ format: 'json', locale, relativePath: path.join(folder, jsonName) });

    const html = renderHtmlReport(localized, locale);
    const htmlName = `report.${locale}.html`;
    await writeFile(path.join(dir, htmlName), html);
    out.push({ format: 'html', locale, relativePath: path.join(folder, htmlName) });

    if (opts.pdf) {
      const pdfName = `report.${locale}.pdf`;
      await writeFile(path.join(dir, pdfName), await renderPdfFromHtml(html, { brandName: model.branding.name, pageLabel: t(locale, 'footer.page') }));
      out.push({ format: 'pdf', locale, relativePath: path.join(folder, pdfName) });
    }
  }
  return out;
}
