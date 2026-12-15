# CLAUDE.md — bfsg-accessibility-monitor

## Context
A product for **BFSG/EAA accessibility compliance** of B2C e-commerce shops (DE/AT/NL, 10–250 staff,
Shopify/Shopware/WooCommerce). It is sold as a fixed-price fix sprint (~€4,000) plus a monthly
monitoring retainer (~€149/mo). The README holds the business brief. Reports are customer-facing
and **German-first**, and they must never claim legal compliance: automated checks cover only part
of WCAG, and the disclaimer must stay in every report.

## Architecture
```
API (Fastify, src/index.ts) ──enqueue──> Redis/BullMQ "scan" ──> Worker (src/worker/index.ts)
  │  /docs (OpenAPI), /dashboard (SSR)                              │ crawlSite (Playwright + axe)
  └──── Prisma/Postgres <──── persist pages/issues, diff (new/persisting/resolved/regressed), write reports
Worker also runs: "notify" queue (SMTP/webhook delivery, retries) and "monitor-scheduler"
  (one BullMQ job scheduler per Schedule row = per-site cron+tz, synced on start, every 5 min and on API change)
```
- **Pure core** (no IO, fully unit-tested): `src/wcag/*`, `src/diff/diff.ts`, `src/report/{model,html,i18n,score,branding}`,
  `src/statement/generator.ts`, `src/notify/{templates,webhook}.ts`, `src/api/scope.ts`, `src/lib/apiKeys.ts`,
  `src/scanner/{platforms,discovery,robots}.ts`, `normalizeViolations` in `src/scanner/axeRunner.ts`, `src/lib/fingerprint.ts`.
- **IO edges**: `scanner/{crawler,cart,consent}.ts` (Playwright), `report/pdf.ts`, `db/prisma.ts`, `queue/queues.ts`, `worker/*`, `notify/{deliver,enqueue}.ts`, `api/*`, `dashboard/routes.ts`.
- Domain types live in `src/types.ts` (lowercase enums). Prisma uses UPPERCASE enums; convert via `src/db/mappers.ts`.
- Multi-tenancy: Agency -> Client -> Site. Every tenant route has `requireAuth` (`src/api/auth.ts`) which sets `req.principal` (admin | agency | client, optional read-only). Queries **must** use `clientWhere/siteWhere/scanWhere(req.principal)` (`src/api/scope.ts`); out-of-scope ids return 404. API keys are stored as SHA-256 hash only (shown once). The dashboard uses the same keys via an HttpOnly cookie and the same scoping.
- Issue identity across scans = `fingerprint` = sha1(ruleId | normalized URL path | selector). Changing this breaks the history diff, so treat it as a migration.
- Scan processor is idempotent per scan (a retry wipes pages/reports of the failed attempt). Final failure -> `FAILED` + notification.
- Request/response schemas in the OpenAPI doc are generated from zod for documentation only; validation happens in handlers (`ZodError` -> 400).

## Conventions
- TypeScript strict, CommonJS output (`module: NodeNext`, no `"type": "module"`), extensionless relative imports.
- Prisma client and BullMQ queues are **lazy**. Importing modules must not open DB/Redis connections, because tests rely on this.
- Heavy deps (`playwright`, `@axe-core/playwright`) are dynamically imported inside functions.
- New user-facing strings go into **both** `src/report/i18n/en.ts` and `de.ts` (a test enforces key parity).
- Escape all scanned content in HTML via `escapeHtml`.
- Validate request input with zod. `ZodError` maps to 400 in `api/server.ts`.
- Mark unfinished work with `TODO:` comments.
- Entrypoints import `src/config/loadEnvFile` first (loads `.env`); never import it from library code or tests.
- Statement drafts and reports must keep the disclaimer / DRAFT marker; never claim legal compliance.
- Webhook secrets are write-only (never returned by the API, never stored in notification payloads).
- Never commit `.env` or real secrets. `.env.example` holds placeholders only.

## Commands
```bash
npm install                  # runs prisma generate (postinstall)
npm run build                # tsc -> dist/
npm run typecheck            # incl. tests
npm test                     # vitest, no DB/Redis/browser needed
npm run dev                  # API with watch
npm run worker               # worker + monthly scheduler
npm run scan:local -- <url> [shopify|shopware|woocommerce] [--pdf]
docker-compose up -d postgres redis   # postgres 127.0.0.1:55433 + redis 127.0.0.1:56379 (non-standard ports on purpose)
npx prisma migrate deploy    # apply migrations; `migrate dev` for schema changes
npm run statement:local -- <report.json>   # accessibility statement draft
npx playwright install chromium
```

## Testing
- Unit tests live in `tests/*.test.ts`. Fixtures are in `tests/fixtures/`.
- Keep tests free of network, browser, and DB. Test the pure core directly and the API via `app.inject` (auth guards only).
