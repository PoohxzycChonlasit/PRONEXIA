# PRONEXIA — Project knowledge entrypoint

Design baseline: 1.1 | Local P0 technically verified | 2026-11-30 (Asia/Bangkok)

**Status (verified 2026-11-30):** Local P0 technical readiness is verified on canonical `dev`. Product integration commit: `6566610d180899bee5157911385e6eabe3077046`. The reviewed R01 source at `adb13dd64326f5b3f52b104d5c98d3ddf1837526` is integrated; final source identity reconciles to that candidate, with only the reconstructed roadmap and evidence documentation added afterward. The seven approved features F01/F03–F08, original missions M01–M16, and campaign gates G01–G10 are evidenced in [the delivery roadmap](PRONEXIA_DELIVERY_ROADMAP.md) and [current operations record](OPERATIONS.md). Independent review and local verification passed. Owner acceptance remains pending; synthetic checks do not establish real-user value. The exact historical DS02 AC10–AC16 wording was not recovered, and screen-reader certification was not performed.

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

PRONEXIA is a retail decision intelligence and deterministic simulation platform. Primary portfolio demonstration use case: owner/manager of a Fashion & Apparel retailer (T-shirts, denim, hoodies, shirts, trousers, accessories) who needs to assess pricing, gross profit, sales assumptions and target feasibility. It is NOT a POS, ERP, accounting system, demand predictor or AI forecasting product. Local single-user MVP uses manual inputs and explicitly synthetic demo data; no external data API required. Business value, commercial viability and target-market fit remain unvalidated.

The owner prioritizes a finished, usable product rather than a learning-first workflow. Deliver and verify the approved local P0 MVP; resolve routine engineering decisions within the mission. Backend, database integrity and deterministic calculations matter alongside a usable responsive UI. Custom design system and visual polish are deferred. Business value and real-user acceptance remain unvalidated.

## Current state and authority

- D001–D010 remain the approved product basis; the current owner mission authorized local P0 implementation and integration.
- Canonical checkout: `F:/Projects/PRONEXIA`, branch `dev`, integrated commit `6566610d180899bee5157911385e6eabe3077046`. R01 candidate: `F:/Projects/PRONEXIA-integration-r01`, commit `adb13dd64326f5b3f52b104d5c98d3ddf1837526`. Main and `origin/main` remain at `ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588`.
- The owner’s controller formatting and planning PDF were preserved. The exact controller bytes are in the authorized local backup `.local/PRONEXIA-P0-DELIVERY-TAKEOVER-001-controller-owner.ts.backup` (SHA256 `723CBD3A1C508BA5D69A989CE6C3687AD42470047DFA447F0119A97637B9F1CB`). The untracked planning PDF remains unchanged (SHA256 `952B9357DA789CD239688A173FA4FBB1FC0F014F10E17045B3CE034E0A30D295`). Generated Prisma output and the PDF are local untracked files and were excluded from staging.
- PostgreSQL 18.4 at loopback `127.0.0.1:55432` was verified with separate dev/test databases and least-privilege app/migration roles. The two existing reviewed migrations were applied to dev; real application write/retry/delete tests used only synthetic test records. No dev business records were created.
- Canonical `npm run verify` passed on the integrated source. It includes lint, typecheck, unit and gateway/display checks, production build, real PostgreSQL integration and browser suites. The exact results, launch evidence, resource observations, and gate verdicts are recorded in [OPERATIONS](OPERATIONS.md). No hosted GitHub workflow or `dev` branch protection check was configured; local-only delivery did not publish or bypass one.
- Technical readiness is distinct from owner acceptance and product validation. Synthetic evidence establishes implementation behavior only. No real-user/business-value claim is made; owner acceptance remains pending.

## Next action

The approved local P0 is technically ready on `dev`. To inspect or run it, follow [README](../README.md) and [OPERATIONS](OPERATIONS.md). Use the pinned root lockfile and the existing compatible Node 24 toolchain. Do not upgrade dependencies as part of this delivery. Keep Reports pointed at the verified provisioned PostgreSQL target, preserve dev/test isolation, and use synthetic data for a demonstration. The next product decision is owner review/acceptance; broader business validation or public release requires its own scope and evidence.

## Evidence discipline and continuation

Use VERIFIED only for inspected evidence with scope; REPORTED for earlier claims not reproduced; INFERENCE for reasoning; UNKNOWN for missing evidence; FALSIFIED or SUPERSEDED when contradicted or replaced. Preserve the exact command, exit result, source identity, failure and limitation for material checks. Separate DESIGN APPROVED, IMPLEMENTED, TESTED, REVIEWED, COMMITTED, PUSHED, MERGED, CLOSED and PRODUCT ACCEPTED. Synthetic data validates behavior, not real demand or business success.

After interruption, compare this entrypoint with the current owner mission and actual files, tests, Git and runtime evidence before resuming. Retrieve only task-relevant existing docs and prior evidence. Do not repeat completed investigations, create a second memory/status system, or claim an unverified milestone.

## Maintenance and source precedence

Latest explicit owner authorization and approved requirements control scope. Actual inspected repository/tests/artifacts establish implementation facts; they do not silently change design. This Markdown baseline records the conversation, and the PDF is a derivative snapshot. If evidence conflicts, identify the conflict, stop only affected work, obtain a decision where needed, then amend the existing file with date and reason. Never claim ChatGPT automatically reads every uploaded file or that uploads synchronize with Git. For a new session, request retrieval of these files and relevant live evidence. If a file cannot be retrieved, state the gap instead of inventing its contents.

## V1.1 maintenance and freshness check

This file is a project note, not a live status service. Before continuing, compare it with the current owner mission and inspected repository/test/runtime evidence. Update this existing entrypoint after material progress; do not duplicate status in another file.

Source trail: V1.1 design baseline and owner mission in the active Codex session. Full original D001–D005 wording and raw historical logs remain unavailable. The planning PDF is a historical synthesis; current mission and inspected source/runtime evidence take precedence.
