# PRONEXIA P0 delivery roadmap

This roadmap was reconstructed from section 3 of PRONEXIA_CODEX_DELIVERY_GOAL.md and the original acceptance statements and mandatory matrix in PRONEXIA_PRODUCT_DELIVERY_CAMPAIGN_001.md. The approved mission and campaign govern scope, sequencing, and acceptance. See [product design](DESIGN.md) and [engineering operations](OPERATIONS.md) for project requirements.

## Delivery packages

| Package | Original missions | Outcome / acceptance evidence |
|---|---|---|
| P01 Safe recovery | M01 | Quiescent ownership; actual Git/candidate inventory; preserve owner bytes, unrelated work and existing candidates; choose exact integration source; review lockfile and required commands. |
| P02 Financial and contracts | M02–M03 | Exact independent oracle, signed solver cases, shared runtime schemas, malformed/correlation validation; pp = 100 × (scenario margin − baseline margin), 7/20 to 5/18 = −65/9 pp. With consistent units, p=1800,c=1300,target=70000,s=150 gives [140,150]; p=1900 gives [117,150]. |
| P03 Current-result safety | M04 | Three modes, both response completion orders, all material edits/mode/demo transitions, current input remains evaluable, obsolete results never displayed/saved; executable regressions. |
| P04 Real persistence and trust boundary | M05–M08 | Verify dedicated loopback target and effective roles before operations; authorized migrations only; authoritative recompute, immutable versioned snapshots, atomic retry/conflict/concurrent same-key save, history/detail/delete, stable pagination, DB-independent evaluation; validate Host/Origin/secret/headers/path/media/body/response/correlation, limits and sanitized errors. No real data in tests. |
| P05 Usable product | M09–M12 | Thai-primary approved visual direction; actual manual/demo, analysis, comparison, feasibility, explanations and Reports; restart/read/reuse without auto-save, dirty draft handling, cancel delete unchanged, confirmed synthetic delete; real responsive/keyboard/focus/contrast/status checks. |
| P06 Integrated engineering | M13 | Required lint/typecheck/unit/oracle/contracts/build/real DB/security/browser/CI/review checks on exact candidate; recover missing runners without weakening gates; preserve generated/local exclusions; reviewed allowlist and authorized local integration only. |
| P07 Reliability and efficiency | M14 | Measure representative startup, evaluation, save/history and resource use with existing tools, verify failure recovery; fix material measured defects only, no invented SLA. |
| P08 Technical acceptance and handoff | M15–M16 | Independent qualified review of final candidate, all G gates supported; approved Git checkpoint/integration, canonical launch and required final checks; narrow updates to existing docs; owner demo, limitations and one final numerical report. |

## Original mission acceptance

**Acceptance M01:** current branch/worktree mapping and exclusive scopes known; excluded fingerprints match; clean `dev` integration destination identified and verified or explicitly blocked; main unchanged; dependency/runtime prerequisites and actual missing checks recorded; no unsafe concurrent writer/DB operation. Return real paths, not proposed paths. Independent work may proceed if only integration is blocked and scope is isolated.

**Acceptance M02:** reference results match exactly including `−65/9`; independent oracle and targeted unit/contract regressions executed and pass; missing/zero/negative and signed feasibility correct; no duplicated financial engine. Record test names/commands/exit codes and unresolved version implications for snapshots.

**Acceptance M03:** reviewed schema/contract identity available to A/B/C; actual boundary rejects malformed payload, correlation/type mismatch, invalid precision/shape and unsupported version; F08 semantics agreed; contract tests pass and both layers consume the same source. No frontend conversion of already scaled pp.

**Acceptance M04:** focused hook/component and real browser lifecycle checks pass; old responses cannot clear newer loading; pending edit no deadlock; all material changes invalidate; no stale save. Report existing tests reused and actual new regression evidence.

**Acceptance M05:** verified isolated DB identities and migration history, expected table/unique/index constraints and client generated successfully; actual connectivity and migration results recorded with redacted identity; evaluation still works when persistence unavailable under approved safe simulation/test (do not stop unrelated system DB). No destructive change or real-data use. If blocked, F08 cannot pass on mocks.

**Acceptance M06:** real DB tests pass with row-count/identity evidence, exact server result stored, no duplicate same-intent rows, immutable snapshots and safe errors. No mocks as persistence acceptance.

**Acceptance M07:** actual DB list/detail/delete tests with tied timestamps, bounded page size, cursor validation, exact snapshot retrieval, nonexistent/malformed ID and explicit synthetic delete; after service restart stored run remains accessible; no unrelated row change. Document post-delete replay limitation from M06.

**Acceptance M08:** authorized loopback requests succeed and prohibited trust-boundary cases fail as required; no secret disclosure; dev/test DB isolation verified or release blocked; no false readiness/success. Record test evidence and remaining public-release limitations.

**Acceptance M09:** actual app shows approved palette and Thai-primary shell, only working P0 navigation, coherent reusable states; desktop/mobile renders without critical clipping, font/fallback and rights findings documented, no unnecessary new deps. Actual accessibility gate M12 still required; showcase alone not acceptance.

**Acceptance M10:** actual browser manual/demo in all three modes; approved hoodie comparison and feasibility fixtures match backend and UI units, zero/missing/negative cases distinguished, invalid precision rejected, no stale current result, explanations understandable and provenance shown; save only eligible current valid result. Use real API for final evidence, not mocked screenshots.

**Acceptance M11:** real browser+PostgreSQL journey evaluate → save → retry with same intent → restart app → history/detail → reuse → cancel dirty replacement or confirm → explicit reevaluate → cancel delete (no DB change) → confirm delete (only selected synthetic row removed). Include error/unknown outcome recovery and stale save prevention. Actual evidence tied to current candidate. No history mock is sufficient.

**Acceptance M12:** actual responsive/keyboard/focus/label/contrast/error recovery checks and applicable regressions pass with tested viewport and evidence; severe blocking UX defects repaired; missing mandatory evidence reported as BLOCKED, not waived. Owner usability acceptance remains separate.

**Acceptance M13:** coherent integrated dev SHA or exact reviewed candidate if blocked from merge by a required gate; actual required checks pass on correct identity for technical acceptance. No unauthorized publication, no lost existing work. Any missing/failing gate prevents release readiness, even if other tests pass.

**Acceptance M14:** measured relevant performance/resource evidence and failure-recovery behavior; demonstrated blockers fixed and regressions rerun or explicitly blocked; no speculative optimization/upgrade. Cannot claim OpenBot faster than Codex without matched benchmark; no separate benchmark mission required.

**Acceptance M15:** technical readiness only when every applicable mandatory gate is evidenced on final candidate; otherwise PARTIAL/BLOCKED with exact usable subset and failures. Provide owner-demo instructions and independent evaluation recommendation. `PRODUCT ACCEPTED` requires owner decision; external real-user value not proven by synthetic tests.

**Acceptance M16:** complete final report per section 6, actual reproducible launch evidence or precise launch blocker, consistent authorized canonical docs, exact integrated/candidate SHA and remaining scope, no extra permissions assumed. Delivery may be partial; acceptance status must remain truthful.

## Mandatory campaign gates

| Gate | Requirement | Evidence and traceability |
|---|---|---|
| G01 Preservation and authority | Existing work intact, exclusive writers, main unchanged, no unauthorized operation | M01/M13/M15, Git refs/index/fingerprints and reviews |
| G02 F01/F03/F04/F06 | Manual/demo, actual analysis and one scenario comparison, correct input context and provenance | M02–M04/M10, real browser/API and exact oracle |
| G03 F05/F07 | Feasibility known/unknown/empty/signed bounds; explanations, exact ratios and meaningful units | M02/M03/M10, independent expected outputs |
| G04 Current-result safety | Every material edit, mode switch and request race correct; obsolete result cannot be saved | M04/M10/M11, actual regression runs |
| G05 F08 real persistence | Valid server recomputation, atomic immutable versioned save, retry/concurrency/conflict, survives restart | M05/M06/M11, actual PostgreSQL and browser evidence |
| G06 F08 retrieval/reuse/delete | Bounded stable history, original detail, reuse without auto-save, cancel unchanged, confirmed synthetic delete only | M07/M11, actual DB row identity and browser checks |
| G07 Local security and data isolation | Approved gateway/bind/trust boundary, validated payloads, safe errors, isolated dev/test targets, no leakage | M05/M08/M13, negative tests/config evidence |
| G08 Approved usable UX | Graphite & Citron, Thai-primary, real P0 navigation, actual responsive/keyboard/focus/contrast/status behavior | M09–M12, browser/manual and automated evidence as available |
| G09 Mandatory engineering verification | All actual applicable required lint/typecheck/unit/oracle/build/integration/security/E2E/CI/review gates satisfied | M13/M15, commands, results and final candidate identity |
| G10 Reproducible delivery | Actual local launch, measured relevant resource/recovery findings, accurate docs and owner demo | M14–M16, actual launch and handoff evidence |
