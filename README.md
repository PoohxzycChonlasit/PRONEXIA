# PRONEXIA

**Current checkpoint:** Local MVP for comparing retail promotion scenarios with exact arithmetic. The figures in the examples are simulated. They are not measured retail outcomes or production acceptance evidence.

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
| **Gross Margin** | **35% (7/20)** | **27.78% (5/18)** | **-13/180 pp** |

Even with +20% unit volume, total gross profit drops by **10,000.00 THB (-1/7)**. Target Feasibility shows that at 1,800 THB with 150 units in stock, achieving at least 70,000.00 THB gross profit requires **`[140, 150]` units**.

---

## Product Screenshots

### Decision Studio (`http://127.0.0.1:3000/`)
![PRONEXIA Decision Studio running Target Feasibility](docs/assets/decision-studio-preview.png)

### Design System Preview (`http://127.0.0.1:3000/design-system`)
![PRONEXIA Design System Composed Decision Studio Preview](docs/assets/design-system-preview.png)

---

## Implemented Features & Current Limitations

### Implemented & Verified
- **Financial Analysis (`ANALYSIS`):** Manual and synthetic Fashion & Apparel demo inputs, unknown unit cost support, exact `BigInt` satang arithmetic, exact rational gross margin, and explicit assumptions/limitations.
- **Scenario Comparison (`COMPARISON`):** Baseline vs. editable scenario with direct price or discount-percentage (`DISCOUNT_BPS`) pricing, absolute/relative deltas, and percentage-point margin deltas.
- **Target Feasibility (`FEASIBILITY`):** Optional revenue and signed gross profit targets, stock constraints, and exact integer feasibility intervals (`FINITE`, `UNBOUNDED`, `UNKNOWN`, `EMPTY`, `NOT_EVALUATED`).
- **Same-Origin Gateway & Security:** Loopback-bound NestJS API (`127.0.0.1:3001`) protected by `GatewayGuard` (`Host`, `Origin`, and timing-safe `x-pronexia-internal-secret`) behind a Next.js App Router proxy (`/api/v1/decisions/evaluate`).
- **Design System (`/design-system`):** Interactive Graphite, Citron, Canvas, and Forest component showcase.

### Current Limitations
- **Database Persistence:** `ExperimentRun` is modeled in [apps/backend/prisma/schema.prisma](apps/backend/prisma/schema.prisma), but PostgreSQL migrations, save/history/reuse/delete endpoints, and DB integration tests are **not yet implemented**.
- **Scope:** Single-user local MVP; no POS/ERP integration, no authentication, and no demand forecasting.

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

- **Frontend:** Next.js `16.4.6` (App Router, Turbopack), React `19.3.1`, Tailwind CSS `4.3.5`
- **Backend:** NestJS `11.2.12`, TypeScript `~5.9.3`, Node.js `v24.15.0`
- **Shared Contracts:** Zod `4.6.7` (`@pronexia/contracts`)
- **Database (Schema Ready, Persistence Deferred):** PostgreSQL + Prisma `^7.10.1`
- **Testing & Quality:** Vitest `5.1.2`, ESLint `9.39.5`

```text
apps/
  backend/    # NestJS API, GatewayGuard, deterministic BigInt engine, Prisma schema
  frontend/   # Next.js Decision Studio, same-origin gateway, /design-system showcase
packages/
  contracts/  # Authoritative Zod schemas and TypeScript types (@pronexia/contracts)
docs/         # Canonical project docs (START_HERE, DESIGN, OPERATIONS, DEPENDENCIES)
```

---

## Verified Installation & Launch

```powershell
# 1. Install dependencies from root lockfile
npm install

# 2. Build contracts, backend, and frontend
npm run build:contracts
npm run build:backend
npm run build:frontend

# 3. Configure local environment variables (use a strong random secret)
$env:INTERNAL_API_SECRET="pronexia-local-dev-secret-2026"
$env:BACKEND_HOST="127.0.0.1"
$env:BACKEND_PORT="3001"
$env:BACKEND_URL="http://127.0.0.1:3001"
$env:APP_ORIGIN="http://127.0.0.1:3000"

# 4. Terminal 1 — Start NestJS Backend
node apps/backend/dist/src/main.js

# 5. Terminal 2 — Start Next.js Frontend
node ./node_modules/next/dist/bin/next start apps/frontend --hostname 127.0.0.1 --port 3000
```

### Verification Commands
```powershell
npm run lint
npm run typecheck
npm test
```

---

## Canonical Documentation & License

- [docs/START_HERE.md](docs/START_HERE.md) — Current project state, authority, and next action.
- [docs/DESIGN.md](docs/DESIGN.md) — Approved product, mathematical, API, and UI specifications.
- [docs/OPERATIONS.md](docs/OPERATIONS.md) — Engineering, security, and validation workflow.
- [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md) — Dependency versions, official references, and pinned skills.

**License:** Unspecified (private/local portfolio MVP; no open-source license has been selected).
