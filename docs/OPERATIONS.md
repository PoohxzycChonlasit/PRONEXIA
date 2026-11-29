# PRONEXIA — Engineering & Operations

Working design baseline 1.1 | Starter delivery revision 0.1.0 | 2026-11-28 | D009 V0.2 + D010 approved with conditions

Read [the current project state](START_HERE.md) and relevant [design requirements](DESIGN.md) first. This document defines an engineering workflow, not an independent grant; follow the latest owner mission for scope. Product delivery is not an owner tutorial sequence. The 2026-11-28 foundation publication grant covered existing AI documentation, the explicit AI-foundation allowlist, one initial commit on `main`, and push to the verified empty owner-specified remote. Application changes, dependency installation, database operations and deployment were outside that grant.

## 1. Repository and toolchain

Use the canonical project checkout, npm workspaces and one root lockfile; do not add Nx/Turborepo without a demonstrated need. Resolve the actual workspace root before acting; do not publish machine-specific paths. Initialize Git only when explicitly authorized, never inside a nested project folder. Target structure, create only as required:

```text
PRONEXIA/
  apps/frontend/          # Next.js + React + TypeScript
  apps/backend/           # NestJS API, deterministic engine, Prisma
  packages/contracts/     # shared runtime schemas/types, framework-independent
  docs/DESIGN.md
  docs/OPERATIONS.md
  tests/e2e/              # when workflows exist
  .github/workflows/      # staged CI
  package.json
  package-lock.json
  .env.example
  .gitignore
  README.md
  LICENSE                 # only after license approval
```

Frontend imports shared contracts, never backend internals or Prisma. Backend does not import frontend. Keep the financial engine pure and deterministic. For an authorized product dependency selection, verify the latest stable supported versions in official registries, version-matched documentation, support matrices and release notes; check framework/runtime, peer dependency, plugin and adapter compatibility together. Use supported Node LTS, preserve resolver errors, and do not silently downgrade or suppress incompatibilities. Resolve reproducibly in the single root lockfile. The inspected manifest already declares Vitest for tests and Playwright for E2E; use the existing tools instead of adding duplicates. Use Tailwind and small UI primitives as needed. Do not add Redis, Kafka, Kubernetes, monitoring platform, Rust, AI runtime, paid APIs, heavy container tooling or state libraries without evidence. Docker is optional for DB/CI; local PostgreSQL is sufficient. A repository license is not approved by this workflow. Verify software, asset and font rights and CI quotas before any release. Application dependency upgrades remain outside the foundation publication mission.

Organize by feature and responsibility. Keep components and modules cohesive, expose stable imports/exports and explicit contracts at package/API boundaries, and avoid duplicating formulas, schemas, dependencies or configuration. Split when a responsibility or change reason differs; do not split mechanically by line count or component size. Keep source, local configuration, secrets, generated output and temporary artifacts distinct. Check existing ignore rules before generating local data or build output.

The Prisma client generated from `apps/backend/prisma/schema.prisma` is derived output written to `apps/backend/generated/prisma`. Regenerate it from the repository root with `npm run prisma:generate`; the root `npm run build` also invokes this step. Keep the schema and migrations as the source of truth, preserve generated files locally, and exclude generated output from reviewed source staging. For evaluation validation errors, echo a supplied correlation ID only when it validates as a UUID; otherwise generate a server UUID.

Use the provisioned PRONEXIA PostgreSQL listener at `127.0.0.1:55432`. The dev and test databases have separate app and migration roles. Copy `.env.example` to `.env` and set a random server-only `INTERNAL_API_SECRET`. Set `DATABASE_URL` and `MIGRATION_DATABASE_URL` to the verified dev app and migrator URLs when persistence is needed. Set `TEST_DATABASE_URL` and `TEST_MIGRATION_DATABASE_URL` in `.env.test` for isolated verification. Keep both files local. Evaluation can run with database variables empty.

`npm run db:migrate` and `npm run db:migrate:test` verify the live host, port, database, migrator role and privileges before invoking the locked Prisma client. Use the first command for dev and the second for test. After `npm run build`, run `npm run start:backend` and `npm run start:frontend` in separate terminals and open `http://127.0.0.1:3000`. Shut down those two processes from their terminals.

`npm run verify` includes the frontend gateway suite, isolated PostgreSQL integration, browser checks with persistence unavailable, and the database-backed Reports browser suite. The browser runner uses an existing Chrome executable and binds the application to loopback. The PostgreSQL suites refuse to run without an isolated, verified test target.

## 2. Environment inspection and delivery workflow

Workspace review on 2026-11-28 observed Node 24.15.0, npm 11.12.1 and Git 2.55.0. These are local observations, not a claim that each is the latest supported toolchain. Package manifests, shared contracts, engine source/tests and a Prisma schema exist; dependencies are not installed and the root lockfile, product build and test results are absent. Frontend/API workflows, database migrations and persistence, and E2E acceptance remain incomplete. Before publication, this canonical root had no `.git` repository; the specified public GitHub remote was verified empty with default branch `main`. The foundation mission authorizes only the documented AI-foundation files and one initial commit/push; it does not authorize application changes. Database connectivity and isolation remain unverified; no database operation was performed in this mission.

```powershell
Get-Location
node --version
npm.cmd --version
git --version
# Only inside existing intended PRONEXIA folder:
git rev-parse --show-toplevel
# Only if previous command confirms a repository:
git --no-optional-locks status --short --branch
```

Before a separately authorized product task, inspect the canonical checkout, active work, manifests, tools and runtime evidence. Retrieve only relevant design and historical context. Prefer native tools and existing scripts; do not build a custom agent harness, memory store or duplicate status file. Select compatible dependencies from current official documentation, install only what is needed and keep the single root lockfile authoritative. Deliver a thin end-to-end slice, then continue through core behavior, persistence and integrated verification. Record material contract decisions in the existing canonical docs. If database access blocks persistence, continue independent work but do not present mocks as database acceptance. Do not change PowerShell execution policy to run npm.

## 3. Git workflow and authority

Use `main` as the initial branch for the authorized foundation checkpoint. Use one canonical checkout and one Git writer per shared scope; avoid worktrees unless needed and authorized. Inspect status/diff, check exit status and postconditions before dependent actions. Keep read, edit, deletion, test, stage, commit, push, PR, merge and deployment separately scoped. For the initial publication, stage only the verified AI-foundation allowlist; never use `git add -A`. Approval of a plan does not grant permission. Required CI and actual review before merge; never bypass failing checks. Keep secrets, credentials, user data, raw dumps and logs out of Git. Maintain one heavy workload at a time and do not disrupt active work.

## 4. Environments, security and reproducibility

Development, disposable tests and local release must use separate data. Candidate loopback ports are frontend 3000, backend 3001 and PostgreSQL 5432; the existing PostgreSQL service is not yet verified as isolated or accessible to the application. Use distinct dev/test databases and least-privilege roles. Verify the target connection (without printing credentials) before migrations; never reset existing user data. Keep credentials server-only, validate configuration, bind application services to loopback and implement the fixed same-origin gateway with the endpoints. Verify security before important business data. No public exposure or automatic deployment.

## 5. Testing and CI gates

Risk-first tests: exact financial arithmetic, signed division/rounding, comparison and feasibility inequalities; missing/zero/negative cases; unsafe integer serialization; schema variants; stale/out-of-order responses; atomic persistence, replay and conflict; historical versions; data recovery; local read/write protection; accessible workflows. Reference cases in [DESIGN](DESIGN.md). Unit/property tests prove code behavior, not real demand. Coverage helps find gaps; do not set arbitrary success percentages. Use real PostgreSQL for integration when available; mock passes do not prove DB behavior. Use deterministic fixtures and protect test data. The inspected root manifest currently declares `npm run dev:backend`, `npm run dev:frontend`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run test:e2e`, and `npm run verify`; `npm run dev` is not declared. Recheck scripts after manifest changes. None of these product checks ran in the foundation publication mission.

| Milestone | Mandatory checks when implemented |
|---|---|
| M001 | lockfile install, lint, typecheck, build, minimal smoke |
| M002 | financial reference/unit + API contract tests |
| M003 | component accessibility and density review |
| M004–M005 | comparison, feasibility, state regressions |
| M006 | actual PostgreSQL migration, integration, concurrency, recovery safety |
| M007 | E2E full history/report/reuse/delete |
| M008 | security, restore, performance, accessibility, release verification |

Keep checks as features grow; CI via GitHub Actions, npm ci, least-privilege token, full commit SHA pins for actions, no customer secrets or elevated untrusted PR jobs. Verify plan limits/protection when repo exists. Do not create empty CI gates or skip existing mandatory checks to pass. Record actual command/exit code/test counts and limitations.

### Evidence retention (V1.1)

For each material check, retain the actual test source, fixtures and random seed if applicable, independent reference/oracle, command and exit status, tool/runtime versions, commit or exact source identity, workload/sample counts, failures, limitations and evidence location. Prefer existing tests and native CI artifacts; keep customer data/secrets out of logs, Git and uploaded artifacts. Historical reported counts are not reproducible evidence without their original source/logs; preserve them as REPORTED and add new independently reproducible tests only at the relevant slice. Do not fabricate old logs. Retain negative results and identify superseded evidence. No new evidence infrastructure needed.

| Milestone gate | P0 traceability (DESIGN.md section 1) |
|---|---|
| M002 | F01, F03, F07: manual/demo, exact financial result, explanation |
| M003 | F01/F03/F07 supporting UI, semantic tokens and accessibility; no new P0 feature |
| M004 | F04, F06, F07: pricing intent, deltas and stale-state behavior |
| M005 | F05, F07: independent solver oracle, bounds, limitations |
| M006 | F08: JSON object invariant, version validation, save/retry/concurrency and recovery policy |
| M007 | F08, F07: report/reuse/delete; delayed-retry residual limitation and E2E |
| M008–M010 | all P0: integrated checks, real-use evidence and authorized delivery |

Before M006/M007, explicitly test delayed retry after permanent deletion and disclose potential recreation; no guarantee beyond row lifetime. Validate both JSONB objects on read/write and review proposed SQL checks; do not run migrations under documentation authorization. Independent review when risk warrants, no artificial process overhead.

## 6. Performance and resource protocol (hypotheses, not measured)

Benchmark production build on measured reference machine. Record OS, CPU/RAM, Node/app versions, build mode, dataset, background load, warm-up, sample count, error rate. Start 3 independent runs: engine 10,000 operations, API 100 sequential evaluates per run, save concurrency 10 same intents, history 1,000 synthetic rows, browser workflows, 30-minute repeated session; measure cold startup separately. p50/p95 per run and variability, extend samples only if needed (100 requests sparse tail); record errors rather than excluding silently. End-to-end = click to rendered correct result; engine/API/DB measured separately. Initial p95 hypotheses: engine ≤5 ms; evaluate API ≤100 ms; evaluate-to-result ≤300 ms; save ≤500 ms; history ≤300 ms. Not release gates until measured and justified. Record JS bundle, request count, CPU time, private memory/RSS, storage. Do not sum shared RSS as physical RAM or double count engine in backend. Profile before optimizing, no dedicated GPU compute required by design. Baseline first, fix actual bottleneck, compare matched workload, stop when adequate. No actual benchmark yet.

## 7. Data operations and recovery

Development migration only dev DB; test on isolated data; review SQL/impact before release migration. Runtime role not schema admin. No destructive reset on user database. Failed migration stop and inspect state, no blind retry. Use native pg_dump/pg_restore, protected backups before risky change, restore into separate DB, compare IDs, full snapshots, versions and counts, open reports via application. Important business data only after verified restore/security. Backup cadence and retention, permissions, recovery point/time objectives and deletion implications still require decision before real important data. Deleted main rows may remain in backup. No custom backup engine. Structured logs: timestamp, request ID, route/method, status/error code, latency, model version if relevant; not request body, product values, DB URL or secrets. Bound file logs and retention if used. Health endpoint distinguishes backend/database. No monitoring stack without evidence.

## 8. Implementation milestones (delivery traceability, not serial approval gates)

Delivery order: foundation → working financial/decision engine and API with basic UI → persistence/history/reuse/delete → integrated verification → local delivery. Custom design system remains deferred; basic accessibility and usability apply throughout. Milestone identifiers below are traceability labels, not serial approvals. Keep P0 scope and do not claim business validity without user evidence.

| Milestone | Deliverable / acceptance |
|---|---|
| M001 Project Foundation | owner can run minimal frontend/backend, reproducible clean install, build/checks; recover canonical baseline and tool state first |
| M002 Financial Analysis Slice | actual form → API → pure engine → exact result, synthetic reference cases correct; early feedback |
| M003 Design System Foundation | real components/tokens, fix D005 density and typography, owner reviews actual appearance; no full UI library prerequisite |
| M004 Scenario Comparison | frozen baseline + one scenario, pricing/discount, correct deltas and state; compare with existing user method |
| M005 Feasibility Solver | exact target bounds, unknown/empty semantics, no demand prediction; close solver contract |
| M006 Experiments & Persistence | one table, migration, save/atomicity/retry/history, test DB integration; close snapshot/recovery semantics |
| M007 Reports & Reuse | original report, calculation details, pagination, reuse, confirmed delete; E2E |
| M008 Integrated MVP Readiness | real security, restore, benchmark, accessibility and owner final UI acceptance; no sensitive use before applicable gates |
| M009 Real-use Product Validation | exploratory five-user comparison, interpretation, decision continue/improve/pivot |
| M010 Delivery & Release | installation/release verified, license/distribution scope approved; distinguish portfolio from validated business product |

Early discovery can inform later changes but does not block this portfolio-first build. If no target users are available, business validity remains unknown. No D011. Final UI polish is not a blocker to the functional core; usable responsive UI is required for local product delivery. See DESIGN.md for C01–C07 closure points.

## 9. Cost, delivery and knowledge

Target additional paid software/services THB 0, not total cost. Hardware/time/electricity/internet/opportunity cost excluded. Check CI and service quotas, licenses, no paid services without approval. No cloud/domain/paid data required for local MVP. Local prototype → local MVP → controlled pilot → optional public synthetic demo → production only if justified and separately authorized. GitHub Pages is not a full-stack runtime host. Do not promise commercial readiness. Before release prove clean install, critical workflows, recovery, security, documentation and relevant user evidence. The public repository authorization is limited to this AI-foundation allowlist; it does not authorize publishing application files, licensing the application, deployment or product release.

Use [README](../README.md) for product scope and published setup, [DESIGN](DESIGN.md) for approved requirements, [OPERATIONS](OPERATIONS.md) for engineering workflow, and [START_HERE](START_HERE.md) for state and AI context recovery. OpenAPI and tests are implementation artifacts when created. Update existing sources rather than adding competing reports. A planning PDF, if supplied, is a dated derivative. Keep negative findings and unresolved issues. For each accepted step record evidence, current status, next goal and scope; do not conflate implemented/tested/reviewed/committed/pushed/merged/product accepted. No extra status dashboard or governance infrastructure is needed.

## Integration candidate verification — 2026-11-29

In isolated branch `task/p0-integration-r01`, the combined Core/Web candidate passed root lint (exit 0; existing Next pages-directory advisory), root typecheck (exit 0), the guarded PostgreSQL integration runner (6 files / 43 tests passed), frontend gateway suite (2 files / 14 tests passed), and Playwright lifecycle suite (4 tests passed). Browser cases use the current Thai controls, exercise stale-success/error invalidation, real backend analysis and feasibility, and assert the `7/20 → 5/18` comparison displays `-65/9 pp`. The test-only migration preflight was verified in this candidate; no dev database was written.

The default Next/Turbopack production build cannot resolve `next/package.json` through the temporary no-install junction farm. Root `build:frontend` therefore invokes Next's supported `--webpack` mode; full root `npm run build` passed, including contract build, Prisma generation, backend build, frontend TypeScript and production routes. This is an integration-worktree build-path adjustment, not a dependency change. The E2E runner uses the existing ignored canonical `.env` for its internal secret when the integration worktree has no `.env`; it clears all DB URLs before launching services.

These results apply to the exact unstaged integration candidate only. The canonical checkout's calculator folders were found absent despite earlier preservation fingerprints; this remains unresolved. Do not merge to `dev` until that discrepancy and the applicable campaign gates and explicit handoff are clear. Product acceptance remains unestablished.

R06 extended browser verification on this same candidate. The database-free Playwright run passed 5/5 cases, including evaluation availability and Reports save/history/detail failure handling with retry. The isolated persistence Playwright run passed 1/1 synthetic workflow: uncertain save response followed by same-intent replay, history/detail/reload, reuse as a fresh draft, Escape-cancelled deletion with no DELETE request, keyboard-confirmed deletion, 404 after deletion, and mobile-width overflow check. Both database-backed browser preflight and the integration runner were restricted to `pronexia_test` at `127.0.0.1:55432` as `pronexia_test_app`; it cannot connect to `pronexia_dev`. The browser test removed its synthetic record and the post-run targeted check found no remaining R06 records. These browser results do not replace a separate PostgreSQL process restart test or product acceptance.

## 10. Readiness acceptance (live status)

Pre-publication evidence on 2026-11-28: the canonical local root had no Git repository; the owner-specified public remote was empty and used `main`. The owner authorized the AI-foundation allowlist, one initial commit, and a push. The published files are intended to contain only AI guidance, product requirement references, and pinned upstream skill material; source code, manifests, schemas, tests, environment files, runtime data, and product release artifacts are excluded. The local application scaffold is partial, without installed dependencies or a root lockfile, and has no build/test evidence from this mission. Application implementation and database work require their own current grant. Database connectivity/isolation, product workflows, security, recovery and user value remain unverified.
