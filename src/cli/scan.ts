import '../config/loadEnvFile';
import path from 'node:path';
import { env } from '../config/env';
import { buildReportModel, writeReports } from '../report';
import { crawlSite } from '../scanner/crawler';
import type { Platform } from '../types';

/**
 * Local one-off scan without DB/Redis — handy for sales demos and pre-audits.
 * Usage: npm run scan:local -- https://shop.example.de [shopify|shopware|woocommerce] [--pdf] [--max-pages=N]
 */
async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const url = args.find((a) => /^https?:\/\//.test(a));
  if (!url) {
    console.error('Usage: npm run scan:local -- <url> [shopify|shopware|woocommerce] [--pdf] [--max-pages=N]');
    process.exit(2);
  }
  const platform = args.find((a) => ['shopify', 'shopware', 'woocommerce'].includes(a)) as Platform | undefined;
  const maxArg = args.find((a) => a.startsWith('--max-pages='));
  const maxPages = maxArg ? Number(maxArg.split('=')[1]) : undefined;
  const result = await crawlSite(url, { platform, maxPages });
  const model = buildReportModel(result, { siteName: new URL(url).host, locale: env().DEFAULT_LOCALE });
  const folder = path.join('local', `${new URL(url).host}-${Date.now()}`);
  const written = await writeReports(model, env().REPORTS_DIR, folder, {
    locales: ['de', 'en'],
    pdf: args.includes('--pdf'),
  });
  console.log(`Platform: ${result.platform} · pages: ${model.totals.pages} · issues: ${model.totals.issues}`);
  for (const w of written) console.log(`  ${w.format.toUpperCase()} (${w.locale}): ${path.join(env().REPORTS_DIR, w.relativePath)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
