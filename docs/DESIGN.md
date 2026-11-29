# PRONEXIA — Consolidated Product & System Design

Working Design Baseline 1.1 | 2026-11-28 | Product Planning CLOSED (D010 conditional approval)

This is the working baseline for accepted design intent. It is not source-code implementation evidence, final custom UI approval, a complete OpenAPI specification or peer-reviewed research. Earlier full canonical documents and exact acceptance-item wording could not be retrieved. IDs and requirements below summarize available decisions; new clarifications are labeled. V1.1 incorporates the six authorized audit findings as documentation amendments. Preserve original decisions if later recovered. Product implementation within the listed local P0 scope requires a current owner mission; this design file grants no independent authority.

## 1. Product definition and discovery (D003 V0.2)

PRONEXIA helps retailers ask: “If I change price, cost or assumed quantity sold, how do revenue, gross profit and stock change? Is a target achievable under the stated constraints?” Initial target is an independent IT/electronics retailer owner or manager. This is a hypothesis, not interview evidence. Independent decision intelligence; no POS, ERP, accounting, replenishment or automatic purchasing. User enters a product label optionally, manual business values and scenario assumptions; demo data is synthetic. Proposed TechNova B2C context (one branch plus online, THB, 20 SKUs / 6 categories / 30 days) is an illustrative dataset plan, not required MVP data or observed performance.

### Scope and priorities

| ID | Capability | Priority |
|---|---|---|
| F01 | Quick/manual/demo entry | P0 |
| F03 | Financial analysis | P0 |
| F04 | What-if simulation | P0 |
| F05 | Target feasibility | P0 |
| F06 | Baseline vs one scenario | P0 |
| F07 | Explain calculations, assumptions, limitations | P0 |
| F08 | Save, history, report, reuse, confirmed deletion | P0 |
| F02 / F09 / F10 / F11 / F12 / F14 | Product CRUD / inverse price / sensitivity / stress / CSV / report export | P1 deferred |
| F13 / F15 / F16 | Overview / actual outcome tracking / accounts and workspaces | P2 deferred |
| F17 / F18 / F19 | Forecast / multi-product optimization / POS integration | P3 deferred |

Seven P0 IDs correspond to eight user-facing capability labels when History and Report are described separately. Quick entry and what-if are workflows, not separate storage entities. No mandatory product catalog, dashboard, marketing page, settings or user account in the local MVP. No automatic forecasts, probability of success, net profit, cash flow, optimization, causal claims, or personalized AI recommendation. Public demo is a separate later gate: synthetic data only, no shared persistent writes without isolation. Cloud/customer multi-user access requires authentication and authorization first. Business model, willingness to pay and distribution not yet validated.

### Requirement traceability (V1.1; reconstructed mapping)

These local verification labels are new navigation aids, not recovered original acceptance IDs. All implementation checks are planned, not passed.

| P0 ID | Design source | Milestone | Verification / acceptance evidence |
|---|---|---|---|
| F01 | D003, D004 | M002 | manual/demo entry, explicit provenance, valid evaluation without DB |
| F03 | D002, D007 | M002 | exact revenue, COGS, gross profit, margin and unknown/zero cases |
| F04 | D002, D004 | M004 | change only selected assumptions; resolve discount; no forecast |
| F05 | D002, D010 | M005 | integer solver versus independent enumeration; missing bounds and negative targets |
| F06 | D002, D008 | M004 | compatible contexts, frozen baseline, exact delta, stale-response protection |
| F07 | D001, D004 | M002–M007 | show sources, formula, model version, assumptions and limitations |
| F08 | D006–D008 | M006–M007 | real DB save/replay/history; original snapshot/reuse/delete E2E |

See OPERATIONS.md sections 5 and 8 for milestone checks. This mapping does not promote deferred F02/F09–F19 to P0. Recover original acceptance wording if it becomes available; do not invent it.

### Product hypothesis and evidence

The tool should make pricing/gross-profit decisions correct, understandable and faster than an existing method. Alternatives include a well-prepared Excel sheet, POS reports and existing retail analytics/pricing products; novelty is not established. Early discovery with roughly 3–5 prospective users before expensive development; feedback after M002 and M004. M009 exploratory within-subject comparison: five target users, equivalent tasks, counterbalanced order, same units and information, no coaching on measured task. Record completion accuracy, time, errors, interpretation (feasibility ≠ forecast), repeat-use intent and real repeat task when available. Initial hypothesis: at least 4/5 complete the core task correctly without assistance within five minutes and understand the limitation. Compare paired times only with correctness considered; the threshold alone does not prove superiority. Small sample cannot establish market-wide effects. If no benefit, reconsider value proposition; if no real problem, pivot/stop. Learning/portfolio development may continue with business validity labeled UNKNOWN.

## 2. Domain design (D001 V0.3)

| Object | Meaning | Persistence in MVP |
|---|---|---|
| Product | Optional label/identity | No separate table |
| BusinessSnapshot | Baseline business context | Embedded |
| Scenario | Hypothetical alternative | Embedded |
| EvaluationInput | Resolved input used by engine | Embedded |
| EvaluationResult | Calculated values, limitations, statuses | Embedded |
| ExperimentRun | User-authorized saved analysis record | One table |

Business / Decision / Evidence responsibility groups are conceptual, not mandatory DDD framework. Money, quantity and horizon are value concepts. Baseline can be absent for single-case analysis; freeze baseline during comparison unless explicitly changed. Scenario overrides are hypothetical, never update real stock or source records. Separate objective (desired outcome), target (numeric threshold), constraint (admissible condition). Use consistent currency, tax basis, product scope and horizon across comparison. Historical sales cannot be limited using current stock. Actual outcomes not tracked in MVP.

Provenance must be meaningful per decision-critical field: origin MANUAL or DEMO (CSV later); evidence basis REPORTED_OBSERVATION, ASSUMPTION or SYNTHETIC; derivation SOURCE or CALCULATED; validity VALID/MISSING/INVALID and freshness date or UNKNOWN. Manual input is not independently verified evidence. Provenance may be compactly represented by field-path metadata; exact runtime structure is OPEN before relevant slice. Derived values should retain source relationships, model version, and limitations. Unknown is not zero; missing optional target is no constraint. Validation status does not prove real-world truth.

## 3. Mathematical design (D002 V0.2 + D010 amendments)

For a single product and consistent horizon/tax basis, p = net unit selling price (THB/unit), c = net unit cost of goods (THB/unit), q = units sold (nonnegative integer), s = compatible available stock (nonnegative integer or unknown). Prices/costs nonnegative, profit may be negative. Use consistent tax-exclusive basis as in examples; user prepares net values; no VAT/tax engine. Do not confuse historical COGS with future replacement cost.

- Revenue R = p × q; COGS C = c × q; gross profit G = R − C = (p − c) × q. Gross profit is not net profit, contribution margin or cash flow.
- Gross margin = G/R when R > 0, otherwise null with reason. May be less than −100%; do not clamp. Display percent by multiplying ratio by 100.
- Remaining stock = s − q only if stock and sales are compatible. For assumed sales, q > s when s is known is invalid, not silently clipped. For historical sales, current stock must not constrain past quantity; remaining stock unknown unless compatible stock context exists.
- Unknown c blocks C and G when q > 0; D010 critical amendment: when q = 0, C = G = 0 under unit-cost model even if c unknown. Revenue 0 still gives undefined margin. No assumed demand response or price elasticity; sales quantity is an assumption/reported observation, not predicted demand.
- Comparison: absolute delta B − A, relative delta (B − A)/A only if A > 0. The backend reports the margin delta as the exact ratio 100 × (GM_B − GM_A) in percentage points. The UI displays this ratio directly. The synthetic baseline 7/20 and scenario 5/18 give −65/9 percentage points. Require compatible contexts. Do not infer causality.

### Feasibility solver

Given optional minimum revenue T_R and minimum gross profit T_G, find integer q satisfying q ≥ 0, q ≤ s if compatible stock known, p q ≥ T_R if selected, and (p − c)q ≥ T_G if selected. A loss cap L ≥ 0 maps to T_G = −L; omitted target is null, not 0. No target selected → NOT_EVALUATED, not saveable. Distinguish fixed assumed-quantity evaluation from existence of some feasible quantity. For each inequality a q ≥ b: if a > 0, lower bound ceil(b/a); if a < 0, upper bound floor(b/a); if a = 0, all q satisfy iff b ≤ 0, otherwise empty. Intersect bounds with q ≥ 0 and known stock; empty if lower > upper. Signed floor/ceil must not use truncation toward zero directly. With known stock and unit cost, maximum gross profit over [0,s] is max(0,(p−c)s). When stock is zero, the maximum is zero even if cost is unknown. With a profit target and a known maximum, shortfall is max(0,T_G−maxGP). Null means the maximum or shortfall is unavailable. If selected cost/stock is unknown, give known partial bounds; proven contradiction → INFEASIBLE even if other inputs unknown. Without known stock, no unconditional stock-feasibility claim. D010 distinguishes finite, UNBOUNDED, UNKNOWN and EMPTY; exact discriminated wire structure remains open before M005. A mathematical bound exceeding input quantity cap is not proof of business impossibility. No claim of achievable demand.

Evaluation completeness and feasibility are separate from demand evidence. `NOT_EVALUATED` means no target was selected. A meaningful evaluated target with unresolved cost or applicable stock reports `PARTIAL` unless there is a proven contradiction. Explicit `NOT_APPLICABLE` stock permits a genuinely unbounded mathematical range. Legacy inputs with numeric stock imply applicable stock. Legacy null stock means unknown. Invalid/technical errors are separate. Return reasons for unavailable metrics. A partial or infeasible meaningful valid result is saveable. Inverse pricing, sensitivity, stress tests and assumed-demand fulfillment model deferred. No ML or Monte Carlo required.

### Mathematical acceptance cases (V1.1; planned implementation tests)

| Case | Expected behavior |
|---|---|
| Unknown c, q=0 | COGS=0, gross profit=0, revenue=0, gross margin undefined; unit cost remains unknown |
| Unknown c, q>0 | COGS and gross profit unknown; revenue still calculated |
| Unknown stock | no unconditional stock-feasibility claim; distinguish unknown from unbounded known-constraint interval |
| Loss cap L=5000 THB, p=10000, c=10500, s=20, revenue target 80000 | gross-profit target -5000; feasible q in [8,10] |
| Same loss cap, revenue target 120000 | INFEASIBLE |
| p=10000, c=10500, s=10 | maximum gross profit is 0 at q=0, not -5000 |
| p=1, c=3, q=1 | gross margin -200%; no clamp |
| Both targets omitted | NOT_EVALUATED; not saveable |
| p=0, positive revenue target | INFEASIBLE even if cost/stock unknown |
| Unit profit 1 satang, target 10^21 satang (illustrative proposed bound), stock unknown | known lower bound 10^21 units; integer string, no unconditional feasibility or business-impossibility claim from software cap |
| Known finite stock, lower bound exceeds stock | INFEASIBLE |
| Historical sales > current stock | do not reject solely for current stock; remaining stock needs compatible context |

A known-constraint interval is not a claim that all unknown constraints are satisfied. Final discriminated bound schema, target cap, horizon bounds, exact ratio normalization/equality (including canonical zero and denominator positivity) remain OPEN; settle before affected validators/engine. Do not substitute a newly invented limit for owner-approved policy. These examples are expected behavior, not application test results.

Model 1.1.0 retains schema version 1 and adds exact COGS relative change, maximum gross profit, shortfall and the meaningful partial state. Reports read archived model 1.0.0 snapshots with their original result values. Exact replays of existing historical save IDs return the original record. A fresh save must use the current model.

### Precision and representation

Use exact integer satang in BigInt internally, canonical signed decimal integer strings in JSON for money and derived quantity bounds; input quantity safe integer number (0..10^9 proposed). Unit price/cost cap proposed 10^12 satang (฿10^10), totals up to 10^21 satang and profit delta up to ±2×10^21. Target cap and horizon maximum still need explicit definition before validators; do not imply these are empirical retailer limits. Reject excess decimal precision, negative nonnegative fields, exponent notation, invalid string and overflow before evaluation. Discount b in integer basis points 0..10000; resolve P' = floor((P(10000−b)+5000)/10000) for P ≥ 0 in satang (half-up per unit, not invoice rounding). Direct price vs discount mutually exclusive; scenario discount anchored to baseline price. Preserve pricing intent and resolved price in snapshot. D010 exact ratio object {numerator: signed integer string, denominator: positive integer string}; undefined ratio null plus reason. Proposed signed display half-up to two percent decimal places, exact ratio retained. Do not use Number for exact money or derived bound; chart scaling only may use approximate numeric values with exact table/tooltip. Canonical normalization and ratio reduction/equality rules must be specified before shared schemas.

### Reference cases (synthetic, arithmetic verified for SSD in this package)

| Metric | Baseline | Scenario B | Delta |
|---|---:|---:|---:|
| Unit price THB | 2000 | 1800 | -200 (10% discount) |
| Unit COGS THB | 1300 | 1300 | 0 |
| Assumed sales | 100 | 120 | +20 |
| Stock available | 150 | 150 | 0 |
| Revenue THB | 200000 | 216000 | +16000 (+8%) |
| COGS THB | 130000 | 156000 | +26000 (+20%) |
| Gross profit THB | 70000 | 60000 | -10000 (-14.285714…%) |
| Gross margin | 35% | 27.777777…% | -7.222222… pp |
| Remaining stock | 50 | 30 | -20 |

At p=1800,c=1300, target G=70000 requires 140 units; with s=150, range [140,150], max G=75000. With s=100, infeasible (max G=50000). GPU example c=10500, s=20, targets R≥150000,G≥10000: p=12900 requires ≥12, p=11900 requires ≥13, p=10900 infeasible (max G=8000). If p=10000,c=10500, loss cap 5000 and R≥80000, range [8,10] (assuming s≥10); R≥120000 infeasible. These are calculations, not sales predictions.

## 4. UX and information architecture (D004 V0.2)

Two navigation areas: Decision Studio (วิเคราะห์และวางแผน) and Experiments (ประวัติการวิเคราะห์). Four functional views: SCR01 Analyze & Simulate, SCR02 Feasibility, SCR03 History, SCR04 Report Detail. Routes proposed `/` redirects to `/studio`; `/studio?mode=feasibility`; `/experiments`; `/experiments/[id]`. No extra page required for quick entry or comparison. Thai-primary UI, English technical identifiers. Question-first form labels, compact desktop input/result/summary layout only if space allows; mobile stack. Baseline freeze, explicit edit, single alternative. Explicit Evaluate and Save; no auto-evaluation on typing or automatic save. Transfer selected scenario into feasibility with p,c,s,horizon and visible suggested target (e.g. baseline profit); require user confirmation, never silently constrain. Loss cap entered as positive amount then signed target. Preserve shared draft on mode switch. Use result ranges, exact values, limitations and calculation details; no probability, fabricated time-series or recommendation. History newest first, loading/error/empty/not found, delete confirmation, reuse creates new draft using current model. Historical results display original snapshot, not silent recomputation. Save eligible valid complete/partial/infeasible meaningful evaluation; no stale, invalid, technical failure or target-free feasibility.

## 5. Visual direction and design system (D005 provisional, D008)

Approved direction only: modern, vibrant, compact analytical SaaS, rounded typography, black/white text, prominent key results, subdued secondary content, color by metric, limited buttons and useful information density. Relay/Metabase/Linear/Stripe/Attio references were inspiration; no exact reproduction claim. Selected green concept is visual only, not a source of functionality or numbers. Generated images sometimes changed layout or failed to reduce internal scale; D005 density HTML uses `.nav,.main{zoom:var(--ui-scale)}` (inspected this package). Do not use whole-workspace CSS zoom as design-system solution. Keep full viewport and separate spacing, typography, sizing and reflow. Final UI/brand logo/tagline not approved; no more image iteration needed before components.

| Role | Accent | Text / Surface candidate |
|---|---|---|
| Brand | #D8F675 Citron | #171D19 Graphite on Citron |
| Base | #F1F2EE Canvas | #275B3C Forest |
| Revenue | #3B82F6 | #1D4ED8 / #EAF4FF |
| Gross profit | #22C55E | #15803D / #ECFBE9 |
| Cost | #F59E0B | #B45309 / #FFF3E2 |
| Inventory | #8B5CF6 | #6D28D9 / #F3EDFF |
| Negative delta | semantic red | #B91C1C (tested on green tint) |

Candidate Plus Jakarta Sans + Anuphan, self-host if licensed and useful. Primary metric 30–34px, secondary 22–26, page heading 22–24, section 15–16, body 13–14, table 13, metadata 12; desktop controls 30–32, table rows 30–34, navigation 44–48, panel gap 8–12, spacing 4/8/12/16/24, radius 6–12. Touch controls target 44px; adapt rather than force fixed dimensions. Test actual typeface and density. Tailwind and shadcn/ui foundation; no wrapper for every component. Semantic tokens → UI primitives → domain components → features. CSS-first subtle motion, reduced-motion support. Charts with correct units, signed zero baseline, text/table equivalent, exact tooltip; no time series without data. Accessibility target WCAG 2.2 AA: normal contrast 4.5:1, large text/non-text 3:1 where applicable, pointer targets ≥24×24 CSS px subject to exceptions, keyboard/focus/labels/status, reflow at 320 CSS px, resize 200%, not color alone. Test 320/390/768/1024/1440/1920; tables may scroll within their container. Contrast checks in evidence section do not establish compliance. M003 foundation component review; M008 final UI acceptance.

### Semantic color roles (V1.1)

Separate brand, metric category, semantic status and interactive state tokens. A green profit-category tint does not mean improvement; a negative profit or decline must retain its explicit signed value and readable loss/decline text. Distinguish zero, unknown and invalid. Use a contrast-appropriate semantic foreground or indicator when needed, not color alone; cost increases are not automatically good or bad without context. Verify actual normal/hover/focus/disabled states in M003/M008. Exact token names and final UI remain provisional.

## 6. Data architecture (D006 V0.2)

PostgreSQL + Prisma chosen as learning/extension trade-off; SQLite would suffice for small local MVP. One business table `experiment_runs`; JSONB snapshots, schema validation at runtime. Domain objects do not imply separate tables. No product/customer/inventory tables, cache, warehouse or shared demo DB writes. Evaluate does not depend on DB; Save persists only explicit user intent.

| Column | Type and constraint |
|---|---|
| id | UUID primary key |
| save_request_id | UUID NOT NULL UNIQUE |
| title | VARCHAR(160), nullable |
| analysis_type | enum ANALYSIS / COMPARISON / FEASIBILITY, NOT NULL |
| input_snapshot | JSONB NOT NULL |
| result_snapshot | JSONB NOT NULL |
| model_version | VARCHAR(64), NOT NULL |
| schema_version | integer >0, NOT NULL |
| created_at | TIMESTAMPTZ NOT NULL; UTC, millisecond precision to match API cursor |

Primary key and unique constraint create indexes; additional index (created_at,id) for stable descending keyset pagination. No JSONB index without observed query need. Snapshot stores resolved input, pricing intent, context/horizon, provenance, result, statuses, reasons and limitations; comparison stores both cases. Version model independently from schema. Insert-only records except authorized permanent deletion; no PATCH/PUT. Read old schema by compatible parser or clearly report unsupported/corrupt data; never recalculate old output automatically. Reuse copies into new draft, not source modification. Proposed snapshot cap 64 KiB combined; verify actual serialized bytes and exact limit before implementation. No guarantee of immutable database against privileged local modification. Backup/restore before important business data, no use of real customer DB for tests.

### Snapshot integrity amendment (V1.1; before M006)

Both input_snapshot and result_snapshot must be non-null JSON objects validated against their version-specific runtime schema on write and read; distinguish SQL NULL, JSON null, arrays, scalars and malformed objects. A database NOT NULL constraint alone does not establish this invariant. Candidate supplementary PostgreSQL checks (review with actual Prisma migration; not executed or an authorization):

```sql
CHECK (jsonb_typeof(input_snapshot) = 'object')
CHECK (jsonb_typeof(result_snapshot) = 'object')
```

These checks do not validate nested structure or business semantics. Test rejection of SQL NULL, JSON null, scalar/array and invalid nested object, plus valid old/current snapshots and explicit unsupported/corrupt errors. Keep one business table; no migration changes authorized by this document.

## 7. Backend and shared API design (D007 V0.2 + D010)

NestJS modular monolith: DecisionsModule, ExperimentsModule, DatabaseModule; pure TypeScript SimulationEngine independent of NestJS/Prisma/network; functions for financials, pricing, comparison and feasibility. REST JSON under `/api/v1`, OpenAPI contract to be materialized during implementation. Shared runtime schemas in `packages/contracts` independent of frameworks. No duplicated financial formulas in frontend. Framework versions/validator candidate not yet installed or locked.

| Method / path | Success | DB behavior |
|---|---|---|
| POST /decisions/evaluate | 200 | no business read/write |
| POST /experiments | 201 created / 200 replay | atomic insert or read |
| GET /experiments | 200 | list summaries |
| GET /experiments/:id | 200 | original full snapshot |
| DELETE /experiments/:id | 204 | confirmed deletion |
| GET /health | 200 / 503 | backend + DB readiness; evaluation may remain usable if DB down |

Evaluate discriminated union by analysisType, not one all-optional DTO. Shared context currency THB, tax basis, horizon, product scope/optional label, provenance. ANALYSIS: direct unit price, cost nullable, sales quantity required, compatible stock nullable, quantity basis. COMPARISON: common context, baseline direct pricing, scenario direct or discount BPS, cost/quantity/stock per case. FEASIBILITY: resolved unit price, nullable cost/stock, nullable minimum revenue and signed minimum gross profit. No target = NOT_EVALUATED and not saveable. Envelope: analysisType, modelVersion, schemaVersion, inputSnapshot (normalized resolved values), resultSnapshot (typed result). Derived quantity bounds string; exact ratio object; unavailable fields null with reasons. Detailed full discriminated schemas, field provenance and bounds wire representations remain OPEN, not falsely presented as OpenAPI complete.

### Persistence protocol

Save request: saveRequestId, optional title, evaluation envelope. First check existing request by unique ID and compare normalized complete intent (including title, model/schema versions, input and result); same intent → 200 existing record, different → 409. Validate old replay under stored schema before current model check. New request: reject changed model, validate and recalculate from normalized input on server, compare with reviewed snapshot (client result is only evidence of what was displayed), atomically persist server output. Recalculate deterministic cheap engine, no token/cache/signature framework. Unique constraint handles concurrent insert; on unique conflict specifically for save_request_id, reread outside failed transaction and compare; if missing due to concurrent delete, do not falsely confirm. Preserve unknown outcome where commit state unknown. Idempotency only while original row exists; after permanent deletion no guarantee. A delayed retry after hard deletion may insert a new row with the old save_request_id because the unique key was removed. Do not describe this as exactly-once persistence. UI must not retry cancelled/deleted intents; serialize save/delete where possible and retain the disclosed residual race (including delayed in-flight requests or other tabs). Do not add a tombstone table by default. Before M006/M007 test concurrent duplicate, conflict, delete/retry and missing-row-after-conflict paths; never confirm an unverified row. If stronger deletion guarantees are required, seek a scoped design decision. Same intent retry same ID and frozen payload, no automatic new ID. Intentional new save uses new ID. Canonical equality independent of property order; exact normalization still to define. History default 20, max 100, cursor by (created_at,id) descending; validate opaque cursor, no sensitive data in URL. Concurrent changes may affect traversal; no snapshot-isolated browsing promised.

### Errors and validation

HTTP 200 for valid business outcome including INFEASIBLE/PARTIAL. 400 invalid transport/JSON; 403 access denied; 404 not found; 409 idempotency/model version/evaluation mismatch; 413 payload too large; 415 unsupported media type; 422 invalid business input; 500 internal error; 503 database unavailable. Stable error.code, details(field, reason), requestId; UI localizes messages. Reject unknown fields, malformed money, invalid nested/discriminated shape, absent required fields; null semantics explicit. Proposed 128 KiB HTTP limit before parsing, 64 KiB saved snapshot limit, align checks with actual serialization and gateway. No SQL/secrets/stack traces in client response. Exact status policy for malformed upstream/mutation outcome and deletion replay to be finalized when implementing.

### Local trust boundary (D010)

Browser → Next.js same-origin gateway on loopback → fixed NestJS loopback upstream → local PostgreSQL. Validate allowed Host and Origin at browser-facing boundary before forwarding; protect BOTH reads and writes, including history/report. Browser requests use custom header; reject cross-site/missing or null Origin on unsafe methods unless explicitly designed channel; same-origin GET may omit Origin, so use other checks including Host/custom header and no permissive CORS. Gateway strips caller-supplied internal headers, injects server-only credential, backend rejects business API bypass. Internal secret never sent to browser, not user auth. Explicit method/path allowlist and fixed upstream (no open proxy); body limit; no business-data cache. All services bind loopback; restrict DB roles and credentials. CORS alone insufficient. Local malicious programs that read secrets remain outside protection. D010 approved the local gateway direction; the specific GET handling, header stripping and route allowlist above are proposed implementation clarifications to review before implementation, not separately approved details. This is a design requirement, not a passed security test. Before any real important data, verify bypass/cross-origin/DNS rebinding defenses, safe logging, migration/restore. Public/private cloud require new isolation/auth gate.

## 8. Frontend architecture (D008 V0.2)

Next.js App Router + React/TypeScript, feature-based studio/experiments, app shell, reusable UI/data components, shared schemas and API client, exact formatters. Server Components for structure; Client Components where interactive. Native fetch + AbortController; validate HTTP status AND response schema, no-store private data, no business data URL params, same-origin gateway. Zod candidate, React Hook Form/Recharts only if needed, no Redux/Zustand/TanStack Query/Axios/animation framework by default. SVG/CSS simple charts may suffice. Do not store business data in browser storage by default.

State: draft + monotonically increasing revision; evaluation {requestId,revision,envelope}; pending evaluation {requestId,revision}; save discriminated union IDLE/SAVING/OUTCOME_UNKNOWN/SAVED/FAILED; UI-only state separate. Local reducer for workflow, simple state for panels. Derive stale/canSave; every meaningful input/provenance/horizon/mode change invalidates old result, UI-only interaction does not. Accept only active latest request ID AND matching current revision; cancellation not sufficient. Failed evaluation keeps draft and prevents save of invalid/old result. Save freezes intent, locks relevant edits while sending, handles timeout/ambiguous response as unknown, allows retry same ID. Do not create duplicate intent automatically. Warn before leaving dirty draft/unknown save; reload/close may lose draft and save intent, warnings not guaranteed, check history before intentional new save; no guarantee across session or deletion. Recovery feature deferred. Preserve shared mode input, never display result of wrong mode. API success confirmed before saved UI. History refresh after save/delete. Reuse original input via new draft. Exact formatting directly from integer string/BigInt, preserve zero/unknown/undefined distinction; no floating calculation of business outcome; frontend parsing validates exact satang/BPS, reject excess precision. Chart coordinates may approximate, exact values in tables/tooltip.

## 9. Integrated decisions, remaining gates (D010 approved with conditions)

| ID | Accepted direction | Close before |
|---|---|---|
| C01 | Exact ratio numerator/positive denominator strings | M002/M004 shared schemas; reduction/equality + signed display rounding |
| C02 | Derived quantity bounds integer strings | M005 finite/unknown/unbounded/empty union |
| C03 | Missing data policy incl q=0 gross profit/COGS zero, no false feasibility | M002/M005 explicit tests |
| C04 | Field-level provenance dimensions | Relevant slice runtime schema |
| C05 | Save replay, immutable snapshot, disclosed recovery limits | M006 concurrency and UI test |
| C06 | Loopback fixed gateway and internal credential, read/write protection | Implement alongside endpoints; verify before any sensitive use |
| C07 | UTC ms, stable cursor, versioned snapshots, limits | M006 migration + integration |

Custom design system and visual polish remain deferred; the local MVP still requires a usable responsive interface. Do not add D011; resolve material implementation details in the affected slice and record their decisions. Full OpenAPI, real persistence/security integration, final UI review, benchmark and user evidence are not established until measured. The owner accepted V1.1 as the working design baseline for local P0 delivery; this does not itself authorize implementation. Exact original D001–D005 source wording remains unavailable. The inspected workspace has partial manifests/contracts/engine/schema scaffolding; the frontend and API workflows, migrations/persistence, and end-to-end acceptance are incomplete. Database connectivity and isolation are unverified. Planning closure does not mean technical readiness, real-user value or product acceptance.

## 10. Evidence and source register

Primary source: owner approvals and D006–D010 detailed conversation, 2026-11-28 local time; recovered D001–D005 decisions from available conversation continuity and project-context retrieval. Exact original D001–D005 canonical documents and complete acceptance-ID wording were unavailable; no source citations or test logs were fabricated. Earlier assistant reports are not independent verification. Source search yielded no relevant canonical files; this is a limitation, not proof they do not exist. Existing HTML visual prototype inspected only for CSS zoom; no application behavior rerun. No external literature review undertaken for this consolidation.

| Evidence | Status / interpretation |
|---|---|
| SSD arithmetic (R,C,G, margins/deltas, required quantity) | VERIFIED this package via Python Fraction and integer arithmetic; exact G ratio 5/18, delta -13/180; synthetic |
| Six opaque color pairs | VERIFIED calculation this package: graphite/citron 14.1565; blue/tint 6.0260; green/tint 4.6674; amber/tint 4.5841; violet/tint 6.2146; red/green tint 6.0209; normal text pair threshold 4.5, no full UI claim |
| CSS zoom in D005 Density Studio | VERIFIED by inspection of existing HTML, no browser rendering this package |
| D007 reported 395,847 feasibility cases, 81,403 discount cases, 8,040 signed division pairs; D008 reported 20,400 ratio cases, 7 formatting examples | REPORTED, no raw logs recovered/reproduced; not release evidence |
| Prior D005 screenshots/browser checks, D002 exhaustive reference runs | REPORTED, no fresh runtime test; images not authoritative |
| Canonical local workspace; Node 24.15.0, npm 11.12.1 and Git 2.55.0 observed; package manifests, shared contracts/tests, deterministic engine/tests and Prisma schema present | VERIFIED by local inspection on 2026-11-28; no root lockfile or installed dependencies; app workflows, database connectivity/isolation, builds/tests, security, recovery, performance, final UI and user benefit remain UNKNOWN |

Technical reading references for later implementation (not sources newly reviewed in this package): official Next.js and React docs, NestJS docs, Prisma docs, PostgreSQL docs, npm workspaces/ci docs, GitHub Actions security docs, W3C WCAG 2.2, HTTP semantics RFC 9110, OWASP CSRF prevention guidance. Check current official versions when choosing dependencies or implementing security. This is a project technical planning report, not published academic research or peer-reviewed study.

### Evidence reproducibility amendment (V1.1)

Historical test counts above remain REPORTED. Do not reconstruct missing logs as if original. At the affected milestone retain test source, deterministic fixtures and seed, independent oracle, command, versions/commit (when available), environment, sample count, failures and limitations. Preserve negative results and exact evidence paths; rerun only when relevant. A passing reference calculation is not an integration or user test. The V1.1 revision rechecks the SSD and GPU/loss-cap reference examples and six contrast pairs with integer/Fraction and sRGB calculations; see [the evidence checks in OPERATIONS](OPERATIONS.md#5-testing-and-ci-gates). No application tests were run in the foundation publication mission.

### Revision record

2026-11-28 — V1.1: owner authorized documentation-only amendment after V1.0 audit. F01–F08 traceability, explicit mathematical cases, JSON object invariant, delayed retry limitation, semantic colors and evidence retention added. Original scope, architecture, approval state and historical M001.01 next action preserved. Full D001–D005 sources and raw historic logs unavailable.

2026-11-28 — Delivery mission: V1.1 accepted as the local P0 working design; no business formulas or P0 scope changed. Local inspection confirmed partial manifests, contract/engine tests and Prisma schema, while frontend/API workflows and database integration remained incomplete. Application test/build evidence remains unestablished. Implementation requires current authorization.
