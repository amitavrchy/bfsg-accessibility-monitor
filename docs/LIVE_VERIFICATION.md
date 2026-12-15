# Live verification (2026-12-15)

Real end-to-end run on a developer machine: Postgres 16 + Redis 7 via `docker-compose` (host ports
55433 / 56379), API (`tsx src/index.ts`, port 3100) and worker (`tsx src/worker/index.ts`) as separate
processes, one real public German shop, scan executed **through the BullMQ queue**.

## Environment
- Node 22, Playwright Chromium, `prisma migrate deploy` -> "No pending migrations / schema up to date"
  (migration `20261215090829_init`; `prisma migrate diff` migrations vs schema: *no difference*).
- Note: host port 55432 is used by an unrelated project's container, therefore this project uses **55433**.

## Flow executed via the REST API
1. `POST /admin/agencies` (admin key) -> agency "Demo Agentur" with white-label branding (`#7a1f1f`, footer text); API key returned once.
2. `POST /clients` (agency key) -> client (locale `de`) + client API key.
3. `POST /sites` (agency key, `clientId`, `maxPages: 6`) -> `https://www.ankerkraut.de`, default monthly schedule.
4. `POST /sites/:id/scans` -> queued; a second `POST` while active -> **409** (`already queued or running`).
5. Worker crawled, scanned, persisted, wrote reports; `GET /scans/:id` -> `COMPLETED`.

## Result: scan 1 (first scan)
| Item | Value |
|---|---|
| Site | https://www.ankerkraut.de |
| Platform detected | **Shopify** (signals: `x-powered-by` header, `cdn.shopify.com`, `Shopify` global, `_shopify` cookie) |
| Pages scanned | 6 / 6 (0 failed): home, category (`/collections/kochen`), product (`/products/geschenkgutschein`), cart, accessibility statement, imprint. Page limit reached, so privacy/terms/withdrawal were *discovered* but not scanned. |
| Cookie banner | consentmanager - dismissed |
| Add-to-cart | filled via `shopify-ajax-cart-api` -> cart scanned non-empty |
| robots.txt | `/checkout` disallowed -> skipped and reported (respected) |
| Accessibility statement | found and linked (`/pages/barrierefreiheit`); mentions BFSG, contact and market surveillance |
| Legal pages found | Impressum, Datenschutz, AGB, Widerruf |
| Issues | 56 elements / 6 rule types: critical 4, serious 51, moderate 1 (priority high 55, medium 1) |
| Rules | `aria-hidden-focus` 25, `list` 25, `aria-required-parent` 3, `label` 1, `color-contrast` 1, `heading-order` 1 |
| Score | 92/100 (indicative; band later capped to "fair" when a critical issue exists, see score.ts) |

## Result: scan 2 (same site, triggered 2nd, diff + notifications)
- Diff vs. scan 1: **new 0, resolved 0, persisting 56, regressed 0** (fingerprints stable).
- Client was given `notifyEmails` + a webhook (local listener on 127.0.0.1:9911, allowed outside production).
  - Webhook: delivered, `SENT`, headers `x-bfsg-timestamp` and `x-bfsg-signature: sha256=...` present.
  - E-mail: SMTP not configured -> stored as `LOGGED` and written to the log, as designed.

## Reports (scan 1)
`storage/reports/cmxoizjvd0004zloolwo4t68o/cmxoizlw9000bzlooqsd0nx7t/`
`report.de.{html,pdf,json}`, `report.en.{html,pdf,json}` (PDF ~330 KB each, brand footer with page numbers).
Rendered HTML checked visually: agency header colour/name, disclaimer, score, summary, per-rule German fix text and
Shopify hint, statement status, manual checklist and footer.
Downloaded through the API (`GET /scans/:id/report?format=pdf&locale=de`) and the dashboard (`/dashboard/scans/:id/report`).

## Other API checks
- Tenant isolation: another agency's key gets **404** for the scan and the site and an empty `/sites` list; the client key sees its own scan (200).
- `GET /scans/:id/issues?impact=critical&pageSize=2` -> `total 4, totalPages 2` (filters + pagination).
- `GET /sites/:id/statement?locale=de&format=md` -> German accessibility-statement DRAFT (banner "ENTWURF ...").
- `/docs` (Swagger UI) 200, `/docs/json` lists the paths; dashboard login (cookie) -> overview of clients/sites, report download 200 `application/pdf`.

## Local CLI
- `npm run scan:local -- https://www.ankerkraut.de shopify --pdf --max-pages=4`
  -> `Platform: shopify · pages: 4 · issues: 56`, reports in `storage/reports/local/www.ankerkraut.de-1797328699933/` (de + en, JSON/HTML/PDF).
- `npm run statement:local -- <report.de.json>` -> `storage/statements/statement.{de,en}.{html,md}` (drafts).

## Shutdown
Worker received SIGTERM -> logged "worker shutting down", exited cleanly; API stopped; webhook listener stopped; `docker-compose stop`.

## Not verified live
- Per-site cron firing on its real date (cron validation + scheduler registration are covered by tests / startup sync; a tick was not awaited).
- Real SMTP delivery (no SMTP server configured), Shopware / WooCommerce live shops, the Docker images (`docker build` not run), retries after a worker crash, 3rd-scan regression detection against a real shop (covered by unit tests).
- The checkout page was skipped by robots.txt on this shop, so checkout was not scanned.
