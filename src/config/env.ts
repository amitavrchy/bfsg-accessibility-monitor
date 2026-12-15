import { z } from 'zod';

/**
 * Environment configuration. All values have safe local defaults so that
 * build, tests, and the local CLI work without a .env file.
 */
const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.string().default('info'),
  DATABASE_URL: z
    .string()
    .default('postgresql://bfsg:change-me@localhost:5432/bfsg_monitor?schema=public'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  ADMIN_API_KEY: z.string().default('dev-admin-key'),
  SCAN_MAX_PAGES: z.coerce.number().int().positive().default(10),
  SCAN_PAGE_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  SCAN_CONCURRENCY: z.coerce.number().int().positive().default(1),
  SCAN_USER_AGENT: z.string().default('BFSG-Accessibility-Monitor/0.1'),
  REPORTS_DIR: z.string().default('./storage/reports'),
  DEFAULT_LOCALE: z.enum(['de', 'en']).default('de'),
  MONITOR_CRON: z.string().default('0 3 1 * *'),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return EnvSchema.parse(source);
}

export function env(): Env {
  if (!cached) cached = loadEnv();
  return cached;
}
