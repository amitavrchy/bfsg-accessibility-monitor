import '../config/loadEnvFile';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ReportModel } from '../report';
import { buildStatementDraft, StatementInputSchema } from '../statement/generator';

/**
 * Generate a Barrierefreiheitserklärung draft (de + en) from a saved JSON report.
 * Usage: npm run statement:local -- <report.json> [inputs.json] [outDir]
 */
async function main(): Promise<void> {
  const [reportFile, inputFile, outDir = 'storage/statements'] = process.argv.slice(2);
  if (!reportFile) {
    console.error('Usage: npm run statement:local -- <report.json> [inputs.json] [outDir]');
    process.exit(2);
  }
  const model = JSON.parse(await readFile(reportFile, 'utf8')) as ReportModel;
  const input = StatementInputSchema.parse(inputFile ? JSON.parse(await readFile(inputFile, 'utf8')) : {});
  await mkdir(outDir, { recursive: true });
  for (const locale of ['de', 'en'] as const) {
    const draft = buildStatementDraft(model, input, locale);
    await writeFile(path.join(outDir, `statement.${locale}.html`), draft.html);
    await writeFile(path.join(outDir, `statement.${locale}.md`), draft.markdown);
    console.log(`DRAFT (${locale}): ${path.join(outDir, `statement.${locale}.html`)}`);
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
