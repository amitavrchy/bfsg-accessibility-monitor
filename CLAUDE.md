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
        │                                                          │ crawlSite (Playwright + axe)
        └──── Prisma/Postgres <──── persist pages/issues, diff vs previous scan, write reports
Scheduler: BullMQ job scheduler "monitor-scheduler" (MONITOR_CRON, Europe/Berlin) → runMonthlyMonitoring()
```
- **Pure core** (no IO, fully unit-tested): `src/wcag/*`, `src/diff/diff.ts`, `src/report/{model,html,i18n}`,
  `src/scanner/platforms.ts`, `normalizeViolations` in `src/scanner/axeRunner.ts`, `src/lib/fingerprint.ts`.
- **IO edges**: `scanner/crawler.ts` (Playwright), `report/pdf.ts` (Playwright), `db/prisma.ts`, `queue/queues.ts`, `worker/*`, `api/*`.
- Domain types live in `src/types.ts` (lowercase enums). Prisma uses UPPERCASE enums; convert via `src/db/mappers.ts`.
- Multi-tenancy: every tenant route resolves `req.client` from `x-api-key` (`src/api/auth.ts`) and **must** scope queries by `clientId` (sites) or `site.clientId` (scans).
- Issue identity across scans = `fingerprint` = sha1(ruleId | normalized URL path | selector). Changing this breaks the history diff, so treat it as a migration.

## Conventions
- TypeScript strict, CommonJS output (`module: NodeNext`, no `"type": "module"`), extensionless relative imports.
- Prisma client and BullMQ queues are **lazy**. Importing modules must not open DB/Redis connections, because tests rely on this.
- Heavy deps (`playwright`, `@axe-core/playwright`) are dynamically imported inside functions.
- New user-facing strings go into **both** `src/report/i18n/en.ts` and `de.ts` (a test enforces key parity).
- Escape all scanned content in HTML via `escapeHtml`.
- Validate request input with zod. `ZodError` maps to 400 in `api/server.ts`.
- Mark unfinished work with `TODO:` comments.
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
docker compose up -d         # postgres + redis
npx prisma migrate dev       # schema changes
npx playwright install chromium
```

## Testing
- Unit tests live in `tests/*.test.ts`. Fixtures are in `tests/fixtures/`.
- Keep tests free of network, browser, and DB. Test the pure core directly and the API via `app.inject` (auth guards only).
