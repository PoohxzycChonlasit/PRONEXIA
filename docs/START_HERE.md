# PRONEXIA — Project knowledge entrypoint

Design baseline: 1.1 | Local MVP implementation in progress | 2026-11-28 (Asia/Bangkok)

**Status (workspace review 2026-11-28):** Product Planning CLOSED; D010 approved with conditions. The local workspace contains package manifests, shared contract schemas/tests, deterministic engine source/tests, and a Prisma schema. Frontend and API workflows, database migrations/persistence, and end-to-end acceptance remain incomplete. This AI-foundation mission establishes no application test or build result. Before the foundation publication, the canonical project root had no Git repository; the specified public remote was verified empty with default branch `main`. The mission authorizes only the explicit foundation allowlist, one initial commit, and its push; it does not authorize product implementation.

This package is a consolidated working baseline reconstructed from the approved project conversation, not a standing authorization or a live status service. D001–D010 product decisions remain unchanged. Earlier full D001–D005 canonical documents were not recovered; retain that limitation. When evidence or an owner decision changes the baseline, correct the relevant canonical file rather than silently overriding it.

## Read order and context recovery for supported AI workflows

1. [START_HERE](START_HERE.md) — current goal, verified state, authority, and next action.
2. [DESIGN](DESIGN.md) — relevant product, mathematical, API, database, or UI requirements before decisions.
3. [OPERATIONS](OPERATIONS.md) — engineering, security, Git, data, validation, and delivery workflow.
4. [DEPENDENCIES](DEPENDENCIES.md) — declared versions, official version-matched references, and pinned skills.

Use the host’s native instruction and skill discovery. Do not assume every project file is automatically loaded. Retrieve only relevant decisions and evidence, apply them to authorized work, and check them against current files and runtime. These existing docs are canonical project memory; update them after material decisions or results instead of adding another memory system. Use meaningful relative Markdown links between project documents so navigation works in GitHub and Obsidian.

A separately supplied planning PDF is a derivative, not another source of truth. Visual prototypes, if available, are references only; never derive business rules from appearance.

## Product and owner intent

PRONEXIA is a retail decision intelligence and deterministic simulation platform. Primary portfolio demonstration use case: owner/manager of a Fashion & Apparel retailer (T-shirts, denim, hoodies, shirts, trousers, accessories) who needs to assess pricing, gross profit, sales assumptions and target feasibility. It is NOT a POS, ERP, accounting system, demand predictor or AI forecasting product. Local single-user MVP uses manual inputs and explicitly synthetic demo data; no external data API required. Business value, commercial viability and target-market fit remain unvalidated.

The owner prioritizes a finished, usable product rather than a learning-first workflow. Deliver and verify the approved local P0 MVP; resolve routine engineering decisions within the mission. Backend, database integrity and deterministic calculations matter alongside a usable responsive UI. Custom design system and visual polish are deferred. Business value and real-user acceptance remain unvalidated.

## Current state and authority

- D001 V0.3, D002 V0.2, D003 V0.2, D004 V0.2, D006–D009 V0.2: approved design basis.
- D005: only visual direction and preliminary specifications approved. Final UI, design system verification and implementation pending.
- D010: approved including critical-review amendments; Product Planning closed. No D011 or extra design phase is required without a material reason.
- Before this initial publication, the canonical checkout was the project root and had no .git directory. The remote was verified public, enabled, empty, and configured for main. The local file inventory includes manifests, shared Zod contracts/tests, engine helpers/tests, and a Prisma schema; API/UI workflows and migrations remain incomplete. This is pre-publication evidence, not a live Git status; GitHub main is authoritative after the push.
- Node 24.15.0, npm 11.12.1, and Git 2.55.0 were observed in this review; these observations do not establish latest-version status. Database connectivity and isolation remain UNKNOWN. No database operation was performed in this foundation mission.
- Dependency ranges are declared in manifests; packages are not installed, no root lockfile exists, and no build or test has run. Historical design arithmetic and reported test counts do not establish implementation acceptance.
- Product delivery remains incomplete: finish the exact financial API/UI slice, comparison, feasibility, PostgreSQL persistence, history/report/reuse/delete, security and integrated verification when product coding is in scope again. Preserve D001–D010 and C01–C07; close open contracts only in the affected slice.
- The 2026-11-28 authorization covered only the AI foundation publication: existing Markdown alignment, explicit allowlist staging, one initial `main` commit, and push to the specified empty remote. Application source, manifests, schemas, tests, dependencies, database, runtime data, and deployment were outside that grant. Future work requires current owner authorization.

## Next action

This initial checkpoint is a self-contained AI foundation, not a runnable application release. After publication, recover the current repository, files, and evidence before any new work. Product implementation must continue from the existing partial scaffold under a fresh explicit grant; do not reinitialize or duplicate it. In that authorized product mission, first resolve the current toolchain drift recorded in [DEPENDENCIES](DEPENDENCIES.md): Node 26/npm 12, the Node 24-only engine range, NestJS 12 versus the declared 11, TypeScript 7 versus 5.9, and PostgreSQL 19 versus earlier version 18 references. Confirm the mutually compatible stable set and migration path before changing manifests or databases. Preserve D001–D010, formulas, and open contracts.

## Evidence discipline and continuation

Use VERIFIED only for inspected evidence with scope; REPORTED for earlier claims not reproduced; INFERENCE for reasoning; UNKNOWN for missing evidence; FALSIFIED or SUPERSEDED when contradicted or replaced. Preserve the exact command, exit result, source identity, failure and limitation for material checks. Separate DESIGN APPROVED, IMPLEMENTED, TESTED, REVIEWED, COMMITTED, PUSHED, MERGED, CLOSED and PRODUCT ACCEPTED. Synthetic data validates behavior, not real demand or business success.

After interruption, compare this entrypoint with the current owner mission and actual files, tests, Git and runtime evidence before resuming. Retrieve only task-relevant existing docs and prior evidence. Do not repeat completed investigations, create a second memory/status system, or claim an unverified milestone.

## Maintenance and source precedence

Latest explicit owner authorization and approved requirements control scope. Actual inspected repository/tests/artifacts establish implementation facts; they do not silently change design. This Markdown baseline records the conversation, and the PDF is a derivative snapshot. If evidence conflicts, identify the conflict, stop only affected work, obtain a decision where needed, then amend the existing file with date and reason. Never claim ChatGPT automatically reads every uploaded file or that uploads synchronize with Git. For a new session, request retrieval of these files and relevant live evidence. If a file cannot be retrieved, state the gap instead of inventing its contents.

## V1.1 maintenance and freshness check

This file is a project note, not a live status service. Before continuing, compare it with the current owner mission and inspected repository/test/runtime evidence. Update this existing entrypoint after material progress; do not duplicate status in another file.

Source trail: V1.1 design baseline and owner mission in the active Codex session. Full original D001–D005 wording and raw historical logs remain unavailable. The planning PDF is a historical synthesis; current mission and inspected source/runtime evidence take precedence.
