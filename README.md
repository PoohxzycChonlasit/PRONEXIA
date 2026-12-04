# PRONEXIA

**Deterministic Retail Decision Intelligence & Margin Simulation Platform**

PRONEXIA helps retail owners and merchandisers—starting with **Fashion & Apparel Retail** (T-shirts, denim, hoodies, shirts, trousers, and accessories)—evaluate pricing, gross profit, promotion trade-offs, and target feasibility using exact integer arithmetic before committing inventory or running discounts.

> **Important:** PRONEXIA is a deterministic simulation and decision-support tool. It is **not** a POS, ERP, accounting system, or AI demand-forecasting product.

---

## Business Problem & Solution

Retailers frequently run seasonal promotions or markdowns without knowing the exact unit-volume increase required to protect gross profit:

- **Problem:** A 10% price cut on a garment with a 35% gross margin looks small, but it cuts unit gross profit by nearly 29%—meaning you must sell significantly more units just to break even on profit.
- **Solution:** PRONEXIA models exact revenue, COGS, gross profit, exact rational gross margin, scenario deltas, and integer feasibility bounds (`[min, max]` units) in real time, distinguishing **unknown** from **zero**, **invalid** from **unknown**, and **assumed quantity** from **forecasted demand**.

### Fashion Promotion Example (Exact Math)

| Metric | Baseline (Cotton T-Shirt) | Scenario (10% Promo) | Exact Delta |
|---|---:|---:|---:|
| Unit Selling Price | 2,000.00 THB | 1,800.00 THB | -200.00 THB |
| Unit Cost | 1,300.00 THB | 1,300.00 THB | 0.00 THB |
| Assumed Sales Quantity | 100 units | 120 units | +20 units |
| **Revenue** | **200,000.00 THB** | **216,000.00 THB** | **+16,000.00 THB** |
| **COGS** | 130,000.00 THB | 156,000.00 THB | +26,000.00 THB |
| **Gross Profit** | **70,000.00 THB** | **60,000.00 THB** | **-10,000.00 THB (-1/7)** |
| **Gross Margin** | **35% (7/20)** | **27.78% (5/18)** | **-65/9 pp** |

Even with +20% unit volume, total gross profit drops by **10,000.00 THB (-1/7)**. Target Feasibility shows that at 1,800 THB with 150 units in stock, achieving at least 70,000.00 THB gross profit requires **`[140, 150]` units**.

---

## Product Screenshots

### Decision Lab (`http://127.0.0.1:3000/decision-lab`)
![PRONEXIA P0 Decision Lab reference screenshot before Experience V2](docs/assets/decision-studio-preview.png)

The current Experience V2 Home is at `http://127.0.0.1:3000/`; Decision Lab analysis, comparison, and feasibility are at `/decision-lab`. Reports remain at `/reports` and `/reports/[id]`. Current V2 screenshots and local verification evidence are recorded in [Operations](docs/OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30).

### Design System Preview (`http://127.0.0.1:3000/design-system`)
![PRONEXIA Design System Composed Decision Studio Preview](docs/assets/design-system-preview.png)

---

## Implemented Features & Current Limitations

### Local workflows
- **Financial Analysis (`ANALYSIS`):** Manual and synthetic Fashion & Apparel demo inputs, unknown unit cost support, exact `BigInt` satang arithmetic, exact rational gross margin, and explicit assumptions/limitations.
- **Scenario Comparison (`COMPARISON`):** Baseline vs. editable scenario with direct price or discount-percentage (`DISCOUNT_BPS`) pricing, absolute/relative deltas, and percentage-point margin deltas.
- **Target Feasibility (`FEASIBILITY`):** Optional revenue and signed gross profit targets, stock constraints, and exact integer feasibility intervals. The result distinguishes incomplete inputs, infeasible bounds and an omitted target.
- **Inverse Pricing (`INVERSE_PRICING`):** Exact supported and business price intervals for a fixed quantity, unit cost and gross-profit target, with explicit bounds and assumptions. This is conditional arithmetic, not a demand forecast.
- **Same-Origin Gateway & Security:** Loopback-bound NestJS API (`127.0.0.1:3001`) protected by `GatewayGuard` (`Host`, `Origin`, and timing-safe `x-pronexia-internal-secret`) behind a Next.js App Router proxy (`/api/v1/decisions/evaluate`).
- **Design System (`/design-system`):** Interactive Graphite, Citron, Canvas, and Forest component showcase.

### Current Limitations
- **Persistence:** Evaluation works without PostgreSQL. Reports require the isolated database. A delayed retry after a confirmed deletion can recreate a current-model report because idempotency lasts for the lifetime of the stored row.
- **F09 database boundary:** Historical operations records report F09 was later migrated and verified in the isolated local dev and test environments. This is dated evidence, not a current database check; verify the target and migration state before any separately authorized persistence operation.
- **Scope:** Single-user local MVP; no POS/ERP integration, no authentication, and no demand forecasting.

### HTTPS-origin compatibility

The gateways accept an explicit canonical HTTPS `APP_ORIGIN` for a future private reverse-proxy setup; both application services still bind to loopback and the frontend continues to use the fixed loopback backend. A proxy must preserve the configured `Host`; forwarded headers are not used for authorization. This configuration support does not terminate TLS, authenticate users, or authorize public exposure. Hosted access remains blocked until access control, private database isolation, backups, recovery, and deployment rollback are independently approved and verified.

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser (127.0.0.1:3000)"] -->|"Same-origin POST /api/v1/decisions/evaluate"| NextGateway["Next.js App Router Gateway"]
  NextGateway -->|"Zod validation + x-pronexia-internal-secret"| NestAPI["NestJS Backend (127.0.0.1:3001)"]
  NestAPI -->|"GatewayGuard + EvaluateRequestSchema"| Engine["Deterministic BigInt Engine"]
  Engine -->|"Exact satang & rational ratios"| NestAPI
```

---

## Technology Stack & Project Structure

- **Frontend:** Next.js `16.4.6` (App Router, webpack production build), React `19.3.1`, Tailwind CSS `4.3.5`
- **Backend:** NestJS `11.2.12`, TypeScript `~5.9.3`, Node.js `v24.15.0`
- **Shared Contracts:** Zod `4.6.7` (`@pronexia/contracts`)
- **Database:** PostgreSQL and Prisma `7.10.1`
- **Testing & Quality:** Vitest `5.1.2`, ESLint `9.39.5`

```text
apps/
  backend/    # NestJS API, GatewayGuard, deterministic BigInt engine, Prisma schema
  frontend/   # Next.js Home, Decision Lab, Reports and same-origin gateway, /design-system showcase
packages/
  contracts/  # Authoritative Zod schemas and TypeScript types (@pronexia/contracts)
docs/         # Canonical project docs (START_HERE, DESIGN, OPERATIONS, DEPENDENCIES)
```

---

## Local installation and launch

Use Node 24 and the root lockfile. Copy `.env.example` to `.env` and set a random server-only `INTERNAL_API_SECRET`. For Reports, use the provisioned PRONEXIA PostgreSQL listener and the separate app and migrator credentials described in [Engineering operations](docs/OPERATIONS.md).

```powershell
npm ci
npm run db:migrate
npm run build
```

Run the migration only when setting up an authorized, verified dev database. For the existing provisioned local environment, start the backend with `npm run start:backend` and the frontend with `npm run start:frontend` in separate terminals. Open [Home](http://127.0.0.1:3000/), then use [Decision Lab](http://127.0.0.1:3000/decision-lab) for analysis. Stop both processes from their terminals.

To try the synthetic workflow, load the cotton-shirt example. Analysis should report THB 200,000 revenue and THB 70,000 gross profit. Comparison shows a margin change of −65/9 percentage points. Feasibility shows 140–150 units for the default target. Save explicitly, then open Reports and try reusing that snapshot. Reuse requires another evaluation before saving. Use a synthetic report to try canceling and confirming deletion.

Set the isolated test credentials in `.env.test` and run `npm run db:migrate:test` before `npm run verify`. Browser verification uses an existing Chrome installation.

For an F09 walkthrough, use only the verified `pronexia_test` target. The earlier statement that F09 was not installed in `pronexia_dev` is historical and was superseded by the later migration record; current database state has not been checked in this slice. Use the built production app and confirm loopback ports 3000 and 3001 are free. The backend command below calls the existing `verifyIsolatedTestTarget` guard in the same process before assigning the database URL or importing the application; it refuses a missing or unexpected test target, a role that can connect to dev, or mismatched privileges. It performs no migration. Keep `APP_ORIGIN` and `INTERNAL_API_SECRET` consistent with `.env` for both processes and do not supply conflicting shell overrides.

```powershell
# Terminal 1 — verify the live test target before connecting the application.
node --env-file-if-exists=.env --env-file-if-exists=.env.test --input-type=module -e "const url=process.env.TEST_DATABASE_URL; if(!url) throw Error('TEST_DATABASE_URL is required'); const {verifyIsolatedTestTarget}=await import('./apps/backend/dist/src/database/test-database-guard.js'); await verifyIsolatedTestTarget(url,'pronexia_test_app'); process.env.DATABASE_URL=url; process.env.MIGRATION_DATABASE_URL=''; process.env.TEST_DATABASE_URL=''; process.env.TEST_MIGRATION_DATABASE_URL=''; await import('./apps/backend/dist/src/main.js')"

# Terminal 2 — frontend uses the normal same-origin gateway settings only.
npm run start:frontend
```

Open `http://127.0.0.1:3000/decision-lab`. Stop each process with `Ctrl+C` in its own terminal. Backend health is `http://127.0.0.1:3001/api/v1/health`. Do not run `npm run db:migrate` for this walkthrough.

---

## Canonical Documentation & License

- [docs/START_HERE.md](docs/START_HERE.md) — Current project state, authority, and next action.
- [docs/DESIGN.md](docs/DESIGN.md) — Approved product, mathematical, API, and UI specifications.
- [docs/OPERATIONS.md](docs/OPERATIONS.md) — Engineering, security, and validation workflow.
- [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md) — Dependency versions, official references, and pinned skills.

**Repository and license:** This is a publicly hosted development repository for a local, single-user product candidate. No project license has been selected. Public visibility does not select an open-source license; see [GitHub's licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository). This checkpoint is not a production release or product acceptance.
