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

## 10. Readiness acceptance (current local evidence)

### Delivery result — 2026-11-30

**Technical status: PASS for local P0 readiness. Owner acceptance: PENDING.** The owner explicitly confirmed OpenBot work and continuations were closed, transferred exclusive implementation/Git ownership to Codex, and continued the operation-specific grant. Writer safety was checked once after that confirmation. No new branch, worktree, dependency, service, hosted workflow, or infrastructure was created. No push, PR, main merge, deployment, destructive database operation, or benchmark repetition occurred.

The approved roadmap was recovered from the Goal and Campaign documents in Downloads and reconstructed only because its standalone repository copy was unavailable. Its P01–P08 order and the original M01–M16 and G01–G10 acceptance wording are in [PRONEXIA_DELIVERY_ROADMAP](PRONEXIA_DELIVERY_ROADMAP.md). That file is the acceptance index for this delivery.

### Candidate and custody

| Item | Verified identity or disposition |
|---|---|
| Canonical checkout | `F:/Projects/PRONEXIA`, branch `dev`, final product commit `6566610d180899bee5157911385e6eabe3077046` |
| Reviewed R01 candidate | `F:/Projects/PRONEXIA-integration-r01`, branch `task/p0-integration-r01`, commit `adb13dd64326f5b3f52b104d5c98d3ddf1837526`, tree `d0e3cb64b33c0c9c9cd9645322135366159d7668` |
| Integrated source comparison | At product integration commit `6566610`, candidate-to-dev contained only the reconstructed roadmap; application source matched the independently reviewed candidate. The later docs-only checkpoint adds the current START_HERE and OPERATIONS evidence record. Dev also contains the preserved owner formatting commit. |
| Main refs | `main` and `origin/main` remain at `ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588` |
| Owner controller | Original bytes preserved in `.local/PRONEXIA-P0-DELIVERY-TAKEOVER-001-controller-owner.ts.backup`; SHA256 `723CBD3A1C508BA5D69A989CE6C3687AD42470047DFA447F0119A97637B9F1CB`. Integration uses the reviewed controller with the owner's formatting preserved. |
| Owner planning PDF | `docs/PRONEXIA_Product_Planning_Paper.pdf` stayed untracked and byte-identical; SHA256 `952B9357DA789CD239688A173FA4FBB1FC0F014F10E17045B3CE034E0A30D295` |
| Local generated output | `apps/backend/generated/` stayed untracked and was excluded from staging. No unrelated files were staged. |

The conflict during local `dev` integration was confined to the controller. Its owner version was first backed up and verified by hash; the conflict was resolved to the independently reviewed R01 implementation while preserving the owner formatting. The integrated source identity was then verified against R01. No remote refs were changed.

### Original mission and gate verdicts

| Acceptance | Verdict | Evidence summary |
|---|---|---|
| M01 | PASS | Owner-confirmed exclusive transfer, one writer-safety check, canonical/R01 identities, owner-file hashes, excluded generated output, and unchanged main refs recorded above. |
| M02–M03 | PASS | Independent exact arithmetic and shared contract regressions pass. Gross-margin delta is exactly `−65/9` percentage points for `7/20 → 5/18`; solver fixtures include `[140,150]` at price 1800 and `[117,150]` at price 1900. No frontend re-conversion of percentage points. |
| M04 | PASS | Regression coverage exercises stale responses and edits/mode transitions; obsolete results cannot be displayed or saved. |
| M05 | PASS | PostgreSQL 18.4 on `127.0.0.1:55432` verified with isolated `pronexia_dev`/`pronexia_test` databases, separate app/migrator roles, least-privilege grants, migration history, and expected constraints. Both reviewed migrations were applied to dev after preflight; the test database was separately migrated and used for synthetic verification. No dev business record was created. |
| M06–M07 | PASS | Real PostgreSQL save, same-intent retry/replay, concurrency/conflict, history/detail, pagination, deletion and restart checks passed with synthetic test records. Retry after permanent deletion can recreate a current-model report; this limitation is disclosed and tested. |
| M08 | PASS | Loopback-only services, same-origin gateway and server-only credential boundary passed positive and negative validation tests. Dev/test cross-connect checks failed as intended; secret and business payloads were not logged. |
| M09–M10 | PASS | Thai-primary Graphite/Citron shell; manual/synthetic demo, analysis, comparison, feasibility, explanations and provenance were exercised through the real API. Zero, missing, invalid, infeasible and unknown cases retain distinct meanings. |
| M11 | PASS | Real browser/PostgreSQL journey covered uncertain response and same-intent retry, process restart, stored history/detail, reuse as a fresh draft, explicit reevaluation, Escape-cancelled and confirmed deletion, and targeted cleanup. |
| M12 | PASS with stated limits | Browser checks covered 320, 390, 768, 1024, 1440 and 1920 px, keyboard focus/navigation, labels, status/error recovery and contrast. Measured text contrast: revenue 6.70:1, gross profit 7.13:1, margin 17.13:1; input boundary 3.85:1. The reviewed screenshot is `test-results/pronexia-takeover-canonical-34496.png`. It is a full-page capture with the sticky header appearing at a scroll seam; source confirms an in-flow sticky header, and no UI change was warranted. Screen-reader certification was not performed. |
| M13 | PASS | Canonical `npm run verify` exited 0 on the integrated source. The independent Sol advisor returned PASS after reviewing the corrected candidate source and evidence; source identity was reconciled through integration. No hosted GitHub workflow or `dev` branch protection check was configured. |
| M14 | PASS | Existing production observation and recovery checks were reused; no benchmark was repeated. One representative run: backend/frontend startup 2,138/1,388 ms; restart 2,147/1,392 ms; browser calculate/save/history 436/158/327 ms; process CPU 1.3125/1.5 s; working set 170,414,080/182,358,016 bytes. These are observations, not an SLA or performance claim. Canonical post-integration launch also succeeded (2,603/1,542 ms startup). |
| M15 | PASS for technical acceptance | Applicable local campaign gates are evidenced below. Owner acceptance and real-user/business-value validation are separate and remain pending/unknown. |
| M16 | PASS | Canonical app launch and reproduction steps, candidate identities, limitations, and evidence are recorded here and in START_HERE/README. Final docs-only checkpoint is recorded in Git. |

| Mandatory gate | Verdict | Evidence |
|---|---|---|
| G01 Preservation and authority | PASS | Confirmed transfer, owner file hashes, excluded local artifacts, clean explicit-path staging, unchanged main refs, no remote changes. |
| G02 F01/F03/F04/F06 | PASS | Real manual/demo, analysis, scenario comparison, input context and provenance. |
| G03 F05/F07 | PASS | Signed/exact feasibility bounds, unknown/empty/infeasible semantics, ratios, explanations and units. |
| G04 Current-result safety | PASS | Out-of-order, edit, mode/demo transition and pending-save regressions. |
| G05 F08 real persistence | PASS | Isolated PostgreSQL recomputation, immutable versioned save, retry/concurrency/conflict and process restart. |
| G06 F08 retrieval/reuse/delete | PASS | Bounded history, original detail, reuse without auto-save, cancel unchanged and confirmed synthetic deletion. |
| G07 Local security and data isolation | PASS | Loopback binding, gateway boundary, payload validation, safe errors, role and database isolation. |
| G08 Approved usable UX | PASS with stated limits | Thai-primary working P0 navigation and real responsive/keyboard/focus/contrast/status checks; screen-reader certification remains unperformed. |
| G09 Mandatory engineering verification | PASS | Local lint/typecheck/unit/oracle/contracts/build/DB/security/browser and independent review gates passed. No hosted CI gate was configured for this local-only operation. |
| G10 Reproducible delivery | PASS | Pinned root lockfile, successful canonical production build/launch, observed recovery/resource behavior and updated canonical docs. |

### Verification commands and observed results

| Command / observation | Result |
|---|---|
| `npm run verify` (canonical root, after integration) | Exit 0. Lint and typecheck passed; 54 unit tests passed with 12 DB-only cases intentionally skipped in that stage; 17 gateway/display checks passed; production build passed; integration suite 56 passed including real PostgreSQL cases; 6 database-free browser E2E and 2 real-DB E2E passed. Suite counts overlap; they are not summed. |
| `npm run build` | Exit 0; contract build, Prisma generation, backend build and frontend production build passed. |
| Existing isolated PostgreSQL integration and Reports browser suites | Passed against `pronexia_test`; verified database target could not connect to `pronexia_dev`. Synthetic records were removed and targeted cleanup was verified. |
| Canonical production launcher + loopback Chrome probe | Passed from `dev`. Health endpoint reported database available; Thai analysis rendered revenue 200,000 THB and gross profit 70,000 THB. No external origin was contacted. Both app processes were stopped and the local ports released. |
| Responsive/browser observations | 320/390/768/1024/1440/1920 px; keyboard and Reports confirmation workflows passed. Full-page screenshot reviewed with the sticky-header capture caveat above. |
| Non-fatal output | Next emitted its pages-directory advisory and Playwright emitted a `NO_COLOR` warning. Neither caused a failed check. |

The canonical production launch used the existing `.env` and the provisioned local database. Do not commit that configuration. Reports require the database; deterministic evaluation still works without it. Exact dependencies remain pinned; this mission did not upgrade them. The runtime font fallback observed on this machine is Leelawadee UI/Tahoma. The exact legacy DS02 acceptance wording AC10–AC16 was not recovered; this is recorded as a historical evidence limitation, not represented as a completed owner visual review.

Skills applied: `engineering:documentation`, `engineering:code-review`, `diagnosing-bugs`, `tdd`, `codebase-design`, `frontend-design`, `vercel-react-best-practices`, and `prisma-cli` (resolved Prisma 7.10.1). Native bounded Luna execution covered financial/contracts and delivery preflight; the configured read-only Sol advisor independently reviewed the corrected candidate and returned PASS. Workers completed and released. No configuration was changed or AI modernization restarted.

### Earlier status retained as history

The foundation and pre-takeover candidate notes above are historical snapshots, not current status. Their statements that application delivery was unauthorized/incomplete, the old candidate could not be integrated, or calculator preservation remained a delivery gate are superseded by the later owner-confirmed takeover scope, verified candidate, current acceptance matrix, and local integration. This delivery does not claim owner acceptance, real-user value, public release readiness, or screen-reader certification. The project remains local-only and unlicensed for public distribution.
