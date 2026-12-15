import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Load `.env` from the working directory into process.env (entrypoints only; never in tests).
 * Uses Node's built-in loader (Node >= 20.12). Existing environment variables win.
 */
export function loadDotEnv(file = path.resolve(process.cwd(), '.env')): void {
  if (!existsSync(file)) return;
  const loader = (process as unknown as { loadEnvFile?: (p: string) => void }).loadEnvFile;
  loader?.(file);
}
