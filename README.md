# bfsg-accessibility-monitor

Automated **BFSG / European Accessibility Act (EAA)** compliance checks and monthly monitoring for
**B2C e-commerce shops** (Shopify, Shopware, WooCommerce) in Germany, Austria, and the Netherlands.

The backend crawls the key shop journey (home → category → product → cart → checkout), runs
**axe-core via Playwright**, maps findings to **WCAG 2.1 AA / EN 301 549**, and produces
**JSON, HTML, and PDF reports in German and English**. Monthly re-scans show which issues are
**new** and which are **resolved**.

> Status: **MVP** (v0.3.0). The pipeline has been verified end to end against a real shop (see
> [docs/LIVE_VERIFICATION.md](docs/LIVE_VERIFICATION.md)); remaining gaps are listed in [MVP status](#mvp-status).

---

## Business brief

### Demand
- In Händlerbund's check, only **28 shops (1%)** did *not* violate the BFSG.
- **2026:** market surveillance (MLBF) is actively running controls. Fines go up to **€100,000**.
- **Since Feb 2026**, a Berlin law firm has been sending **Abmahnungen** (cease-and-desist letters) that come with concrete test reports.

### Who is in scope
- **Exempt:** micro enterprises (fewer than 10 staff **and** under €2M turnover) and B2B-only shops.
- **Target:** B2C shops with **10–250 staff** on Shopify, Shopware, or WooCommerce.

### Price benchmarks (one agency's list prices)
| Service | Price |
|---|---|
| Audit | €600–1,200 |
| Shop remediation | from €4,000 |
| Training | from €800 |
| **Cost of one Abmahnung** | **€1,784 + €490 analysis** |

One Abmahnung costs roughly half of a fix sprint, so the fix price is easy to justify.

### Offer
1. **Fixed-price fix sprint per platform**: about **€4,000** (automated audit, manual review, remediation, re-test, report).
2. **Monthly monitoring retainer**: about **€149/month** (automated monthly scan, new/resolved diff, DE/EN PDF report, accessibility-statement support).

### Wedge / differentiation
- **Platform-specific**: crawl paths and fix playbooks for Shopify, Shopware, and WooCommerce, not generic "website" audits.
- **Evidence trail**: dated monthly reports with a diff of new and resolved issues. This documents ongoing effort toward market surveillance and in Abmahnung disputes.
- **German-first reporting**: German report language, EN 301 549 clause references, BFSG terminology.
- **Productized**: fixed price plus subscription instead of hourly agency billing. White-label ready for agency partners.

### Go-to-market
- **Cold email is legally sensitive in Germany** (UWG §7). Use **agency partners / white-label** (Shopify/Shopware/Woo agencies resell the fix sprint and monitoring) and **LinkedIn**.
- A **German-speaking sales partner** is required.

### Revenue scenario
| Item | Calculation | Amount |
|---|---|---|
| Fix sprints | 8 × €4,000 | **€32,000** one-time |
| Retainers | 15 × €149/mo | **€2,235/mo** (€26,820/yr at full run-rate) |
| **Year-1 total (if all retainers ran the full year)** | | **≈ €58,820** |

*The retainer price is the owner's assumption and still needs validation.*

### Risks
- **Legal/sales:** cold outreach limits (UWG), so the business depends on partners and a German-speaking sales partner.
- **Liability:** automated tools find only about 30–50% of WCAG issues. Reports must not promise "compliance". A disclaimer is built in, and a manual audit is part of the fix sprint. No legal advice (RDG).
- **Competition:** overlay vendors, established a11y agencies, and free tools (Lighthouse, WAVE). Differentiate through the platform focus, the fix service, and the evidence trail.
- **Delivery capacity:** fix sprints on custom themes and apps can overrun the fixed price. Scope tightly by platform and template count.
- **Scanning fragility:** bot protection, cookie banners, and checkouts that need a cart can block automated scans.
- **Regulatory interpretation:** how enforcement and the exemptions actually play out is still evolving.

---

## Tech stack
- **Node.js 20+ / TypeScript** (strict, CommonJS)
- **Fastify 5** REST API + OpenAPI docs (`@fastify/swagger`, Swagger UI at `/docs`) + server-rendered dashboard
- **Prisma 6 + PostgreSQL**: multi-tenant model (Agency -> Client -> Site -> Scan)
- **BullMQ 5 + Redis**: queues `scan`, `notify`, `monitor-scheduler` (per-site cron)
- **Playwright + @axe-core/playwright**: crawler and WCAG checks; `page.pdf()` for PDF reports
- **nodemailer** (optional SMTP), signed webhooks (HMAC-SHA256)
- **Vitest**: unit tests (no DB / Redis / browser / network)

## Setup

```bash
cp .env.example .env               # set ADMIN_API_KEY etc.; never commit .env
npm install                        # also runs `prisma generate`
npx playwright install chromium    # real scans + PDF (not needed for build/tests)
docker-compose up -d postgres redis   # Postgres on 127.0.0.1:55433, Redis on 127.0.0.1:56379
npx prisma migrate deploy          # apply committed migrations (`migrate dev` when changing the schema)
```
(`docker compose up -d` works as well if the compose plugin is installed. Host ports are deliberately non-standard.)

## Run

```bash
npm run dev            # API on http://localhost:3100 (tsx watch)
npm run worker         # scan worker + notification worker + per-site schedules
npm run scan:local -- https://shop.example.de [shopify|shopware|woocommerce] [--pdf] [--max-pages=N]   # no DB/Redis
npm run statement:local -- <report.de.json> [inputs.json]   # accessibility statement DRAFT from a JSON report

npm run build && npm start && npm run start:worker            # production (compiled)
npm test && npm run typecheck
```

### Bootstrap a tenant (curl)
```bash
ADMIN=...   # ADMIN_API_KEY
curl -XPOST localhost:3100/admin/agencies -H "x-admin-key: $ADMIN" -H 'content-type: application/json' \
  -d '{"name":"Demo Agentur","slug":"demo","brandName":"Demo Agentur GmbH","primaryColor":"#7a1f1f"}'   # -> agency + API key (shown once)
curl -XPOST localhost:3100/clients -H "x-api-key: $AGENCY_KEY" -H 'content-type: application/json' -d '{"name":"Shop GmbH","slug":"shop-gmbh","locale":"de"}'
curl -XPOST localhost:3100/sites   -H "x-api-key: $AGENCY_KEY" -H 'content-type: application/json' -d '{"clientId":"...","name":"Shop","baseUrl":"https://shop.example.de","maxPages":8}'
curl -XPOST localhost:3100/sites/<id>/scans -H "x-api-key: $AGENCY_KEY"          # 202, queued
curl -o report.pdf "localhost:3100/scans/<id>/report?format=pdf&locale=de" -H "x-api-key: $AGENCY_KEY"
```

### Tenancy and keys
- **Agency** (white-label partner, optional) owns **clients**; a client owns **sites**. A client may also be a direct customer (no agency).
- API keys: `bfsg_...`, 192 bit random, only the **SHA-256 hash** is stored; the plaintext is returned once. Roles: `AGENCY`, `CLIENT`; scopes `FULL` / `READ_ONLY` (read-only keys get 403 on non-GET). `ADMIN_API_KEY` (`x-admin-key`) bootstraps agencies. Keys can be revoked (`DELETE /api-keys/:id`).
- Every query is scoped by the principal (`src/api/scope.ts`); out-of-scope IDs return **404**.

### API overview (full, interactive: `/docs`, JSON: `/docs/json`)
| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness |
| GET/POST | `/admin/agencies`, `/admin/agencies/:id/api-keys` | Admin: agencies + keys |
| GET/PATCH | `/agency` | Own agency, white-label branding, notification settings |
| GET/POST/PATCH | `/clients`, `/clients/:id`; POST `/clients/:id/api-keys` | Clients + keys |
| GET/DELETE | `/api-keys`, `/api-keys/:id` | List / revoke keys |
| GET/POST | `/sites` (filters `clientId`, `active`, `q`) | Sites |
| GET/PATCH/DELETE | `/sites/:id` | Site |
| PUT/DELETE | `/sites/:id/schedule` | Per-site cron + timezone |
| GET/PUT | `/sites/:id/manual-checks` | Manual checklist results |
| GET/POST | `/sites/:id/scans` | History / trigger scan (409 if one is active) |
| GET | `/sites/:id/statement?locale=de&format=html\|md\|json` | Accessibility statement **draft** |
| GET | `/scans`, `/scans/:id`, `/scans/:id/pages` | Scans |
| GET | `/scans/:id/issues?impact=&change=&wcag=&ruleId=&pageType=&page=&pageSize=` | Issues (paginated, filtered) |
| GET | `/scans/:id/report?format=html\|json\|pdf&locale=de\|en` | Report download |
| GET | `/dashboard` | Read-only HTML dashboard (login with an API key) |

## Scanner
Platform detection (Shopify / Shopware 5+6 / WooCommerce, generic fallback) -> discovery of home, category, product, cart, checkout entry, Impressum, Datenschutz, AGB, Widerruf and the Barrierefreiheitserklärung (existence **and** whether it is linked). robots.txt is honoured (incl. Crawl-delay; per site `respectRobots=false` only for site owners who allow it), requests are rate-limited (`SCAN_REQUEST_DELAY_MS`), page limit via `maxPages`/`SCAN_MAX_PAGES`. Cookie banners (Usercentrics, Cookiebot, Borlabs, consentmanager, Complianz, Shopify, ...) are scanned first and then dismissed best-effort; a product is added to the cart (Shopify AJAX API / Woo / Shopware forms) so cart and checkout are non-empty where feasible. Each page runs in its own tab (failures are isolated); there is a per-page and a scan-level timeout.

## Reports, statement, notifications
- Reports (HTML + PDF + JSON, **de and en**): score, severity (BFSG-priority), per-rule findings with WCAG/EN 301 549 refs, German/English fix guidance and platform hints, per-page findings, diff (new / persisting / resolved / regressed), accessibility-statement status, scope notes, **manual checklist**, disclaimer (never claims legal compliance). White-label: agency name, logo URL, primary colour (auto-fallback if contrast < 4.5:1), contact, footer text.
- Statement generator: `GET /sites/:id/statement` or `npm run statement:local`. Always marked **DRAFT**; manual inputs in `Site.statementInput` (organisation, address, contact, features, authority).
- Notifications after each scan (and on final failure): e-mail via SMTP (without `SMTP_HOST` stored as `LOGGED` and logged) and webhook (`x-bfsg-signature: sha256=HMAC(secret, "<timestamp>.<body>")`, `x-bfsg-timestamp`), retries with exponential backoff (`NOTIFY_ATTEMPTS`). Recipients: client + agency settings.
- Scheduling: each site has a `Schedule` (cron + timezone, default `0 3 1 * *` Europe/Berlin). The worker keeps one BullMQ job scheduler per schedule and re-syncs every 5 minutes and on API changes.

## Environment variables
See `.env.example` (all documented). Key ones: `DATABASE_URL`, `REDIS_URL`, `ADMIN_API_KEY`, `PUBLIC_BASE_URL`, `SCAN_MAX_PAGES`, `SCAN_TIMEOUT_MS`, `SCAN_PAGE_TIMEOUT_MS`, `SCAN_REQUEST_DELAY_MS`, `SCAN_RESPECT_ROBOTS`, `SCAN_ATTEMPTS`, `REPORTS_DIR`, `REPORT_PDF`, `BRAND_*`, `MONITOR_CRON`/`MONITOR_TZ` (defaults for new schedules), `SMTP_*`, `WEBHOOK_TIMEOUT_MS`, `NOTIFY_ATTEMPTS`, `SHUTDOWN_GRACE_MS`.

## Docker and deployment
```bash
docker-compose up -d postgres redis          # dev dependencies only
docker-compose --profile app up -d --build   # + api and worker (image from ./Dockerfile, mcr.microsoft.com/playwright base)
```
The `api` container runs `prisma migrate deploy` on start. Reports live in the `reports` volume; **both api and worker must share `REPORTS_DIR`** (TODO: S3-compatible object storage). For production set a long random `ADMIN_API_KEY`, `NODE_ENV=production` (enables the SSRF guard for webhook/site URLs and Secure cookies), real `DATABASE_URL`/`REDIS_URL` (Redis with `maxmemory-policy noeviction`), `PUBLIC_BASE_URL`, SMTP, and put the API behind TLS (reverse proxy). Run one or more worker containers; give workers `shm_size: 1gb`.

## Project structure
```
prisma/schema.prisma + migrations/   Agency, Client, ApiKey, Site, Schedule, Scan, Page, Issue, Report, Notification
src/
  index.ts, api/          Fastify server, auth, scope, routes (tenants, sites, scans, health), OpenAPI
  dashboard/              server-rendered read-only dashboard
  config/                 zod env, .env loader
  db/                     lazy Prisma client + enum mappers
  queue/queues.ts         BullMQ queues (lazy), enqueue with retries/backoff
  worker/                 worker entry (graceful shutdown), scan processor, per-site scheduler
  scanner/                crawler, discovery, platforms, cart, consent, robots, axe runner
  wcag/                   50 A/AA criteria (DE/EN, EN 301 549), severity, remediation + platform hints, manual checks
  diff/diff.ts            new / persisting / resolved / regressed
  report/                 model, HTML, PDF, score, branding, i18n (de, en)
  statement/              Barrierefreiheitserklärung draft generator
  notify/                 e-mail templates, webhook signing, delivery, enqueue
  cli/                    scan.ts, statement.ts
docs/LIVE_VERIFICATION.md Real-shop verification log
```

## MVP status

**Done and verified** (62 unit tests; live run documented in docs/LIVE_VERIFICATION.md)
- Prisma schema + initial migration; hashed API keys, agencies/clients/sites, tenant scoping, read-only keys.
- Platform detection, discovery, add-to-cart, consent dismissal, robots/rate limiting, page limits, scan-level timeout, per-page isolation.
- Complete WCAG 2.1 A/AA catalogue (50) with EN 301 549 mapping, severity, DE/EN remediation, platform hints, manual checklist.
- HTML/PDF/JSON reports de + en with white-label branding, diff with regressions, statement status, statement draft generator.
- Queue retries/backoff, stalled-job handling, graceful shutdown, per-site cron, e-mail (LOGGED without SMTP) + signed webhook notifications.
- REST API with OpenAPI docs, pagination and filters, read-only dashboard, Dockerfile + compose profile.

**Not done / limitations**
- [ ] Real SMTP delivery, Docker image build, Shopware and WooCommerce shops not yet exercised live (Shopify only).
- [ ] Reports are stored on local disk (no object storage); the dashboard is read-only (management via API).
- [ ] No mobile-viewport axe pass; checkout pages are often robots-disallowed or need login/payment data, so deep checkout coverage is limited.
- [ ] Automated checks cover only part of WCAG: the manual audit is not automated; scores are indicative only.
- [ ] No rate limiting / brute-force protection on the API; no user accounts beyond API keys; no billing.
- [ ] Schedule changes by direct DB edits take up to 5 minutes to apply.
