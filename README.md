# bfsg-accessibility-monitor

Automated **BFSG / European Accessibility Act (EAA)** compliance checks and monthly monitoring for
**B2C e-commerce shops** (Shopify, Shopware, WooCommerce) in Germany, Austria, and the Netherlands.

The backend crawls the key shop journey (home → category → product → cart → checkout), runs
**axe-core via Playwright**, maps findings to **WCAG 2.1 AA / EN 301 549**, and produces
**JSON, HTML, and PDF reports in German and English**. Monthly re-scans show which issues are
**new** and which are **resolved**.

> Status: **MVP scaffold** (v0.1.0). The core pipeline is wired up end to end, but many parts are
> still stubs. See [MVP status](#mvp-status).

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
- **Node.js 20+ / TypeScript** (strict)
- **Fastify 5**: REST API
- **Prisma 6 + PostgreSQL**: multi-tenant data model
- **BullMQ 5 + Redis**: scan queue, worker process, monthly scheduler
- **Playwright + @axe-core/playwright**: crawler and WCAG checks
- **Playwright `page.pdf()`**: PDF reports
- **Vitest**: unit tests
- **docker-compose**: Postgres 16 + Redis 7

## Setup

```bash
cp .env.example .env               # adjust values; never commit .env
npm install                        # also runs `prisma generate`
npx playwright install chromium    # needed for real scans + PDF (not needed for build/tests)
docker compose up -d               # Postgres + Redis
npx prisma migrate dev --name init # create DB schema
```

## Run

```bash
npm run dev            # API on http://localhost:3000 (tsx watch)
npm run worker         # scan worker + monthly scheduler
npm run scan:local -- https://shop.example.de shopify --pdf   # one-off scan, no DB/Redis needed

npm run build && npm start && npm run start:worker            # production (compiled)
npm test               # unit tests (no DB, Redis, or browser needed)
npm run typecheck
```

### API overview
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | none | Liveness |
| GET/POST | `/admin/clients` | `x-admin-key` | List/create tenants (returns API key once) |
| GET/POST | `/sites` | `x-api-key` | List/create sites (optionally with monthly schedule) |
| GET | `/sites/:id` | `x-api-key` | Site with recent scans |
| POST | `/sites/:id/scans` | `x-api-key` | Trigger manual scan (queued) |
| GET | `/scans/:id` | `x-api-key` | Scan status + summary (totals, diff) |
| GET | `/scans/:id/issues` | `x-api-key` | Issues incl. NEW/PERSISTING flag |
| GET | `/scans/:id/report?format=html\|json\|pdf&locale=de\|en` | `x-api-key` | Download report |

## Project structure

```
prisma/schema.prisma     Client, Site, Schedule, Scan, Page, Issue, Report
src/
  index.ts               API entrypoint
  api/                   Fastify server, auth (admin key / tenant API key), routes
  config/env.ts          zod-validated env with local defaults
  db/                    Prisma client (lazy) + enum mappers
  queue/queues.ts        BullMQ queues (lazy Redis connection)
  worker/                worker entry, scan processor, monthly scheduler
  scanner/               Playwright crawler, axe runner, platform URL hints/detection
  wcag/                  WCAG 2.1 criteria catalogue (DE/EN, EN 301 549) + axe→WCAG mapping
  diff/diff.ts           new / resolved / persisting issue diff
  report/                report model, JSON/HTML renderer, PDF, i18n (de, en)
  cli/scan.ts            local one-off scan
tests/                   vitest unit tests
storage/                 generated reports (gitignored)
```

## MVP status

**Working**
- Build and unit tests: WCAG mapping, diffing, report rendering and i18n, platform detection, API auth guards.
- Pure pipeline: axe violations → normalized issues → fingerprint → diff → report model → JSON/HTML (DE/EN).
- Prisma schema, REST API routes, BullMQ worker, scan processor, and monthly scheduler (`upsertJobScheduler`).
- Crawler with Shopify, Shopware, and WooCommerce URL hints and link discovery.

**Not yet verified / TODO**
- [ ] Playwright Chromium is **not installed** by the scaffold. Run `npx playwright install chromium` before real scans or PDF output.
- [ ] No DB migration has been created yet (`npx prisma migrate dev --name init`).
- [ ] End-to-end run against real shops, Postgres, and Redis.
- [ ] Add-to-cart flow so cart and checkout are scanned non-empty; cookie-banner handling; mobile viewport pass.
- [ ] Per-site cron (currently one global monthly cron triggers all active schedules).
- [ ] Hashed API keys, partner (agency) accounts, white-label PDF branding.
- [ ] Email digest of new issues; accessibility-statement (Barrierefreiheitserklärung) generator.
- [ ] Manual audit findings in the same WCAG catalogue; complete the catalogue to all 50 A/AA criteria.
- [ ] Object storage for reports; pagination and filters on the issues API; dashboard UI.
