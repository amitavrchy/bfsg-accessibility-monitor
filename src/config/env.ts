import { z } from 'zod';

const bool = (def: boolean) =>
  z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) => (v === undefined || v === '' ? def : typeof v === 'boolean' ? v : /^(1|true|yes|on)$/i.test(v)));

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== '' ? v.trim() : undefined));

/**
 * Environment configuration. All values have safe local defaults so that
 * build, tests, and the local CLI work without a .env file.
 */
const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3100),
  LOG_LEVEL: z.string().default('info'),
  PUBLIC_BASE_URL: z.string().default('http://localhost:3100'),
  DATABASE_URL: z
    .string()
    .default('postgresql://bfsg:change-me@localhost:55433/bfsg_monitor?schema=public'),
  REDIS_URL: z.string().default('redis://localhost:56379'),
  ADMIN_API_KEY: z.string().min(8).default('dev-admin-key'),

  SCAN_MAX_PAGES: z.coerce.number().int().positive().max(100).default(12),
  SCAN_PAGE_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  SCAN_TIMEOUT_MS: z.coerce.number().int().positive().default(15 * 60_000),
  SCAN_CONCURRENCY: z.coerce.number().int().positive().default(1),
  SCAN_REQUEST_DELAY_MS: z.coerce.number().int().nonnegative().default(1_500),
  SCAN_RESPECT_ROBOTS: bool(true),
  SCAN_USER_AGENT: z.string().default('BFSG-Accessibility-Monitor/0.2'),
  SCAN_ATTEMPTS: z.coerce.number().int().positive().max(10).default(3),

  REPORTS_DIR: z.string().default('./storage/reports'),
  DEFAULT_LOCALE: z.enum(['de', 'en']).default('de'),
  REPORT_PDF: bool(true),

  BRAND_NAME: z.string().default('BFSG Accessibility Monitor'),
  BRAND_PRIMARY_COLOR: z.string().default('#1f4e79'),
  BRAND_LOGO_URL: optionalString,
  BRAND_CONTACT_EMAIL: optionalString,
  BRAND_WEBSITE: optionalString,
  BRAND_FOOTER_TEXT: optionalString,

  MONITOR_CRON: z.string().default('0 3 1 * *'),
  MONITOR_TZ: z.string().default('Europe/Berlin'),

  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: bool(false),
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  SMTP_FROM: z.string().default('BFSG Monitor <no-reply@example.com>'),
  WEBHOOK_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  NOTIFY_ATTEMPTS: z.coerce.number().int().positive().max(20).default(5),

  SHUTDOWN_GRACE_MS: z.coerce.number().int().nonnegative().default(30_000),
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
