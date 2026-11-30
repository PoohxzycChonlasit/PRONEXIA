# PRONEXIA — Engineering & Operations

Working design baseline 1.1 | Starter delivery revision 0.1.0 | 2026-11-28 | D009 V0.2 + D010 approved with conditions

Read [the current project state](START_HERE.md) and relevant [design requirements](DESIGN.md) first. This document defines an engineering workflow, not an independent grant; follow the latest owner mission for scope. Product delivery is not an owner tutorial sequence. The 2026-11-28 foundation publication grant covered existing AI documentation, the explicit AI-foundation allowlist, one initial commit on `main`, and push to the verified empty owner-specified remote. Application changes, dependency installation, database operations and deployment were outside that grant. The later PRONEXIA-VERIFIED-CHECKPOINT-001 mission explicitly authorizes the reviewed development history and verified candidate files to be published to public `origin/dev`. It does not authorize `main` changes, product acceptance, production release or deployment, and it does not select a project license.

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

Target additional paid software/services THB 0, not total cost. Hardware/time/electricity/internet/opportunity cost excluded. Check CI and service quotas, licenses, no paid services without approval. No cloud/domain/paid data required for local MVP. Local prototype → local MVP → controlled pilot → optional public synthetic demo → production only if justified and separately authorized. GitHub Pages is not a full-stack runtime host. Do not promise commercial readiness. Before release prove clean install, critical workflows, recovery, security, documentation and relevant user evidence. The initial foundation grant covered only its stated allowlist. The later owner checkpoint grant separately authorizes a development branch checkpoint; it does not license the application or authorize deployment or product release.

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
| Canonical checkout | Branch `dev`, final P0 product commit `6566610d180899bee5157911385e6eabe3077046` |
| Reviewed R01 candidate | Existing integration candidate, branch `task/p0-integration-r01`, commit `adb13dd64326f5b3f52b104d5c98d3ddf1837526`, tree `d0e3cb64b33c0c9c9cd9645322135366159d7668` |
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

## 11. Experience V2 V02–V07 local candidate — 2026-11-30

**Disposition at V2 handoff: ready for owner walkthrough; owner acceptance remains pending.** The owner selected Direction B — Analytical Terminal — approved Home at `/`, Decision Lab at `/decision-lab`, retained the Reports routes, and authorized Fashion & Apparel synthetic examples. V02–V07 implementation was frontend-only. The gate table below records the evidence and policy position at that V2 review, before PRONEXIA-REPORT-INTEGRITY-001. Current save-policy and report-integrity dispositions are recorded in §12. Product acceptance, production release and deployment remain separate.

### Candidate identity and preserved work

| Item | Verified identity or disposition |
|---|---|
| Canonical checkout | Branch `dev`, tested HEAD `25051d993a600c08e97a514c3c8592d05b459933` |
| Candidate fingerprint | `87226a7ac89047b2d1fedcd5aaceb9eae1332cf712c0c3f8740e9ccf7e7e7cd2` — SHA-256 of UTF-8 lines `<repo-relative path> <lowercase file SHA-256>`, ordered with PowerShell `Sort-Object`, joined by LF with no terminal LF. It covers 17 frontend source/test files and 3 E2E specs (20 total). Sol independently reproduced it in the final bounded review. This fingerprint plus HEAD identifies the locally verified V2 candidate. |
| V2 source/test files | `apps/frontend/src/app/decision-lab/page.tsx`, `apps/frontend/src/app/globals.css`, `apps/frontend/src/app/layout.tsx`, `apps/frontend/src/app/page.tsx`, frontend `ComparisonPanel`, `DecisionStudio`, `FeasibilityPanel`, `ReportDetail`, `ReportSaveControl`, `ReportsWorkspace`, `WorkspaceShell`, design-system `primitives` and `DesignSystemShowcase`, and `tests/e2e/evaluation-lifecycle.spec.ts`, `reports-persistence.spec.ts`, `reports-unavailable.spec.ts`. |
| Canonical Markdown | V01 changes in `AGENTS.md`, `docs/DEPENDENCIES.md`, `docs/DESIGN.md`, `docs/START_HERE.md` were preserved; V2 evidence updates are in `README.md`, `docs/DESIGN.md`, `docs/START_HERE.md` and this section. No files were staged. |
| Existing untracked owner/local files | `apps/backend/generated/` and `docs/PRONEXIA_Product_Planning_Paper.pdf` were preserved; neither was staged or modified by V2. |
| Protected boundaries | No V2 diff in backend, engine, contracts, Prisma schema/migrations, package manifests, lockfile, verification scripts, `.env` or `.env.test`. Existing owner/business rows in `pronexia_dev` were not read or modified. |

### Product and acceptance evidence

| Capability / gate | Current verdict | Evidence and limit |
|---|---|---|
| F01 manual and synthetic demo | PASS | Live Home and Decision Lab are Thai-primary. Synthetic Home clearly labels the apparel case; manual/demo entry and explicit provenance remain. |
| F03 financial analysis | PASS | Canonical loopback UI returned revenue `200,000.00 THB`, COGS `130,000.00 THB`, gross profit `70,000.00 THB`, gross margin `35% (7/20)`, stock remaining `50`. |
| F04/F06 what-if and scenario comparison | PASS | Live result returned revenue `200,000 → 216,000`, COGS `130,000 → 156,000`, gross profit `70,000 → 60,000`, margins `7/20 → 5/18`, delta `−65/9 pp`, and stock remaining `50 → 30`. The UI states these quantities are assumptions, not forecasts. |
| F05 target feasibility | PASS | Results: `[140,150]` at price 1800/stock 150; `[117,150]` at price 1900/stock 150; at price 1800/stock 100, infeasible with maximum gross profit 50,000 THB and 20,000 THB shortfall. The current canonical browser also verified the price-1900/stock-100 case: maximum 60,000 THB and 10,000 THB shortfall. Editing stock invalidated the displayed result and disabled save until recalculation. |
| F07 explainability | PASS | Exact result values, units, ratio explanations, data provenance, limitations and assumption-vs-forecast wording are visible; chart has a text equivalent. |
| F08 save/history/detail/reuse/delete | PASS for isolated test-DB technical lifecycle | The V2 `npm run verify` included the PostgreSQL and Reports E2E gates. Browser evidence covered synthetic save/history/detail/reuse; E2E covered idempotent save/retry, history/detail/reuse, cancelled deletion and confirmed deletion. Reuse creates a new draft requiring recalculation. One synthetic test record, title `Synthetic V2 acceptance feasibility 2026-11-30`, remained in `pronexia_test`; it was not deleted manually because permanent deletion required fresh action-time confirmation. No dev record was created or read. The two normative save-policy questions were unresolved at V2 review; §12 records their later resolution and remaining historical retry limitation. |
| VX01 direction | PASS | Owner selected Direction B; live Home, Decision Lab and Reports use the Graphite/Citron visual system. This does not equal visual owner acceptance. |
| VX02 Home/navigation | PASS | Production routes `/`, `/decision-lab`, `/reports` returned HTTP 200; E2E covers Home widths, keyboard-scrollable proof, Decision Lab navigation, reuse route and no page-width overflow. |
| VX03 P0 functionality / VX04 exact math | PASS | Live arithmetic above; prior P0 engine/oracle gates remain recorded in §10. Exact ratios and feasibility bounds agree with the independent Sol calculation. |
| VX05 chart/table/state consistency | PASS for reviewed scope | Live Home and result tables use the same returned case values; image summary has a text alternative. Mobile comparison uses a named keyboard-scrollable horizontal region, with arrow-scroll assertion. Representative zero/unknown/loss/partial/infeasible/unbounded states are covered by focused contracts/E2E, but exhaustive rendered edge-state coverage was not established. |
| VX06 current-result/save lifecycle | PASS technical; BLOCKED normative at V2 review | At V2 review, stale invalidation, save eligibility, frozen-intent retry, persistence and deletion tests passed, while both normative save-policy choices remained open. PRONEXIA-REPORT-INTEGRITY-001 later resolved the submitted-result equality and pending-save lock policies; see §12. |
| VX07 Reports persistence | PASS in isolated test DB | PostgreSQL integration and Reports browser suite passed; history/detail/reuse/cancelled deletion/confirmed deletion and snapshot integrity are asserted. The isolated test DB is distinct from dev; dev role cannot connect to `pronexia_test`, test role cannot connect to `pronexia_dev`. |
| VX08 Thai/responsive/accessibility | PASS with limits | Rendered screenshots cover 320, 390, 768, 1024, 1440 and 1920 px; keyboard focus/scroll, reduced motion, contrast and long exact-value wrapping are checked. No screen-reader or accessibility certification is claimed. |
| VX09 performance | UNKNOWN; not blocking local walkthrough | One local test-DB observation recorded backend/frontend start at 1,601/940 ms, Home DOMContentLoaded 48 ms, analysis action-to-result 266 ms and Reports list-to-row 174 ms. This was a single run and is not comparable to the historical P0 measurements because conditions were not matched. Sol judged matched regression evidence infeasible within this local walkthrough, and the mission says to collect comparable evidence where feasible. No benchmark or regression claim is made; retain VX09 as open evidence if a formal performance comparison is later required. |
| VX10 mandatory verification | PASS for local engineering gate | Exact final `npm run verify` exited 0 on candidate fingerprint above; independent Sol reviewed the candidate and passing artifacts. No hosted CI or `dev` branch-protection gate was configured for this local-only work. |
| VX11 owner/release acceptance | PENDING | Candidate is prepared for walkthrough. Owner acceptance, commercial validation and any release decision remain separate. |

The final focused visual correction top-aligns the Decision Lab analysis form and result card. A red browser check first measured the input card's blank gap below its submit action at 294 px; `items-start` removes the grid stretch, and the final E2E check requires no more than 40 px while retaining the exact `70,000.00 THB` result. Sol independently reviewed that final correction and the candidate fingerprint; no material issue remained in that bounded scope.

### Verification and runtime

| Command or observation | Result |
|---|---|
| `npm run verify` | Exit 0 on fingerprint `87226a7a…e7e7cd2`: lint, typecheck and production build passed; unit stage 54 passed and 12 database-only tests skipped at that stage; gateway stage 18 passed; PostgreSQL integration 56 passed; DB-free browser E2E 15 passed; isolated Reports E2E 2 passed. Counts are suite-specific and overlap; do not sum. Lint emits the existing `no-html-link-for-pages` warning because the app uses the App Router without a `pages` directory. |
| Read-only dev DB identity/isolation preflight | Passed before production services connected: `.env` target `pronexia_dev` at `127.0.0.1:55432`, role `pronexia_dev_app`; current DB/user/address/port matched; role is not superuser and cannot create roles/databases; dev CONNECT true and test CONNECT false. No migration or write was run. |
| Route/health probe | `Invoke-WebRequest` to `/`, `/decision-lab`, `/reports`, and `/api/v1/health` returned HTTP 200; health body `{"status":"ok","database":"available"}`. Reports was only route-probed, not opened against dev records. |
| Live native browser, canonical `.env` app | Home, analysis, comparison and feasibility were exercised without a DB write. Console error log query returned no errors. Browser was left on Home. |
| Screenshot artifacts | The owner-local evidence folder contains 18 historical V07 screenshots plus 8 current V2 captures; the screenshots are not repository assets. The 18 are earlier-candidate evidence. Current files are `home-v2-final-1024.png`, `analysis-v2-final-1440.png`, `comparison-v2-final-1440.png`, `feasibility-v2-final-1440.png`, `reports-list-v2-testdb-1440.png`, `report-detail-v2-testdb-1440.png`, `reports-list-v2-testdb-390.png`, and `report-detail-v2-testdb-390.png`. The analysis image was refreshed after the final alignment correction and visually confirms the input card no longer stretches. Reports captures use the isolated synthetic test record; no dev Reports page was opened. |
| Canonical services | Backend `127.0.0.1:3001` and frontend `127.0.0.1:3000` are the documented local production services and bind to loopback. Existing PostgreSQL loopback listener `127.0.0.1:55432` predates this launch and remains running. |
| Resource observation | One local process snapshot: backend working set 160,137,216 bytes (about 152.7 MiB), CPU 1.34 s; frontend working set 163,532,800 bytes (about 156.0 MiB), CPU 1.20 s. Process IDs are omitted because they are ephemeral. This is not a capacity or performance result. |
| Temporary processes | Test screenshot/application services were stopped before canonical launch. No extra test app, public listener, worker or benchmark service remains. |

For the owner, the current backend and frontend are already running. Future launches use separate PowerShell terminals with `npm run start:backend` and `npm run start:frontend`; open `http://127.0.0.1:3000/`. Stop the current processes with Ctrl+C in their owning sessions. If stopping by PID, first identify the current loopback listeners and verify their command lines. Do not stop PostgreSQL while the application uses Reports.

### Independent review and remaining risks

The configured read-only Sol advisor independently reviewed the final source and evidence. Verdict: **PASS for technical owner walkthrough**; VX01–VX05, VX07–VX08 passed for reviewed scope; VX06 passed technical lifecycle but is blocked on the two owner decisions; VX09 remains UNKNOWN but is not a blocker to this local walkthrough because matched performance evidence was not feasible within the approved no-campaign scope; VX10 passed for the final root command; VX11 remains pending owner acceptance. In the latest bounded follow-up Sol reproduced the 20-file fingerprint, inspected the alignment correction and its passing E2E assertion, and found no material blocker. Reviewer runtime exposed model `gpt-6.2-sol`; reasoning effort was not observable. This is independent review, not owner acceptance.

Applied skills during V02–V07: `tdd`, `frontend-design`, `codebase-design`, `web-design-guidelines`, `vercel-react-best-practices`, `engineering:testing-strategy`, `engineering:architecture`, `engineering:documentation`, and `cloud-environment:cloud-desktop`. Bounded native workers covered visual system, Reports, architecture, financial cases and isolated DB acceptance; completed assignments released. The owner clarification retires prior HTML prototypes as production constraints; they remain untouched. The existing [design record](DESIGN.md#117-production-design-system-and-rendering-principles--continuation) describes the implemented runtime system, OpenBot principles reviewed as reference, and the recovered capability map beyond P0. At the V2 review time, it recommended F09–F11 Decision Lab pricing depth beginning with inverse price; F09 is now implemented under §14, while F10/F11 remain recommendation only. Backend capability review was read-only. No source fix remains open within the frontend grant. Historical DS02 AC10–AC16 wording remains unrecovered; no gate was waived. The product remains local-only, without owner acceptance, real-user/business validation or accessibility certification.

## 12. Report integrity — PRONEXIA-REPORT-INTEGRITY-001 — 2026-11-30

**Scope:** owner authorized source, affected tests, DESIGN/OPERATIONS/START_HERE documentation, isolated synthetic database tests, final verification, independent Sol review, and a reviewed local commit plus normal push to origin/dev. Formula, database schema, migrations, dependencies, configuration, owner records, unrelated UI, deployment and main were excluded.

**Root causes reproduced at the start checkpoint:** the backend recomputed the current result but neither compared it with the reviewed result nor included it in save-intent equality. The red PostgreSQL regression submitted a valid-shaped gross-profit result of 999999999 satang and observed HTTP 201 with the server-stored result of 7000000 satang; replay of that changed result also returned HTTP 200. The pending-save UI disabled the save action but left submitted inputs, mode/title changes, and Reports reuse available, allowing a mismatch with the submitted evaluation and possible DecisionStudio remount.

**Implemented policy:** for a fresh current-model request, parse the complete save and snapshot contracts, recompute using the existing engine, and compare validated results through the shared canonical JSON helper. A differing result returns 409 REVIEWED_RESULT_MISMATCH before insert; a matching target-free feasibility result remains 422 ANALYSIS_NOT_SAVEABLE. Full replay intent contains saveRequestId, title, model/schema versions, analysis type, input snapshot and result snapshot; evaluation.requestId remains lifecycle identity. Exact same-intent replay returns the original immutable snapshot; changed intent conflicts. Current lookup ordering preserves supported historical replay and rejects fresh stale-model saves. The gateway forwards only a valid, correlated mismatch code and checks full save intent in successful responses. The UI locks relevant edits and reuse while SAVING, preserves the frozen request and ID through UNKNOWN, retries that request, and invalidates only a still-current evaluation on a correlated mismatch.

**Historical limit:** pre-policy rows do not store the client's reviewed result or a policy marker. They store only the server result. The exact original submitted result cannot be reconstructed, even where the model version matches. Replay now requires the incoming result to equal the persisted snapshot; an old retry that originally supplied a different result will conflict. Existing snapshots are neither recalculated nor rewritten. A matching result proves snapshot equality for the retry, not what was originally reviewed. The delayed retry after hard deletion can still recreate a current-model report.

**Source and tests changed:** shared contracts add the canonical save-intent comparator; backend save validation and idempotency; frontend gateway error/response validation; ReportSaveControl, DecisionStudio and ReportDetail lifecycle handling; contract, PostgreSQL integration, gateway and browser regressions. No financial formula, table, migration, dependency or configuration changed.

**Focused evidence before full verification:** the red backend integration run exited 1 with 3 intended regression failures and 11 existing tests passing; the red gateway run exited 1 with 2 intended failures and 7 passing. After correction, npm run build:contracts exited 0; npm test -- packages/contracts/src/schemas.test.ts exited 0 with 11 tests; npm run test:gateway -- apps/frontend/src/lib/experiment-gateway.test.ts exited 0 with 9 tests; npm run test:integration exited 0 with 6 files and 60 tests; and npm run typecheck exited 0. The first contracts build attempt caught a non-narrowed discriminated result in the new test fixture; the fixture was corrected and the build passed. The manual isolated-test preflight verified pronexia_test / pronexia_test_app at 127.0.0.1:55432, denied test-role access to dev, and confirmed required app-role privileges before DB-backed tests. The suite independently repeats its target guard. No owner records were read or changed.

**Final verified implementation identity:** branch `dev`, based on the published checkpoint `de48ea1a0a11f73888780d0c9d8a59a2d5ff776a`; exact 12-file source/test fingerprint `58514c7cb05617aa6326ecdba0c0b9ae561abcce705c2676db2ea16696bb73d3`. It is SHA-256 over UTF-8 lines `<repo-relative path> <lowercase file SHA-256>`, paths sorted with PowerShell `Sort-Object`, joined with LF and no trailing LF. It covers the backend save service and integration test, frontend gateway and test plus save/Decision Lab/Reports controls, shared save-intent helper/export and contract tests, and two E2E specs. Sol independently reproduced this exact fingerprint.

**Final verification:** exact final-candidate `npm run verify` exited 0. `npm run lint` passed (with the existing informational warning that the `pages` directory is absent); `npm run typecheck` passed; `npm test` passed 6 files / 56 tests with 1 file and 14 tests skipped; `npm run test:gateway` passed 3 files / 21 tests; `npm run build` completed contracts, Prisma client generation, backend and frontend production builds; `npm run test:integration` passed 6 files / 60 tests; `npm run test:e2e` passed 18/18; `npm run test:e2e:db` passed 2/2. The database-backed browser suite reported `pronexia_test_app` on `127.0.0.1:55432/pronexia_test` and denied dev-database access before it ran. The test preflight also verified the separate dev/test identities and least-privilege app roles. No owner/business records were read or modified; synthetic test records were suite-managed in the test database.

The first full verification run failed one Reports E2E assertion because it expected an “older result” marker before any input edit, although navigation preserved the same live evaluation. Sol confirmed the test expectation was misplaced. The test now asserts the marker is absent while that evaluation remains current, then present after editing invalidates it. A later independent review found an uncorrelated upstream `REVIEWED_RESULT_MISMATCH` could be downgraded to a generic 409, making the UI discard an uncertain frozen intent. The added negative gateway regression failed before correction (expected 502, observed 409). The gateway now returns `502 UPSTREAM_INVALID_RESPONSE` for that malformed/un-correlated mismatch, preserving the frozen request as UNKNOWN. The focused gateway test file passed 10/10 after correction, followed by the exact full verification above.

**Independent final review:** configured read-only Sol verdict **PASS** for the final candidate. Sol independently reproduced the final 12-file fingerprint, confirmed the uncorrelated-mismatch finding was resolved by the 502 path, verified the negative regression covers the original defect, and reported no remaining material source finding in reviewed scope. Reviewer model was `gpt-6.2-sol`; effective reasoning effort was not observable. This is independent technical review, not owner acceptance.

**Authorized checkpoint file allowlist (15 paths):**

- `apps/backend/src/experiments/experiments.integration.test.ts`
- `apps/backend/src/experiments/experiments.service.ts`
- `apps/frontend/src/components/DecisionStudio.tsx`
- `apps/frontend/src/components/ReportDetail.tsx`
- `apps/frontend/src/components/ReportSaveControl.tsx`
- `apps/frontend/src/lib/experiment-gateway.test.ts`
- `apps/frontend/src/lib/experiment-gateway.ts`
- `docs/DESIGN.md`
- `docs/OPERATIONS.md`
- `docs/START_HERE.md`
- `packages/contracts/src/index.ts`
- `packages/contracts/src/save-intent.ts`
- `packages/contracts/src/schemas.test.ts`
- `tests/e2e/evaluation-lifecycle.spec.ts`
- `tests/e2e/reports-persistence.spec.ts`

The existing untracked `apps/backend/generated/` and `docs/PRONEXIA_Product_Planning_Paper.pdf` remain excluded and untouched by staging. Environment files, database artifacts, screenshots, generated build output, manifests, lockfiles, schema and migrations are excluded. No asset or third-party implementation code was added. No formulas, dependencies or runtime configuration changed. Verify final local and remote commit identities after the authorized commit and normal push; do not force-push or merge main.

## 13. HTTPS application-origin compatibility — PRONEXIA-SECURE-ONLINE-COMPATIBILITY-001 (2026-11-30)

**Scope and boundary:** The owner authorized compatibility work for an explicit HTTPS application origin while preserving loopback-only local defaults and the private frontend-to-backend gateway. This does not configure TLS termination, add user authentication, expose a listener, or approve public access. Hosted Reports remain unsafe without a separately approved access-control boundary because same-origin checks and the internal gateway secret do not authenticate users.

**Implementation:** `packages/contracts/src/application-origin.ts` is the shared canonical validator. It defaults to `http://127.0.0.1:3000` only when `APP_ORIGIN` is absent; accepts explicit HTTPS origins only when the raw value exactly equals the serialized origin; and retains only the two exact HTTP loopback origins. Empty/whitespace values, credentials, non-origin path/query/fragment, noncanonical spellings, any asterisk in a host, wildcard bind addresses, and other HTTP/non-HTTPS origins fail closed. Both frontend gateways use one server-side configuration resolver. They compare the actual `Host` and applicable `Origin`, ignore forwarded headers for authorization, replace caller-supplied internal credentials, and keep the upstream fixed at `http://127.0.0.1:3001`. The backend still binds only to a loopback IP. The retained IPv6 spelling is configuration compatibility only; the current launcher and backend guard do not establish end-to-end IPv6 transport. A future proxy must preserve the configured public `Host` and keep the backend/database private.

**Focused red/green evidence:** Before implementation, the new canonical-origin/config suite could not resolve the missing helper and 17 backend-config expectations failed; the two HTTPS acceptance regressions failed with HTTP 500 while 21 existing gateway tests passed. After the first implementation, `npm run build:contracts` exited 0; the origin/backend focus passed 50 tests and gateway focus passed 45. Sol then found the URL parser permits `*` in a serialized authority. The new bare and embedded-star tests failed (2 failures); the validator was tightened to reject any asterisk. On the corrected source, `npm run build:contracts` exited 0; `npm test -- packages/contracts/src/application-origin.test.ts apps/backend/src/config.test.ts` exited 0 (2 files, 52 tests); `npm run test:gateway -- apps/frontend/src/lib/gateway-config.test.ts apps/frontend/src/lib/evaluation-gateway.test.ts apps/frontend/src/lib/experiment-gateway.test.ts` exited 0 (3 files, 46 tests). Cases cover missing/placeholder credentials, malformed/noncanonical and wildcard origins, forwarded-header spoofing, caller credential replacement, fixed upstream, malformed/oversized bodies, HTTPS evaluation and Reports history, and `redirect: "error"`.

**Final source/test identity:** Base branch and remote at mission start were `dev` / `ea571099b2dc005dc56efae0dda064e21e638623`. The corrected 12-path source/test fingerprint is `e0cd100387003a1178a596eaa5246e5b063842e0f6c66c2508651f265479b251`. It is SHA-256 over sorted lines `<repo-relative path> <lowercase raw-file SHA-256>`, joined with one LF and no terminal LF, covering the backend config and tests, Reports integration security test, both frontend gateways and tests, shared gateway config and tests, application-origin validator/test, and contract export.

**Canonical verification:** The final `npm run verify` after the wildcard correction exited 0. `npm run lint` and typecheck passed; `npm test` passed 7 files / 96 tests with 1 existing environment-dependent file skipped (15 tests skipped); `npm run test:gateway` passed 4 files / 49 tests; production `npm run build` completed contracts, Prisma Client generation, backend and Next.js frontend; isolated PostgreSQL `npm run test:integration` passed 6 files / 76 tests; `npm run test:e2e` passed 18/18; `npm run test:e2e:db` passed 2/2 after confirming `pronexia_test_app` on `127.0.0.1:55432/pronexia_test` has no privilege to connect to `pronexia_dev`. The integration suite rejected direct Reports access without the gateway credential. No migration ran; database browser fixtures were synthetic and suite-managed. ESLint emitted its existing informational warning that the optional `pages` directory is absent. The E2E runner temporarily occupied and then stopped loopback ports 3000/3001; the documented local app was restarted and Home plus backend health both returned HTTP 200.

**Independent review:** Sol's first review found a P2 configuration gap: a bare-star and embedded-star hostname could pass canonical URL validation. The regression reproduced both variants; rejecting any `*` closed the finding. Sol's follow-up review passed the corrected implementation and found no other material source issue. The reviewer independently confirmed the same 12-path fingerprint `e0cd100387003a1178a596eaa5246e5b063842e0f6c66c2508651f265479b251`. Review was read-only and used the reported verification receipt; no reviewer tests, builds, DB operations or Git writes. Assigned model: `gpt-6.2-sol`; effective reasoning effort was not observable.

**Deployment gates still open:** No real HTTPS/TLS handshake, certificate, proxy configuration, user access control, public exposure, backup/restore rehearsal, hosted health/logging, rollback, or production database isolation was tested or configured. The result establishes local implementation compatibility only. No financial formulas, API response contracts, database schema/migrations, dependencies, active `.env`, owner records, or business data were changed. The pre-existing generated Prisma directory and planning PDF remain untracked and excluded.

## 14. F09 inverse pricing — PRONEXIA-F09-INVERSE-PRICING-001 (2026-11-30)

**Initial assessment (historical; superseded by the authorized continuation below): BLOCKED before implementation by the original mission's migration exclusion.** The mission requires F09 to be a complete feature with an explicit `INVERSE_PRICING` analysis type, evaluation, save, history, detail, and reuse. The existing base migration defines `experiment_runs.analysis_type` as `VARCHAR(20)` and its `experiment_runs_analysis_type_check` permits only `ANALYSIS`, `COMPARISON`, and `FEASIBILITY` (`apps/backend/prisma/migrations/20261129010000_create_experiment_runs/migration.sql:5,12–13`). `INVERSE_PRICING` fits the column width but fails that CHECK. JSONB snapshot storage does not bypass the separate relational column constraint. The save service writes the input discriminator into that column (`apps/backend/src/experiments/experiments.service.ts:158–160`), while the shared input/result, summary, and record schemas at that time supported only the three existing types. Storing the F09 snapshots under `FEASIBILITY` would misstate the record type and violate input/result/record consistency, so it was not an acceptable workaround.

**Initial version and math assessment (historical):** current snapshots used model `1.1.0`, historical snapshots used `1.0.0`, and the then-current schemas accepted those versions. The original investigation had not implemented a new model version or executed tests. The authorized continuation resolved this with model `1.2.0` while retaining both historical versions, as detailed below.

**Independent pre-implementation review:** configured Sol independently identified the same CHECK as a hard persistence blocker and advised that full F09 Reports support needs an additive migration. Sol also warned to preserve historical model reads/replay and gave edge-case guidance. This is a blocker review, not a final review of an implemented candidate.

**Observed work and limits at the initial assessment (historical):** source-level inspection used `Get-Content` on the named migration and Prisma schema, targeted `rg` searches in the shared schemas and Reports service, and `git status --short --branch` / `git rev-parse HEAD`. HEAD was `0490bb112781c99dd818d0a6a719ac2d8ffca5f2`, branch `dev`; before that assessment, tracked source and index were clean, with only the pre-existing untracked `apps/backend/generated/` and `docs/PRONEXIA_Product_Planning_Paper.pdf`. No F09 source, test, schema, database, service, or Git publication operation was performed then.

**Historical next action (superseded):** obtain authorization for a narrowly scoped additive migration and its isolated verification/application path, then implement the feature without disguising it as feasibility.

### Authorized continuation — implementation and isolated migration

The owner authorized one transactional additive migration that extends only `experiment_runs_analysis_type_check` with `INVERSE_PRICING`; it was applied using `npm run db:migrate:test` to `pronexia_test` as `pronexia_test_migrator`. Preflight verified the exact migration, pending migration inventory, test database/role, loopback endpoint and app-role denial of `pronexia_dev`. Postflight verified all four supported analysis types, rejection of an unsupported type, unchanged synthetic snapshot data, and unchanged unrelated constraints, indexes, grants and roles. No migration was applied to `pronexia_dev` or production; its original constraint remains, so F09 persistence is not ready there.

F09 is a distinct `INVERSE_PRICING` input/result and report type under model `1.2.0`; reads and deterministic replays for historical models `1.0.0` and `1.1.0` remain supported. For positive quantity `q` and known unit cost `c`, the minimum price satisfying signed gross-profit target `T` is `c + ceilDiv(T, q)`. The business interval applies that threshold, zero floor and any explicit user minimum/maximum; the supported interval is computed separately and is capped at 1e12 satang. User-entered price bounds are validated within that supported cap, while a derived threshold may exceed it. The engine uses exact BigInt satang and the existing authoritative financial calculation, and distinguishes empty, unknown and not-evaluated cases. At zero quantity it emits no price recommendation; positive targets are infeasible, while nonpositive targets do not require choosing a price. Unknown cost remains unresolved unless a cost-independent contradiction proves infeasibility. Results describe stated assumptions and are not forecasts.

The independent bounded-price oracle now compares both emitted interval endpoints with enumerated satisfying integer prices across 240 fixed-seed cases; the required independent fixture gives a threshold of 188334 satang for cost 130000, quantity 120 and target profit 7000000 satang. The focused command `npm run typecheck && npm test -- packages/contracts/src/schemas.test.ts apps/backend/src/engine/simulation.test.ts apps/backend/src/engine/simulation.oracle.test.ts` exited 0: type checks passed and 3 test files / 40 tests passed.

The first independent Sol review found two P1 save-lifecycle defects and a P2 zero-quantity label issue. The corrected candidate adds request-ID-scoped mismatch invalidation, disables F09 form/demo/evaluation while a save is pending, and corrects live and saved zero-quantity wording; regressions cover current and stale retry mismatches, held saves and saved detail. The initial post-fix full run exposed a test-target issue: `toBeDisabled()` was called on the fieldset container, while the DOM snapshot showed all contained controls disabled. The regression now asserts each interactive descendant; the corrected full `npm run verify` exited 0. Its results were: lint pass (existing informational missing-`pages` warning); typecheck pass; unit 7 files / 107 tests passed, 1 file / 18 tests skipped; gateway 4 files / 49 passed; contracts, Prisma Client 7.10.1, backend and Next.js 16.4.6 webpack builds passed; PostgreSQL integration 6 files / 90 passed; browser E2E 21 passed; isolated DB browser E2E 4 passed after the live identity preflight (`pronexia_test_app`, `127.0.0.1:55432`, `pronexia_test`, no dev CONNECT privilege). Overall exit code 0.

Final independent Sol review: **PASS** for the corrected candidate. The reviewer independently reproduced the 14-path source/test/migration fingerprint `7f7a8626db9ae5b295958475dfbdd33a97ba40b6c4f76811519ae01b4bf1a1f6`, found both P1s and the P2 addressed, and found no remaining material arithmetic, historical replay or migration issue. `git diff --check` passed. The F09 path remains limited to the verified isolated test database; `pronexia_dev` remains unmigrated and no readiness claim is made for F09 persistence there. Owner acceptance and production use remain pending.

### Rendered product and local handoff

The built production app was started on loopback using the test-only backend profile. Home (`http://127.0.0.1:3000/`), Decision Lab (`/decision-lab`), Reports (`/reports`) and backend health (`http://127.0.0.1:3001/api/v1/health`) each returned HTTP 200. Actual browser interaction selected F09, loaded synthetic values, calculated the target, saved a synthetic report, opened its frozen detail, reused its inputs into a fresh unevaluated draft, canceled one deletion confirmation, then confirmed deletion of that same synthetic record. The detail showed model 1.2.0 and preserved input/result values. Other visible synthetic test records in `pronexia_test` were left untouched.

For cost 1300 THB, quantity 120 and target gross profit 70000 THB, the UI returned minimum price 1883.34 THB, revenue 226000.80 THB, COGS 156000.00 THB, gross profit 70000.80 THB and exact margin ratio `29167/94167` (displayed 30.97%). This is the lowest one-satang price that meets the fixed assumptions; it is not a forecast. Responsive browser coverage passed, including 320px and 390px cases; rendered screenshots at 1440px desktop and 390px mobile were captured outside the repository in the OS temp directory as `home-desktop.png`, `inverse-pricing-desktop.png` and `inverse-pricing-mobile.png` under `pronexia-f09-review-2026-11-30`.

At handoff, the frontend serves port 3000 via `npm run start:frontend`; the backend serves port 3001 using the test URL after the existing live-target guard succeeds. Both bind to `127.0.0.1`. The established PostgreSQL listener at `127.0.0.1:55432` was not started or stopped by this mission. The test runner's temporary services and browser processes exited. To stop the two app services safely, first inspect `Get-NetTCPConnection -State Listen -LocalPort 3000,3001`, confirm each owning process command line is the PRONEXIA frontend/backend, then stop only those verified PIDs with `Stop-Process`. Leave PostgreSQL running unless its separate owner authorizes stopping it. Exact safe launch commands are in [README](../README.md#local-installation-and-launch).

## 15. Home architecture recovery — PRONEXIA-ARCH-R01 (2026-11-30)

### Entry gates and candidate identity

R01 began after the F09 implementation, isolated-test migration verification, required tests, final Sol review, and authorized `origin/dev` checkpoint were complete. The canonical checkout was `dev` at `2565800ee8e8b41de2c5794202d0c1676601f797`; `origin/dev` and the live remote `dev` ref matched. No overlapping F09 worker remained active. The F09 app profile continues to use only the isolated test database; `pronexia_dev` remains unmigrated for F09. The pre-existing untracked `apps/backend/generated/` and `docs/PRONEXIA_Product_Planning_Paper.pdf` were preserved and excluded from R01 scope.

The original reviewed raw-byte source/test fingerprint is `518351e1a2b2af40e22b205382e20363551aa36a9494776722c0b379365deda4`. Its sorted 13-path manifest records each present repository-relative slash path, one space, and the lowercase SHA-256 of its raw bytes; the removed `apps/frontend/src/components/HomeDecisionMap.tsx` is recorded as `<path> [deleted]`. Rows are UTF-8 without a BOM, joined by one LF with no terminal LF, then SHA-256 hashed. Ordinal path sorting reproduces the original PowerShell `Sort-Object` order for this manifest. Documentation, generated output, and the planning PDF are excluded. At the prepublication R01 handoff, the candidate was unstaged and uncommitted on the F09 checkpoint; that is a historical receipt. Current publication state is determined from local `HEAD`, `origin/dev`, and live `refs/heads/dev`.

The Git-normalized source/test fingerprint is `6f761e76172a0e646643adeb35b46cd0d7a340f612db3340605d08b262d14e85`, using the same paths and row serialization but SHA-256 of each Git-normalized file content. Effective Git settings were `core.autocrlf=true` and `core.filemode=false`; no effective path attributes or filters apply to the manifest. Native Git `hash-object --path` identities match the expected normalized bytes. Direct byte comparison shows 11 present source/test files are unchanged and `tests/e2e/evaluation-lifecycle.spec.ts` differs only by 784 CRLF-to-LF conversions (raw SHA-256 `10427c4a4970e9a3ec0ca216e4c16d54f6dd8e6f2c62c6187eff553dc30b6dec`; normalized SHA-256 `e5d0d6c2559a201bf436d18ed1dd3faff480504745997a5edd6c4f084b9f62c6`). All present files are valid UTF-8 without a BOM or bare CR. This establishes line-ending equivalence only; source logic and test behavior are unchanged. Publication review must bind to the exact 15-path index, normalized fingerprint, staged whitespace check, and independent review. This ledger omits a self-referential commit SHA or push claim; use Git refs to establish publication state.

### Implemented architecture

The Home route now composes the feature-level `HomePage`. The Home feature has cohesive header, hero, capability, map, reports story, and proof-table components. `home-demo.ts` owns the synthetic comparison input and one exact result snapshot checked against the existing backend engine in tests. `home-presentation.ts` turns that snapshot into typed chart and table views using existing formatters and exact BigInt arithmetic; the visualization and table use the same result values. Relative revenue and COGS changes come from the engine snapshot, and the chart margin headline uses the projected result values. The browser-only map owns only the selected-case state. No production backend or engine import, new business rule, dependency, contract, schema, configuration, or migration was introduced; the price, unit-cost, and quantity changes are display-only comparisons of supplied inputs.

The source/test path inventory is:

| Path | Responsibility |
|---|---|
| `apps/frontend/src/app/page.tsx` | Route-level composition of `HomePage`. |
| `apps/frontend/src/components/HomeDecisionMap.tsx` | Removed; implementation moved into the Home feature. |
| `apps/frontend/src/features/home/components/home-page.tsx` | Server-rendered composition and one presentation projection. |
| `apps/frontend/src/features/home/components/home-header.tsx` | Home navigation and workspace header. |
| `apps/frontend/src/features/home/components/home-hero.tsx` | Introductory synthetic story and decision-map composition. |
| `apps/frontend/src/features/home/components/home-decision-map.tsx` | Case selection and accessible financial visualization. |
| `apps/frontend/src/features/home/components/home-capabilities.tsx` | P0 capability overview. |
| `apps/frontend/src/features/home/components/home-reports-story.tsx` | Reports explanation and navigation. |
| `apps/frontend/src/features/home/components/home-proof-table.tsx` | Accessible financial proof table. |
| `apps/frontend/src/features/home/model/home-demo.ts` | Typed demo input and engine-verified result snapshot. |
| `apps/frontend/src/features/home/model/home-presentation.ts` | Pure presentation projection and exact display formatting. |
| `apps/frontend/src/features/home/home-proof.test.ts` | Engine parity, stale-input negative, presentation consistency, scale, nullable relative-delta, and refreshed-margin tests. |
| `tests/e2e/evaluation-lifecycle.spec.ts` | Home offline/request-isolation and UI regression coverage; corrected duplicate promotion assertion. |

The existing Home visual design and Thai-primary copy were retained. The focused E2E now aborts off-origin and `/api/` requests on Home and asserts none were requested; it also verifies route navigation. Browser checks cover the synthetic financial story, mobile proof-table scrolling, responsive widths, keyboard navigation/focus, reduced motion, and Decision Lab draft persistence. This is bounded browser evidence, not an accessibility certification or a screenshot review.

### Verification and review

The final canonical `npm run verify` ran against the fingerprinted source and exited **0**. It included lint (with the existing informational missing-`pages` directory warning), typecheck, root Vitest (**7 files / 107 passed; 1 file / 18 skipped**), frontend gateway Vitest (**5 files / 55 passed**), contracts/Prisma Client 7.10.1/backend/Next.js 16.4.6 webpack builds, PostgreSQL integration (**6 files / 90 passed**), browser E2E (**21 passed**), and isolated-DB browser E2E (**4 passed**). The DB preflight identified `pronexia_test_app` at `127.0.0.1:55432/pronexia_test` and verified no dev connection privilege. R01 ran no migration and did not access or change dev/owner records. Build regenerated the pre-existing untracked Prisma output; it remains excluded from the source fingerprint.

The focused Home command `npm run test:gateway -- src/features/home/home-proof.test.ts` exited **0** with **1 file / 6 tests passed**. A test-first run demonstrated the prior null-relative-delta defect (`+฿12,000 (—)`); the corrected projection omits the unavailable percentage, and the suite passed afterward. `npm run typecheck` exited **0** after adding a discriminant guard to the engine-result test helper. `git diff --check` exited **0**; Git emitted only the existing line-ending normalization warning for `page.tsx`. Earlier full attempts also exposed and corrected a webpack import-resolution issue and an obsolete E2E expectation left after tightening the Home request-blocking assertion. The final complete run occurred after those corrections and after the independent review findings were fixed.

Final independent Sol review: **PASS** for R01 AC01–AC14. The reviewer confirmed both source-of-truth corrections, inspected all 13 implementation/test paths, independently confirmed the baseline and fingerprint, and found no remaining material blocker. The reviewer inspected the passing Playwright receipt but did not rerun the suite, access the database/services, or independently verify rendered UI; the full verification exit, counts, and DB preflight above are primary-agent evidence. Owner acceptance remains pending.

Skills applied: `codebase-design` guided the route/feature seam, typed view interface, locality, and deletion test; `vercel-react-best-practices` informed server/client ownership and state placement; `web-design-guidelines` informed the semantic/keyboard/focus/reduced-motion and responsive regression review; `tdd` guided the exact engine snapshot, negative stale-input test, and null-ratio red/green correction. Pinned architecture references were used selectively; no third-party code was copied. No Luna worker was needed for this tightly integrated Home slice; the existing Sol reviewer was reused for pre-change advice and final independent review.

### Local owner-review handoff

At the R01 owner-review handoff, Home `http://127.0.0.1:3000/`, Decision Lab `http://127.0.0.1:3000/decision-lab`, Reports `http://127.0.0.1:3000/reports`, and backend health `http://127.0.0.1:3001/api/v1/health` each returned HTTP 200. These are historical URL checks, not evidence that services are running now. The app services were loopback-bound; the backend used the documented same-process `pronexia_test_app` guard before connecting to the existing PostgreSQL listener at `127.0.0.1:55432`. R01 did not start or stop PostgreSQL. Before stopping the app, inspect current listeners on ports 3000 and 3001, map them to full process command lines, confirm the PRONEXIA Next.js production server and guarded backend command, then stop only those verified current PIDs. Leave PostgreSQL running. Product owner acceptance and production release remain pending; publication state is determined from Git refs.
