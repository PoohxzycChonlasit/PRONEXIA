# PRONEXIA — Project knowledge entrypoint

P0 design baseline: 1.1 | Experience V2: Direction B approved; V02–V07 local candidate | 2026-11-30 (Asia/Bangkok)

**Status (verified 2026-11-30):** The integrated P0 baseline and the V2 frontend candidate are on branch `dev`. The tested V2 HEAD was `25051d993a600c08e97a514c3c8592d05b459933`; P0 integration commit: `6566610d180899bee5157911385e6eabe3077046`. Its reviewed R01 source identity and historical gates are recorded in [the delivery roadmap](PRONEXIA_DELIVERY_ROADMAP.md) and [P0 operations record](OPERATIONS.md#10-readiness-acceptance-current-local-evidence). The owner approved V2 Direction B, Home at `/`, Decision Lab at `/decision-lab`, and a Fashion & Apparel synthetic example. The verified candidate fingerprint is `87226a7ac89047b2d1fedcd5aaceb9eae1332cf712c0c3f8740e9ccf7e7e7cd2`; its exact `npm run verify` exited 0 after the last layout correction. Live loopback Home and Decision Lab checks passed, and the corrected analysis screenshot was refreshed. The fingerprint identifies tested source files; check the current Git branch for checkpoint publication status. Owner acceptance and real-user/business-value validation remain pending. The V2 gate matrix, service identities, screenshots and limitations are in [the current V2 operations record](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30).

**V01 checkout check:** branch `dev`, HEAD `25051d993a600c08e97a514c3c8592d05b459933`, tree `54482cdd44ec0976e6c2f7022af509476e0835c3`. At V01 entry the tracked working tree was clean; the pre-existing untracked `apps/backend/generated/` and `docs/PRONEXIA_Product_Planning_Paper.pdf` remain untouched. V01's only repository edits are the authorized Markdown changes in `AGENTS.md`, `docs/START_HERE.md`, `docs/DESIGN.md`, and `docs/DEPENDENCIES.md`. `git diff 6566610..HEAD` contains only `docs/OPERATIONS.md` and this `START_HERE.md`, so the integrated application source is unchanged from the recorded product commit. The existing P0 worktrees were preserved. V01 did not run tests/builds, connect to a database, start/stop services, or stage, commit, push, or merge Git changes.

The original AI-foundation and planning status below is retained as history and is superseded by this verified delivery record. Product and scope decisions D001–D010 remain the approved baseline unless an explicit owner decision changes them.

This package is a consolidated working baseline reconstructed from the approved project conversation, not a standing authorization or a live status service. D001–D010 product decisions remain unchanged. Earlier full D001–D005 canonical documents were not recovered; retain that limitation. When evidence or an owner decision changes the baseline, correct the relevant canonical file rather than silently overriding it.

## Read order and context recovery for supported AI workflows

1. [START_HERE](START_HERE.md) — current goal, verified state, authority, and next action.
2. [DESIGN](DESIGN.md) — relevant product, mathematical, API, database, or UI requirements before decisions.
3. [OPERATIONS](OPERATIONS.md) — engineering, security, Git, data, validation, and delivery workflow.
4. [DEPENDENCIES](DEPENDENCIES.md) — declared versions, official version-matched references, and pinned skills.

Use the host’s native instruction and skill discovery. Do not assume every project file is automatically loaded. Retrieve only relevant decisions and evidence, apply them to authorized work, and check them against current files and runtime. These existing docs are canonical project memory; update them after material decisions or results instead of adding another memory system. Use meaningful relative Markdown links between project documents so navigation works in GitHub and Obsidian.

A separately supplied planning PDF is a derivative, not another source of truth. Visual prototypes, if available, are references only; never derive business rules from appearance.

## Product and owner intent

PRONEXIA is a retail decision intelligence and deterministic simulation platform. The V2 owner-approved demonstration context is a Fashion & Apparel retailer (T-shirts, denim, hoodies, shirts, trousers, accessories) assessing pricing, gross profit, sales assumptions and target feasibility. This is a synthetic example, not customer research. The earlier D003 IT/electronics persona remains a historical hypothesis, not market evidence. PRONEXIA is not a POS, ERP, accounting system, demand predictor or AI forecasting product. The local single-user MVP uses manual inputs and explicitly synthetic demo data; no external data API is required. Business value, commercial viability and target-market fit remain unvalidated.

The owner reported that the previous visual experience was not acceptable; this was feedback, not a scored usability study. Direction B is now selected and implemented as a local candidate: Graphite/Citron Home, Decision Lab and Reports with Thai-primary navigation and financial hierarchy. The current rendered and regression evidence is in [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30). Owner acceptance, commercial fit and real-user usefulness remain unvalidated.

## Current state and authority

- D001–D010 remain the approved product basis; the current owner mission authorized local P0 implementation and integration.
- Canonical checkout is branch `dev`; the tested HEAD was `25051d993a600c08e97a514c3c8592d05b459933` and the V2 candidate fingerprint is `87226a7ac89047b2d1fedcd5aaceb9eae1332cf712c0c3f8740e9ccf7e7e7cd2`. The prior P0 integrated source identity remains `6566610d180899bee5157911385e6eabe3077046`, reviewed against R01 commit `adb13dd64326f5b3f52b104d5c98d3ddf1837526`. Check current `origin/dev` ancestry before further publication work.
- The owner’s controller formatting and planning PDF were preserved. The exact controller bytes are in the authorized local backup `.local/PRONEXIA-P0-DELIVERY-TAKEOVER-001-controller-owner.ts.backup` (SHA256 `723CBD3A1C508BA5D69A989CE6C3687AD42470047DFA447F0119A97637B9F1CB`). The untracked planning PDF remains unchanged (SHA256 `952B9357DA789CD239688A173FA4FBB1FC0F014F10E17045B3CE034E0A30D295`). Generated Prisma output and the PDF are local untracked files and were excluded from staging.
- PostgreSQL 18.4 at loopback `127.0.0.1:55432` was verified with separate dev/test databases and least-privilege app/migration roles. The two existing reviewed migrations were applied to dev; real application write/retry/delete tests used only synthetic test records. No dev business records were created.
- Canonical `npm run verify` passed on the integrated source. It includes lint, typecheck, unit and gateway/display checks, production build, real PostgreSQL integration and browser suites. The exact results, launch evidence, resource observations, and gate verdicts are recorded in [OPERATIONS](OPERATIONS.md). No hosted GitHub workflow or `dev` branch protection check was configured; local-only delivery did not publish or bypass one.
- The current V2 code changes are restricted to frontend source, affected E2E tests, and canonical Markdown. Backend, engine, shared contracts, schema, migrations, dependencies and runtime configuration were not changed. Two normative save-policy choices remain unresolved even though current behavior was retained for the candidate; see [DESIGN](DESIGN.md#11-experience-v2-design-and-implementation-record-2026-11-30) and [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30). Technical readiness is distinct from owner acceptance. Synthetic evidence establishes implementation behavior only; no commercial validation claim is made.

## Next action

The local V2 candidate is available at `http://127.0.0.1:3000/`; open `/decision-lab` for analysis. Do not open `/reports` against the dev database unless that data use is separately intended. Backend health is `http://127.0.0.1:3001/api/v1/health`. Start the app with the commands in [README](../README.md); stop its processes from their owning terminals after confirming their identity. The app uses the verified local dev database; Reports were tested separately against the isolated test database, with no dev business records read or created. The owner walkthrough is ready, but owner acceptance remains a separate decision. Reviewed-result equality and pending-save input policy remain unresolved; V2 retained existing implementation behavior without changing those requirements. The current design record recovers capabilities beyond P0 and recommends F09–F11 pricing depth, beginning with inverse price under fixed assumptions; implementation needs a separate owner grant. Friday, 2026-12-04 (Asia/Bangkok) remains a planning target, not a deployment grant. Hosted release and commercial validation remain outside this scope.

## Evidence discipline and continuation

Use VERIFIED only for inspected evidence with scope; REPORTED for earlier claims not reproduced; INFERENCE for reasoning; UNKNOWN for missing evidence; FALSIFIED or SUPERSEDED when contradicted or replaced. Preserve the exact command, exit result, source identity, failure and limitation for material checks. Separate DESIGN APPROVED, IMPLEMENTED, TESTED, REVIEWED, COMMITTED, PUSHED, MERGED, CLOSED and PRODUCT ACCEPTED. Synthetic data validates behavior, not real demand or business success.

After interruption, compare this entrypoint with the current owner mission and actual files, tests, Git and runtime evidence before resuming. Retrieve only task-relevant existing docs and prior evidence. Do not repeat completed investigations, create a second memory/status system, or claim an unverified milestone.

## Maintenance and source precedence

Latest explicit owner authorization and approved requirements control scope. Actual inspected repository/tests/artifacts establish implementation facts; they do not silently change design. This Markdown baseline records the conversation, and the PDF is a derivative snapshot. If evidence conflicts, identify the conflict, stop only affected work, obtain a decision where needed, then amend the existing file with date and reason. Never claim ChatGPT automatically reads every uploaded file or that uploads synchronize with Git. For a new session, request retrieval of these files and relevant live evidence. If a file cannot be retrieved, state the gap instead of inventing its contents.

## V1.1 maintenance and freshness check

This file is a project note, not a live status service. Before continuing, compare it with the current owner mission and inspected repository/test/runtime evidence. Update this existing entrypoint after material progress; do not duplicate status in another file.

Source trail: V1.1 design baseline and owner mission in the active Codex session. Full original D001–D005 wording and raw historical logs remain unavailable. The planning PDF is a historical synthesis; current mission and inspected source/runtime evidence take precedence.
