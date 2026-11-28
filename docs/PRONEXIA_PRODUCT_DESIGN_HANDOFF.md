# PRONEXIA — Consolidated Product Design & Delivery Handoff

**Baseline:** Owner-approved design direction and delegated planning decisions, 2026-11-28 (Asia/Bangkok)  
**Delivery target:** Friday, 2026-12-04 — usable, verified local P0 core website (planning target, not a promise)  
**Canonical repository:** https://github.com/PoohxzycChonlasit/PRONEXIA  
**Document purpose:** Readable product/design handoff for ChatGPT, Codex and other authorized contributors. This is not an `AGENTS.md` replacement, a standing execution grant, a new governance system, or proof of implementation.

## 0. Read this first

- Product planning and AI foundation are closed. Do not restart either. The owner delegated routine design/architecture decisions across all 15 original checklist phases and requested delivery rather than serial A/B/C approvals.
- Preserve all approved designs, existing implementation, verified contracts, tests, unrelated changes and active work. Recover the actual canonical local checkout before action. Remote evidence is not proof of local parity.
- The 163-item checklist is the original long-term product roadmap. It is NOT 163 independent missions, and its full future-state scope is NOT the Friday release scope.
- **Local P0 remains F01/F03–F08.** No mandatory catalog CRUD, accounts, external API, POS, forecasting, multi-tenant deployment, or optimization for this release. Approved future-state designs do not promote deferred capabilities.
- The owner authorized choosing recommended design directions, not unlimited repository/database/Git/deployment operations. Follow the latest explicit execution grant and `AGENTS.md`. Reading this document does not authorize editing, installing, deleting, testing, migrating, staging, committing, pushing, opening PRs, merging or deployment. A separate bounded execution mission may grant these operations explicitly.
- Keep one Git writer and one heavy workload at a time. No paid services, system-wide installs, destructive database actions, real sensitive business data or public exposure without applicable approval.
- Treat this as a conversation-derived handoff to reconcile into **existing** `docs/DESIGN.md`, `docs/START_HERE.md`, `docs/OPERATIONS.md`, and `README.md` when documentation edits are authorized. Do not introduce parallel permanent design/status systems or overwrite canonical documents wholesale. Resolve contradictions explicitly; preserve historical evidence and limitations.

### Evidence vocabulary

`VERIFIED` = directly inspected evidence; `REPORTED` = prior claim without fresh execution evidence; `INFERENCE` = reasoned conclusion; `UNKNOWN` = evidence missing; `FALSIFIED` / `SUPERSEDED` = rejected or replaced claim. Keep `DESIGN APPROVED`, `IMPLEMENTED`, `TESTED`, `REVIEWED`, `COMMITTED`, `PUSHED`, `MERGED`, `PRODUCT ACCEPTED`, and `DEPLOYED` separate.

| Measure | State at handoff |
|---|---|
| Original Master Product Checklist text | 163/163 recovered from owner-supplied original; 15 phases |
| Phase 05 conceptual direction | 14/14 resolved through explicit approvals and delegated recommended choices; not production-ready screens |
| Phase 01–05 formal counter | 35/49 as previously reported (05 counter still 0 in that old tally); 35/163 = 21.5% reported baseline, not current verified acceptance |
| Phase 06–15 | All 114 original items have a recommended direction below; implementation/verification not implied |
| DS02 exact criteria | 9/16 original texts recovered; AC10–AC16 UNKNOWN; do not reconstruct missing original wording |
| Product acceptance | UNKNOWN; Friday core scope must pass actual acceptance |

The previous progress value 35/49 includes 7+8+9+11 reported approvals; exact item-level reconciliation remains open, especially keyboard/contrast verification. Do not mark every checkbox complete merely because its direction is chosen. No repo update, execution, build or test was performed while creating this handoff.

## 1. Product identity, value and release scope

**PRONEXIA — Retail Decision Intelligence & Simulation** (initial target segment: Fashion & Apparel Retail). Serve owners/managers/merchandisers making pricing, promotion, gross-profit and feasibility decisions; also support learning by students and other interested users through accessible tools.

- Positioning: Fashion Retail Intelligence & Decision Science, not general-purpose inventory ERP. "Understand. Simulate. Decide." / "Professional tools. Open to everyone." Thai-primary interface; English technical labels where helpful. Long-term goal: sustainable free public access, subject to security, rights, cost and operational gates. Do not promise unlimited free hosting or imply the service is live today.
- Product value hypothesis: understandable, mathematically correct decisions with fewer errors and less effort than existing methods (including spreadsheets). This is unvalidated, not a claim of market advantage. Approved discovery/validation in canonical DESIGN.md remains applicable.
- Design principles: Beautiful, Easy to use, Intelligent, Secure, Efficient, Maintainable, Scalable, Accessible. Prefer inspectable deterministic models, evidence and usable outputs over complexity or speculative AI.
- Financial analysis is gross profit, not net profit, accounting, POS, cash flow, or demand forecasting. Manual inputs are not independently verified observations. Synthetic data validates behavior, not business value.

| Capability IDs | Scope |
|---|---|
| F01 | P0 manual/demo entry |
| F03 | P0 financial analysis |
| F04 | P0 what-if simulation |
| F05 | P0 target feasibility |
| F06 | P0 baseline versus one scenario |
| F07 | P0 formulas, assumptions, limitations and explainability |
| F08 | P0 explicit save, history, report, reuse and confirmed deletion |
| F02/F09/F10/F11/F12/F14 | P1 deferred: product CRUD, inverse pricing, sensitivity, stress, CSV, report export |
| F13/F15/F16 | P2 deferred: overview, actual outcome tracking, accounts/workspaces |
| F17/F18/F19 | P3 deferred: forecast, multi-product optimization, POS integration (not approved to implement) |

Local P0 opens directly into Decision Lab with Reports accessible. A public-facing Landing Page, authentication, onboarding, business overview, Products, Records, Analytics, Market, import, settings and console are future-state unless separately authorized for implementation. Do not show working navigation controls to unavailable capabilities as if they work. If owner later requests a broader Friday scope, reconcile priority and acceptance explicitly rather than silently upgrading deferred features.

## 2. Design system and interaction contract

Approved direction: DS01 (lean, contract-driven; full original wording not recovered), DS02 A — Lean Data-first & Safety-driven Components; Graphite & Citron, hybrid appearance, Thai-primary UI, reuse-first. Existing approved feature designs are preserved, not reopened. The choices below are concept-level, not pixel-perfect Figma specs or a tested frontend.

| Role | Color |
|---|---|
| Graphite | `#171D19` |
| Citron | `#D8F675` |
| Canvas | `#F1F2EE` |
| Forest | `#275B3C` |
| Revenue | `#3B82F6` |
| Gross profit metric | `#22C55E` |
| Cost | `#F59E0B` |
| Inventory | `#8B5CF6` |
| Negative/decline | `#B91C1C` |
| Unknown/neutral | `#64748B` |

Metric color is not semantic status. A cost increase is not automatically bad, and a positive revenue change is not proof of profit improvement. Use labels, signs, reasons and contrast, not color alone. Candidate typefaces: Plus Jakarta Sans + Anuphan; verify availability, Thai support, rights and performance before adopting. Use existing approved logo/assets when available; do not treat the illustrative P icon as final branding. Exact DS01/visual acceptance details not fully recovered. Proposed dimensions (not tested): expanded sidebar 216–232 px, collapsed 56–64 px, header 48–56 px, workspace padding 16–24 px, component gaps 8–16 px. Review at 320/390/768/1024/1440/1920 px; layout adapts, never page-wide CSS zoom. Aim at WCAG 2.2 AA, including keyboard operation, labels, focus visibility/return, non-color indicators, status messages, reduced motion, local table scrolling and accessible chart equivalents. Actual compliance requires testing.

### DS02 reusable foundations

- Six qualities: Accuracy, Consistency, Responsiveness, Recoverability, Accessibility, Maintainability.
- Foundations (tokens/fonts/spacing), controls (buttons/forms/inputs), navigation (header/sidebar/tabs), data display (KPI/table/chart), interaction (dialog/feedback/recovery), data exchange (upload/import/export). Develop with real features; extract shared components on demonstrated reuse. No custom widget system or heavyweight grid/chart library without evidence.
- Native tables first; numeric money sorting, stable ordering with ID tie-break, explicit missing-value placement, bounded pagination; filters/KPIs/charts/export use the same selected result set, not only the visible page. Prefer native table semantics and accessible sort labels. Export scope explicit (all permitted/filtered/selected); CSV export is deferred functionality, not a new P0 requirement.
- Time series, comparison, scenario and feasibility charts use shared results. Preserve zero, missing, negative values and units; accessible data table/text alternatives. No fabricated history, false trend or continuous line implying predicted sales. Advanced heatmaps/scatter/waterfall/custom chart builders deferred unless useful.
- Scoped data context: workspace permission, currency, tax basis, SKU, source, date range and timezone as appropriate. Historical filters do not automatically become scenario horizon/quantity or modify immutable reports. Use safe UI-only routing state; do not encode sensitive business data in URLs or browser persistence contrary to P0 contracts. Avoid a global filter that silently mutates every feature.
- Mutations identify target and impact. Explicit confirmation before destructive actions or overwriting a dirty draft. Cancel has no writes. Show success only on confirmed response. Unknown result retains frozen intent and same request ID; resolve/retry safely, never generate a fresh write automatically. Suppress stale response effects and ensure current input remains evaluable. Do not create a universal state machine/harness.
- Import pattern: Upload → Map → Validate → Preview → Confirm → Result. Keep validated rows separate from committed rows, preserve SKU leading zeros/missing/unit/tax context, prevent duplicate writes, address CSV formula injection on exports. Transaction/partial-import policy belongs to future data architecture. No arbitrary silent coercion.
- Loading, empty workspace, no matching records, missing values, invalid inputs, partial results, rejected mutations, unknown outcomes and expired session have distinct UX. No fake zero values or success. Bounded rendering and measured profiling before caching or virtualization.

### Original DS02 acceptance criteria (verbatim recovered)

| ID | Original text |
|---|---|
| DS02-AC01 | Sort จำนวนเงินตามค่าจริง ไม่ใช่ตามตัวอักษร |
| DS02-AC02 | ตัวกรอง ตาราง KPI และ Export สอดคล้องตามขอบเขตที่เลือก |
| DS02-AC03 | ค่าศูนย์ Missing และผลขาดทุนแสดงอย่างถูกต้อง |
| DS02-AC04 | กราฟและตารางใช้ผลคำนวณเดียวกัน |
| DS02-AC05 | ผลตอบกลับเก่าไม่ทับข้อมูลใหม่ |
| DS02-AC06 | ไม่บันทึกผลวิเคราะห์ที่หมดสถานะปัจจุบัน |
| DS02-AC07 | Retry ไม่ทำให้บันทึกข้อมูลซ้ำ |
| DS02-AC08 | ไม่แสดง Success ก่อนมีหลักฐานยืนยัน |
| DS02-AC09 | ยกเลิกการลบแล้วข้อมูลไม่เปลี่ยนแปลง |

AC10–AC13: Accessibility & responsive, exact texts missing. AC14–AC16: Engineering quality, exact texts missing. Use existing UX severity S0–S3; do not invent original criteria or a second testing harness. Test applicable requirements within authorized feature tests. The separate DS02 specimen (8 filtered products, 359 units, 7/8 known costs; hoodie ฿990/64 units) is not the same dataset as the later integrated four-product specimen. Do not merge the fixtures silently.

## 3. Final website design — all 14 original Phase 05 items

| ID | Original checklist item | Selected direction and required behavior |
|---|---|---|
| 05.01 | Landing page | Refined Product-first Editorial with Optional Interactive Demo: Graphite/Citron hero, clear Thai value proposition, Product Preview, product/about sections, demo CTA, factual limitations, footer. Static-first, no autoplay/particles/WebGL; optional example only on demand. Public release future-state. |
| 05.02 | Login / Register / Recovery | Adaptive Focused Authentication: split desktop, centered focused mobile; login, register, verify email, forgot/reset, expired/invalid/used link, generic non-enumerating feedback, guest demo. Email/password is a design specimen, not final auth method. No real credentials in prototypes. |
| 05.03 | Workspace onboarding | Minimal Workspace Setup with Contextual First Value. Explicit workspace creation, minimum name/context, THB and Asia/Bangkok specimen, optional business info later, demo/manual entry. Existing authorized user resumes workspace; unknown permission does not create another workspace. Unknown creation outcome preserves intent. |
| 05.04 | Business dashboard | Lean Decision-oriented Business Overview: shared Analytics results, data coverage, contextual actions and recent reports. No duplicate financial engine, health score, custom widgets or automatic recommendations. Reassess separate route vs Analytics Overview if no user benefit. |
| 05.05 | Product catalog & product editor | Adaptive Visual Catalog (compact grid + primary table) with Adaptive Product Editor and Financial Preview. Search/filter/sort same result set. Side panel when room permits, full-page mobile. Stable ID, SKU validation, current price/cost, missing vs zero, safe save/discard, image fallback. Stock read-only in editor proposal; archive preserves history. SKU mutation and variants policies deferred. |
| 05.06 | Product intelligence detail | Unified Product Intelligence Detail: current commercial values, historical sales/GP, comparable market evidence and explicit Decision Lab handoff. No invented product score, demand forecast or duplicate engine. |
| 05.07 | Inventory & sales analytics | Evidence-driven Inventory & Sales Workbench within Analytics. Current stock snapshot separated from historical sales; no turnover/stock days without adequate history. Retain Records table and day-grouped timeline. |
| 05.08 | Market & pricing intelligence | Preserve Evidence-driven Market Workspace: observed asking prices, comparable attributes, source/date/channel, eligible/excluded evidence, range/median, manual benchmark and explicit reference selection. No scraping/API/demand prediction; distinguish asking price vs realized sale. |
| 05.09 | Decision Lab & optimization | Preserve Split Decision Workspace: Analysis, Comparison, Feasibility; input/result split desktop, stacked mobile; explicit Evaluate, current result only, save immutable valid snapshot. Constrained optimization is a deferred concept, not P0. |
| 05.10 | Reports & history | Preserve Refined Adaptive Master-detail Workspace: bounded searchable/filterable history, selected report, Results/Inputs/Context; compact/mobile single panel, immutable snapshots, reuse inputs into new draft, confirmation before delete. No simulated profit in historical analytics totals. |
| 05.11 | Data import wizard | Validate-first Import Wizard (DS02 pattern); preview rows, duplicates, missing/invalid values; explicit confirmation and committed results only. Full CSV functionality deferred. |
| 05.12 | Account & workspace settings | Scoped Account & Workspace Settings: Profile, Security, Workspace, Preferences, Data & Privacy. Permissions scoped; currency/timezone changes must not rewrite historical facts. Future-state. |
| 05.13 | Admin & developer console | Minimal Operations Console: measured health, request diagnostics, resource usage, import/migration status, audit/incidents. Existing native tools first; web console optional if justified. No secrets/customer data in diagnostics. Future-state. |
| 05.14 | Interactive prototype review | Integrated Design Review & Final Consolidation: approved navigation, scoped data, safe draft handoffs, Thai-primary experience. Concept review complete in direction only; no full browser/runtime/real-user acceptance. |

### Navigation and responsive layout

Future-state entry: Landing → guest synthetic demo OR authentication → new user minimal onboarding / existing authorized workspace. Guest demo does not gain access to persisted private data, cannot silently create a workspace, and has no shared persistent writes. Public paths require separate release authorization. Future-state shell: optional Business Overview entry, Products, Records, Analytics, Market, Decision Lab, Reports; Import/Settings/authorized Operations are contextual secondary entries, not all primary sidebar items. Existing six-page design preserved. Local P0: Decision Lab + Reports, directly available, no auth/onboarding dependency.

- Use Adaptive Sidebar & Flexible Workspace; expanded/collapsed desktop, mobile menu and full-width content. Avoid duplicate navigation systems. Business Overview can be a composition over Analytics, not a second computation pipeline. Do not claim final production navigation until actual scope is reconciled.
- Products: table default, visual grid secondary; stable search/filter/sort; product detail/editor retain selection and source context. Images are optional and independent from financial validity. Editor should preview unit economics; price/cost edits do not alter past Records or Reports. No bulk editing or rich media management without need.
- Records: primary table, secondary day-grouped timeline with collapse and explicit full-filtered-day totals vs visible page. Stable chronological order (event timestamp + ID); unknown timestamp not fabricated as midnight. Current stock cannot constrain historical sales. Return/refund/correction policies and actual event persistence are future architecture, not established in the prototype.
- Analytics: Overview default, Data Workbench secondary, shared scope and result set; grouping by product/date and drill-down to underlying records. Show cost coverage and unknown total profit; no imputation of missing costs or averaging row margins. Inventory view reuses this workspace, not a separate analytics engine.
- Market: eligible comparisons based on relevant attributes, unit/currency/tax/shipping/condition/date; visible exclusion reasons and missing evidence. No price-only outlier exclusion rule. No median for empty eligible set; preserve exact rational median for even counts (including possible half-satang) until user chooses valid monetary assumption. Reference median is not an optimum/fair price. Manual observation source only; rights gate before other sources.
- Decision Lab: single shared backend financial engine; all evaluation modes use runtime contracts and explicit assumptions. Input changes invalidate prior result and save eligibility; old response cannot overwrite newer draft. Display reason for unknown or infeasible. No auto-evaluation/save, no automatic assumed demand. Confirm compatible stock constraints/horizon where needed. Preserve approved local P0 entry.
- Reports: bounded keyset history, original snapshot read-only, clear scope independent of historical filter. Reuse copies inputs into a new draft, not original result; explicit evaluation and new save. Confirm dirty-draft replacement and delete target. No auto-save on reuse. Retain model/schema version and provenance; version validation on read/write.

### Safe cross-feature handoff

Products / historical Analytics / Market → explicit selected reference → Decision Lab draft → explicit evaluate → explicit save → Reports → reuse inputs. Historical observation is evidence, not future sales quantity. Market median selection sets a reference and optionally a valid user-chosen price; quantity/horizon remain unset unless explicitly supplied. Do not apply incompatible stock automatically. User override must distinguish original reference from overridden assumption; retain provenance chain when reusing reports. If a draft already exists with unsaved changes, offer cancel or explicit replace; cancel does not mutate anything. Reports remain immutable snapshots even when Product Master changes. Failed/unknown operations preserve intent and do not claim success.

## 4. Mathematical and data invariants (P0)

Use canonical DESIGN.md and actual versioned shared schemas as the contract authority, reconciling approved updates rather than deriving rules from visual mockups. Backend deterministic engine computes authoritative results; frontend does not duplicate business formulas. All monetary arithmetic uses BigInt satang, integer strings on wire and exact ratios. Parse decimal THB into integer satang without floating-point rounding. Format exact ratios deliberately; margin delta is percentage points, not raw ratio. Preserve precise context, provenance and model/schema versions.

For consistent product, horizon and tax-exclusive THB basis:

```
p = net selling price per unit (satang, integer >= 0)
c = net unit COGS (satang, integer >= 0, or missing)
q = assumed/reported units (integer >= 0)
s = compatible available stock (integer >= 0, or unknown)
R = p*q
C = c*q
G = R-C = (p-c)*q
GM = G/R if R>0 and G known; otherwise undefined with reason
remaining = s-q only if stock/sales contexts compatible
```

- Missing cost with q>0 → C/G unknown, R known; q=0 → C=G=R=0, margin undefined, cost still missing. Zero price/cost valid. Negative profit valid; do not clamp even if margin below −100%. Historical sales are not capped by current stock. A fixed hypothetical quantity exceeding compatible stock is invalid, not silently reduced.
- Comparison B−A; relative change only when baseline >0; margin difference in pp = 100*(GM_B−GM_A). Baseline frozen, contexts compatible, changes explicit. Discount intent uses integer basis points and approved half-up per-unit resolution; reject invalid/blank/excess-precision inputs rather than silently coerce.
- Feasibility: find integer q>=0, q<=s if known compatible; p*q>=T_R if selected; (p−c)*q>=T_G if selected. Omitted target is not zero; signed profit target supported. For a*q>=b: positive a gives ceil(b/a) lower bound, negative a gives floor(b/a) upper bound, zero a gives all q iff b<=0 else empty. Intersect bounds, preserve unknown/partial and proven contradiction. No targets → NOT_EVALUATED, not saveable. Respect exact signed floor/ceil; do not infer business impossibility merely from implementation caps. Known finite stock maximum GP=max(0,(p−c)*s), not always sell all. Distinguish finite, unbounded, unknown, empty, invalid, partial/complete and technical failure. A meaningful valid partial/infeasible result may be saved according to existing contract.
- Provenance per critical field: source origin (MANUAL/DEMO; CSV later), evidence basis (REPORTED_OBSERVATION/ASSUMPTION/SYNTHETIC), derivation, validity/freshness, source relationships, model/schema version and limitations. Exact contract fields follow canonical schema. Never turn a label into evidence or synthesize demand.
- For aggregation: sum exact revenue/COGS/profit then calculate ratio. Missing contributing costs make total profit unknown, but known-cost subset can be displayed with coverage and explicit denominator. No records ≠ known zero. No unconditional profitability, causality or inventory turnover inference.

### Independent reference fixtures (synthetic; not customer data)

All following values are THB ex-VAT, not production observations. Convert to satang in tests.

| SKU | Product | Price | Unit cost | Current stock |
|---|---|---:|---:|---:|
| HD-001 | Classic Hoodie | 2000 | 1300 | 150 |
| TS-003 | Clearance Tee | 190 | 250 | 15 |
| PL-001 | Cotton Polo | 690 | Missing | 45 |
| DN-001 | Denim Jeans | 1290 | 650 | 82 |

Current stock total 292 units; known costs 3/4 products. Current Hoodie unit GP 700, GM 35%. Tee GP −60, GM −31.578947…%. Polo GP unknown; explicit zero cost changes GP to 690 and GM to 100%. Jeans GP 640, GM 49.612403…%. Do not rewrite past sales if current cost changes.

| Historical record | Bangkok local date/time (2026) | SKU | p | c | q |
|---|---|---|---:|---:|---:|
| REC-006 | Nov 28 14:20 | HD-001 | 2000 | 1300 | 3 |
| REC-005 | Nov 28 11:45 | TS-003 | 190 | 250 | 5 |
| REC-004 | Nov 28 10:10 | PL-001 | 690 | Missing | 2 |
| REC-003 | Nov 27 16:30 | DN-001 | 1290 | 650 | 4 |
| REC-002 | Nov 27 13:15 | HD-001 | 1800 | 1300 | 2 |
| REC-001 | Nov 26 15:40 | TS-003 | 0 | 250 | 1 |

Expected: 6 rows, 17 units, R=17,090, total C/G/GM unknown. Known-cost subset 5 rows, 15 units, R=15,710, C=10,600, G=5,110, GM=5110/15710 ≈32.5271%; record coverage 5/6, revenue coverage 15710/17090≈91.9251%, quantity coverage 15/17. Coverage is not accuracy. Zero-revenue Tee still has cost 250 and GP −250. Hoodie R=9,600, G=3,100, historical GM≈32.29%; Jeans R=5,160,G=2,560; Polo R=1,380,G unknown; Tee R=950,G=−550. The current Hoodie GM and historical GM differ legitimately. If Polo cost c is unknown, total G=6490−2c, no imputation. Current catalog stock is not a sales denominator.

Market specimen: eligible Hoodie asking prices [1600,1800,1900,2100,2400], median 1900, mean 1960. Exclude 2800 bundle (unknown unit count) and 4900 premium designer item (different segment), not merely because high price. Own 2000 is 5.2632% above median, not evidence of overpricing. Polo [590,790] median 690; Jeans 1090 excluded for missing comparability, no eligible median. All synthetic/manual specimen, not market research. Channel/eligibility metadata and date preserved when using evidence.

| Comparison (30-day synthetic assumptions) | Baseline | Promo scenario |
|---|---:|---:|
| p | 2000 | 1800 |
| c | 1300 | 1300 |
| q | 100 | 120 |
| compatible stock | 150 | 150 |
| R | 200000 | 216000 |
| C | 130000 | 156000 |
| G | 70000 | 60000 |
| GM | 7/20 (35%) | 5/18 (27.777…%) |
| Remaining stock | 50 | 30 |

Expected R +16,000 (+8%); C +26,000 (+20%); G −10,000 (−1/7 ≈ −14.29%); GM delta −13/180 as a ratio = −65/9 pp ≈ −7.22 pp (not “−13/180 pp”). At p=1800,c=1300,target G=70000,s=150, feasible q=140..150, max G=75000. Stock 100 yields infeasible, max G=50000, shortfall=20000. At p=1900,c=1300,target 70000: required 117 units, max G=90000 at stock 150; no demand evidence. Zero-profit or loss cases allow q=0 when target permits; use independent bounded enumeration as oracle.

Deferred optimization specimen: maximize sum((p_i−c_i)*q_i) with integer q_i>=0, stock bounds and sum(c_i*q_i)<=budget; assumes all selected units can be sold at stated prices. This is NOT a demand model or real allocation recommendation. With 2600 THB budget, Hoodie cost 1300/GP700 and Jeans cost650/GP640: 4 Jeans gives GP2560 vs 2 Hoodies GP1400 (and one Hoodie + two Jeans GP1980). Example only; do not implement optimization under P0.

## 5. Repository evidence and immediate technical risks

Last read-only inspection in conversation on 2026-11-28: remote `main` = `ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588` (`docs: update README product showcase and screenshots`). Inspect fresh local state and remote before execution; never reset to this SHA merely because it is cited.

- VERIFIED at that remote tree: Next.js app, NestJS API, shared Zod schemas/tests, deterministic engine/test sources (including `simulation.oracle.test.ts`), `GatewayGuard`, Prisma `ExperimentRun` schema, root package-lock and manifests. Analysis/Comparison/Feasibility components exist. Source presence is not a passing runtime test.
- Remote README reports implementation of evaluation modes and gateway. It also reports persistence deferred. Tree inspection did not find persistence routes/services/migrations, E2E/CI workflows or `/design-system` route at that SHA, despite README screenshot/route claim. Root scripts reference `scripts/configure.mjs`, database/integration/E2E scripts not found in that tree. Local may contain newer unpushed work. Do not duplicate or delete it; verify actual scripts and commands.
- `START_HERE.md` and `OPERATIONS.md` contain older pre-publication/dependency statements; README has newer fashion positioning but other sections may be stale. Reconcile with current source/runtime and latest approved design. README margin example incorrectly labels −13/180 as pp; correct in authorized docs scope.
- Current stack direction: existing TypeScript, Next.js App Router/React, Tailwind, NestJS, PostgreSQL/Prisma, Zod, Vitest, Playwright, npm workspaces and single root lockfile. Verify actual pinned versions, Node/npm runtime, official docs and compatibility; no automatic upgrade/downgrade. No Rust rewrite, extra queue, microservices, custom agent harness, state library or monitoring service without demonstrated need and authorization.

### Static findings to reproduce (not runtime-verified fixes)

| Finding | Evidence / regression requirement |
|---|---|
| Request lifecycle deadlock | `apps/frontend/src/components/FeasibilityPanel.tsx` lines 20–25, 82–119, 142–172 and `ComparisonPanel.tsx` lines 25–30, 85–129, 152–215 at cited SHA. `invalidatePending()` clears latest ID; `finally` clears loading only on matching ID; submit disabled while loading. Edit/demo during pending request → current input evaluable immediately; old response/failure/finally cannot change new result or clear newer loading. Reproduce, then repair if still present. |
| Stale Analysis result | `DecisionStudio.tsx` request handling at lines 92–138; inspect draft edits and revision guards. Every material edit invalidates current result/save; stale response cannot be accepted. |
| Runtime response validation | UI casts data `as EvaluationEnvelope`; verify all modes validate actual returned schema, handle malformed/unknown results explicitly. |
| Exact money / discount | Prior static review found frontend zero rejection despite contract and Number/Math.round discount parsing allowing empty or excess precision. Test zero, missing, signed target, invalid format, decimal precision and boundary rounding. Do not silently coerce. |
| Percentage-point display | Check `apps/frontend/src/lib/format.ts` and comparison rendering; use exact ratio scaling by 100 for pp, test −13/180 → −7.22 pp. Preserve exact underlying ratio. |
| Provenance/horizon | Review hardcoded horizon/source choices, especially comparison/demo paths. Do not label DEMO as MANUAL or imply historical dates are scenario horizon. |
| Repo/runtime mismatch | Verify missing scripts, design-system route, DB, E2E, CI and documented launch commands on local checkout; correct only material gaps. Do not manufacture passing evidence or add unrelated infrastructure. |

Existing DB design at cited SHA: `ExperimentRun` with UUID `id`, unique UUID `saveRequestId`, optional title, analysis type, model/schema versions, input/result JSONB, createdAt Timestamptz(3), descending `(createdAt,id)` index; mapped table `experiment_runs`. Use one P0 business table, runtime schema validation both snapshots, server recomputation, atomic save, idempotent same-intent retry, conflict handling, immutable history, bounded keyset pagination (existing default 20, max 100, confirm in canonical contract). Explicit save only, no browser business persistence. Delayed retry after permanent deletion may recreate a run under row-lifetime uniqueness; disclose and test residual limitation, do not promise exactly-once beyond deletion. Evaluation works without DB. Do not run migrations before verifying isolated dev/test DB identity and permission.

Security: loopback frontend/backend, fixed same-origin gateway, server-only secret, validate Host/Origin/internal header/path/body/runtime schemas, no secrets or business payloads in logs, separate dev/test/local data. Public multi-tenant auth/authorization and data isolation remain a separate gate. Use real PostgreSQL tests where authorized; mocks are not persistence acceptance.

## 6. Original Master Product Checklist — 163-item crosswalk

The following 15 headings and 163 item names are preserved verbatim from the owner-supplied original checklist. The text after each dash is the selected/recommended direction from the consolidated conversation; it is not an additional checklist item or passing test. No item is checked here. Phase 01–04 category approvals are reported; Phase 05 directions are owner-approved/delegated; Phase 06–15 directions are delegated decisions, not executed work. Deferred items require separate scope authorization before implementation. A decision to defer is not a completed capability.

### 01. Product Vision & Strategy (7)

- [ ] Product identity & positioning — Fashion Retail Intelligence & Decision Science, deterministic decision support.
- [ ] Vision, mission & value proposition — Understand, simulate, decide; professional tools accessible to everyone.
- [ ] Target users & business segments — Fashion/apparel owners, managers, merchandisers; students and learners also supported.
- [ ] Real-world problems & use cases — Pricing, promotion, gross profit, stock-constrained targets and repeatable scenario comparison.
- [ ] Competitor analysis & differentiation — Compare existing spreadsheets, POS reports and retail intelligence; differentiation is a hypothesis, not demonstrated advantage.
- [ ] Free product strategy — Sustainable free public access only after cost/security/rights readiness.
- [ ] Product scope & success criteria — Local P0 F01/F03–F08 first; verified workflow, later public release gates.

### 02. UX Research & User Experience (8)

- [ ] User personas — Target retail decision-makers and learners; recover original personas when needed; do not invent validated research.
- [ ] User journey mapping — Direct local decision flow; future landing/demo/auth/onboarding/workspace journey.
- [ ] Information architecture — Separate products, records, analytics, market, decision and reports by responsibility.
- [ ] Navigation & sitemap — Adaptive app shell; preserve approved six-page design; expose only supported routes.
- [ ] Primary user workflows — Manual/demo → evaluate/compare/feasibility → explicit save → report → reuse/delete.
- [ ] Onboarding & first-time experience — Minimal future workspace setup, guest demo, no mandatory local setup.
- [ ] Accessibility requirements — WCAG 2.2 AA target; keyboard/focus, labels, contrast, responsive and alternative chart representations.
- [ ] Usability acceptance criteria — Measure task success, accuracy, time and comprehension; retain original UX severity S0–S3; no invented user results.

### 03. Visual Design & Brand Identity (9)

- [ ] Review all three design references — Prior review reported approved; recover original assets before pixel-level implementation.
- [ ] Visual direction & moodboard — Graphite & Citron, professional analytical workspace, restrained visual hierarchy.
- [ ] Logo & brand identity — Preserve existing approved PRONEXIA identity; illustrative prototype icon is not final asset.
- [ ] Color palette & semantic colors — Section 2 tokens; independent metric/status semantics and accessible contrast.
- [ ] Typography system — Thai-primary; candidate Plus Jakarta Sans/Anuphan; verify actual selected font and rights.
- [ ] Spacing & layout system — Adaptive desktop/mobile workspace; candidate dimensions in section 2.
- [ ] Iconography & imagery — Consistent existing icons, product image fallback, no decorative load without benefit.
- [ ] Light / dark appearance strategy — Preserve approved hybrid direction; no new theme engine by default.
- [ ] Motion & interaction principles — Minimal purposeful motion, reduced-motion support; explicit feedback.

### 04. Design System & Components (11)

- [ ] Design tokens — Shared Graphite/Citron foundations, semantic tokens.
- [ ] Buttons & inputs — Consistent explicit actions, validated exact monetary fields, disabled/pending states.
- [ ] Selects & dropdowns — Accessible labels, scoped selection, distinguish missing from zero.
- [ ] Cards & KPI components — Shared results and units, no fabricated totals.
- [ ] Tables & data grids — Native-first, stable ordering, bounded pagination, consistent query context.
- [ ] Charts & visualization — Shared calculated results, signed/unknown values and accessible evidence.
- [ ] Dialogs & notifications — Target/impact confirmation, cancel without mutation, confirmed success only.
- [ ] Navigation components — Reuse adaptive shell, meaningful labels and focus.
- [ ] Loading / empty / error states — Distinct recoverable outcomes, stale-safe lifecycle.
- [ ] Responsive components — Preserve meaningful information, local overflow, adaptive layout.
- [ ] Keyboard & contrast verification — Actual testing still required; previous design approval does not establish verification.

### 05. Complete Website Design (14)

- [ ] Landing page — Refined Product-first Editorial with Optional Interactive Demo.
- [ ] Login / Register / Recovery — Adaptive Focused Authentication (future-state).
- [ ] Workspace onboarding — Minimal Workspace Setup with Contextual First Value (future-state).
- [ ] Business dashboard — Lean Decision-oriented Business Overview (future-state).
- [ ] Product catalog & product editor — Adaptive Visual Catalog + Adaptive Product Editor with Financial Preview (future-state).
- [ ] Product intelligence detail — Unified Product Intelligence Detail (future-state).
- [ ] Inventory & sales analytics — Evidence-driven Inventory & Sales Workbench (future-state).
- [ ] Market & pricing intelligence — Evidence-driven Market Workspace (future-state).
- [ ] Decision Lab & optimization — Split Decision Workspace (P0 modes); constrained optimization concept deferred.
- [ ] Reports & history — Refined Adaptive Master-detail Workspace (P0 F08).
- [ ] Data import wizard — Validate-first Import Wizard (deferred).
- [ ] Account & workspace settings — Scoped Account & Workspace Settings (future-state).
- [ ] Admin & developer console — Minimal Operations Console (future-state, native tools first).
- [ ] Interactive prototype review — Integrated Design Review & Final Consolidation, concept-level only.

### 06. Business & Functional Architecture (11)

- [ ] Business workspace management — Local single-user first; explicit authorized workspace management later.
- [ ] Product / SKU / variants — Stable product identity; catalog/variants deferred according to feature priority.
- [ ] Categories & collections — Simple structure when catalog is in scope.
- [ ] Inventory intelligence — Evidence-based stock, no inferred demand.
- [ ] Sales & cost analytics — Provenance-aware aggregates; unknown costs remain unknown.
- [ ] Market price benchmarking — Manual observations and comparability, future-state.
- [ ] Promotion intelligence — Existing scenario comparison, exact delta and assumptions.
- [ ] Simulation & optimization — Deterministic P0 first; optimization deferred.
- [ ] Decision tracking & reports — Prioritize F08 real persistence and snapshot/reuse workflow.
- [ ] Bulk data management — Validate-first CSV deferred; no automatic writes.
- [ ] Feature priority & acceptance criteria — Preserve P0 IDs and existing release gates; do not expand scope by design approval.

### 07. Data & Database Architecture (11)

- [ ] Domain model — Use canonical domain model: product label/context, baseline/scenario, evaluation, ExperimentRun.
- [ ] Data sources & usage rights — Manual/synthetic first; verify rights before any external source.
- [ ] Data requirements & provenance — Source, units, time, assumptions, validity and versions.
- [ ] ERD & table relationships — One ExperimentRun P0 business table; no speculative future tables.
- [ ] Primary / foreign keys & constraints — UUID, unique saveRequestId, runtime/DB constraints from contract.
- [ ] Index & query design — Descending createdAt/id index and bounded keyset pagination.
- [ ] Historical data architecture — Immutable input/result snapshots; future historical records independent from product master.
- [ ] Bulk import & duplicate handling — Deferred; explicit mapping/validation/duplicate and transaction policy.
- [ ] Data quality validation — Shared runtime schemas and exact values; validate persisted snapshots too.
- [ ] Multi-tenant data isolation — Mandatory before multi-user public use, not local P0.
- [ ] Migration & backup strategy — Versioned safe migrations, isolated DB, restore verification; no destructive reset.

### 08. Mathematics & Decision Science (12)

- [ ] Financial model review — Exact R=pq, C=cq, G=R−C; consistent context and limitations.
- [ ] Exact monetary arithmetic — BigInt satang, integer-string wire values.
- [ ] Retail KPI definitions — Exact ratios, missing/zero/undefined distinctions; gross profit not net profit.
- [ ] Price comparison methodology — Consistent units/tax/currency and comparable evidence; no inferred optimum.
- [ ] Inventory & profitability analysis — Current stock and historical sales separate; compatibility constraints.
- [ ] Inverse pricing — F09 deferred.
- [ ] Sensitivity analysis — F10 deferred.
- [ ] Stress testing — F11 feature deferred; mandatory P0 edge tests remain.
- [ ] Multi-product simulation — Future-state; no P0 expansion.
- [ ] Constrained optimization — Deferred integer optimization; explicit objective, constraints and demand assumptions.
- [ ] Uncertainty & model limitations — Deterministic simulation is not forecast; unknown/partial results and assumptions visible.
- [ ] Independent mathematical verification — Exact reference cases, independent enumeration/oracle, boundary tests.

### 09. Backend & API Architecture (11)

- [ ] Existing implementation recovery — Inspect canonical local Git/runtime and compare remote; preserve active work.
- [ ] Feature-based modular architecture — NestJS modular monolith, pure engine, explicit interfaces.
- [ ] API contracts & versioning — Shared Zod contracts, runtime validation at boundaries, versioned snapshots.
- [ ] Database access patterns — Existing Prisma, bounded queries, separate engine from persistence.
- [ ] CRUD & bulk operations — F08 save/history/reuse/delete first; product CRUD and bulk deferred.
- [ ] Search / filtering / pagination — Stable bounded keyset history; future feature filters shared.
- [ ] Transactions & concurrency — Atomic saves, unique intent, replay/conflict safety.
- [ ] Background jobs — No queue until workload justifies it.
- [ ] Error handling & recovery — Typed errors, request revision/ID lifecycle, unknown outcome handling.
- [ ] File storage — Deferred until file capability/rights authorized.
- [ ] API documentation — Maintain existing canonical contracts and material decisions.

### 10. Authentication & Security (13)

- [ ] Authentication architecture — Local gateway now; public auth selection only when approved, official version-matched guidance.
- [ ] Registration & email verification — Approved future-state entry UX; no real email service yet.
- [ ] Login & password recovery — Generic non-enumerating responses; safe invalid/expired/used links; return to login after reset.
- [ ] Session & cookie security — Secure server-managed session design when public scope is authorized; no final provider selected.
- [ ] Workspace roles & permissions — Least privilege, explicit membership authorization later.
- [ ] Tenant isolation — Enforce at data boundary, cross-tenant regressions before public release.
- [ ] API authorization — Maintain loopback same-origin gateway; public authorization separate.
- [ ] Input & file validation — Runtime validation now; file validation when import authorized.
- [ ] Rate limiting & abuse prevention — Public release gate; choose based on actual threat/workload.
- [ ] Web security & threat modeling — Trust boundaries, Host/Origin/header/path/body, real risks.
- [ ] Secret & dependency security — Server-only secrets, dependency evidence, no secret logging.
- [ ] Privacy & data lifecycle — Minimize data, explicit retention/export/deletion policy for actual service.
- [ ] Security regression tests — Local gateway and validation now; cross-tenant and auth later.

### 11. Performance & Resource Optimization (13)

- [ ] Workload & capacity assumptions — Document measured reference workload and assumptions.
- [ ] Performance budgets — Establish baseline and budgets from real requirements, not invented improvement claims.
- [ ] Frontend bundle & rendering — Production build measurement; remove unnecessary work.
- [ ] Image & font optimization — Right-sized assets, rights, load only needed resources.
- [ ] Table rendering & pagination — Bounded rendering before virtualization.
- [ ] Database query profiling — Inspect actual query plans and timings.
- [ ] Index effectiveness — Measure before adding indexes.
- [ ] Memory & CPU measurement — Record actual runtime/workload, one heavy job at a time.
- [ ] Large dataset benchmark — Appropriate synthetic workloads with limitations.
- [ ] Caching where justified — Only after profiling and correctness review.
- [ ] Background processing limits — Bound resource use/concurrency; no premature infrastructure.
- [ ] Load & stress testing — Appropriate to authorized release scope, not claims from mock data.
- [ ] Optimization before/after evidence — Paired baseline/change measurements; reject ineffective complexity.

### 12. Developer Experience & Maintenance (12)

- [ ] Repository & module organization — Canonical checkout, feature boundaries, single lockfile.
- [ ] Coding conventions — Strict TypeScript, cohesive modules, explicit contracts; avoid duplication and mechanical fragmentation.
- [ ] Development environment — Reuse existing tools; inspect scripts, pinned dependencies and isolated config.
- [ ] Structured logging & request IDs — Safe operational diagnostics; no credentials or business payloads.
- [ ] Error tracking — Existing logs/native tools before external service.
- [ ] System health & metrics — Existing health endpoint and measured metrics, not fake status.
- [ ] Admin operations — Native tools first; dedicated web console only if necessary.
- [ ] Audit events — Record necessary facts; protect privacy, avoid duplicate evidence systems.
- [ ] Incident & root-cause reports — Preserve defects and tested corrections in canonical docs.
- [ ] CI & automated verification — Mandatory actual checks; recover missing scripts/workflows where authorized.
- [ ] Canonical documentation — Update existing DESIGN/START_HERE/OPERATIONS/README; no duplicate memory system.
- [ ] Release & rollback workflow — Reproducible build, safe checkpoints and separately authorized Git/deployment.

### 13. Implementation & Integration (10)

- [ ] Preserve existing verified work — No rewrite or reset without evidence/authority.
- [ ] Resolve outstanding Mission 007 acceptance — Recover actual state of F08 and E2E, do not assume closed or unfinished locally.
- [ ] Approved implementation waves — Bounded core delivery mission; no serial planning or redundant approval requests.
- [ ] Integrate secure workspaces — Deferred until future workspace/auth scope authorized.
- [ ] Integrate business data modules — Only authorized features; no automatic CRUD/import expansion.
- [ ] Integrate analytics & decision engine — Reuse pure engine and contracts; P0 evaluation modes first.
- [ ] Integrate UX/UI design — Approved visual direction and core workflow, no placeholder feature presented as complete.
- [ ] Database integration — Real PostgreSQL persistence and isolation.
- [ ] End-to-end workflows — Evaluate → save → history → report → reuse → evaluate → confirmed delete.
- [ ] Incremental product checkpoints — Actual evidence, preserve negative results, separate implementation and acceptance.

### 14. Quality Assurance & Product Validation (10)

- [ ] Unit & regression testing — Existing tests plus targeted regressions, actual command/exit evidence.
- [ ] Database integration testing — Real isolated PostgreSQL, not mock acceptance.
- [ ] Browser end-to-end testing — Existing Playwright/native browser, full core workflow.
- [ ] Financial correctness testing — Independent exact oracle/reference fixtures and edge cases.
- [ ] Cross-tenant security testing — Mandatory before public multi-tenant scope.
- [ ] Responsive & accessibility testing — Actual keyboard, focus, contrast, mobile and desktop tests.
- [ ] Real-user usability testing — Representative tasks and comprehension; no sensitive data or invented success.
- [ ] Large dataset validation — Verify aggregation correctness and workload measurements as relevant.
- [ ] Failure & recovery testing — Network, invalid schema, stale result, duplicate, retry, failure and recovery.
- [ ] Final product acceptance — Actual usable local product gate, public acceptance separately.

### 15. Free Public Release & Operations (11)

- [ ] Hosting & operating cost assessment — Actual current costs and workload before choosing hosting; no paid service approval implied.
- [ ] Free-tier limits & capacity — Check official quotas/limits at decision time, avoid unsupported unlimited claims.
- [ ] Production environment — Separate dev/test/production with validated configuration; deferred release.
- [ ] Domain & HTTPS — Choose when public deployment authorized.
- [ ] Privacy policy & terms — Based on actual service, data flows, rights and applicable law; no speculative legal acceptance.
- [ ] Database backup & restore — Prove restore as well as backup before relevant release.
- [ ] Production security gates — No network exposure before security/authorization/isolation pass.
- [ ] Monitoring & incident response — Appropriate native/managed tools, real evidence, privacy-safe logs.
- [ ] Public demo & documentation — Synthetic, non-shared writes until isolation ready; explicit release grant.
- [ ] Beta release — Limited scope only after gates and authorization.
- [ ] User feedback & improvement — Evidence-led product iteration; stop/pivot if value hypothesis fails.

## 7. Delivery sequence and acceptance gate

Do not confuse the 163-item roadmap with the Friday timebox. Proposed dates are planning assumptions; recover actual local state and skip verified work. Stop low-value polishing if it threatens the core gate.

| Target date (Bangkok) | Priority | Exit evidence |
|---|---|---|
| Nov 28–29 | Recover and stabilize | Actual local Git/runtime, active-work boundaries, reproduce critical lifecycle/math/schema defects; verified fixes where authorized |
| Nov 30–Dec 1 | Persistence and integration | Isolated PostgreSQL, safe migrations, real save/history/report/reuse/delete, replay/concurrency, snapshots |
| Dec 2 | Core UX/UI | Approved Graphite/Citron core shell, Thai-primary Decision Lab and Reports, responsive flows; no misleading unavailable pages |
| Dec 3 | Verification and repair | Mandatory lint/typecheck/unit/oracle/build/integration/browser/security/accessibility checks; fix release blockers |
| Dec 4 | Local delivery and acceptance | Reproducible launch, working core user journey, evidence, explicit remaining limitations and acceptance decision |

### Friday local core acceptance

1. Launch actual frontend and backend with documented local configuration; evaluation available without DB dependency where contract requires; preserve loopback gateway. Verify unauthorized/invalid requests fail appropriately.
2. Manual and synthetic demo inputs work in Analysis, Comparison and Feasibility; explicit Evaluate uses exact backend values and shows source, units, assumptions, formulas and limitations. Test reference cases from section 4 plus zero/missing/negative, signed bounds, invalid format, malformed responses and precision boundaries. No invented demand.
3. Input edits invalidate previous evaluation and save eligibility. Edit during pending request leaves current input evaluable; stale success/error/finally cannot alter new draft/result or loading. Confirm old/new responses in both orders and rejected/malformed responses. Do not show success before confirmation.
4. Save meaningful current result explicitly using server-authoritative immutable versioned snapshots, real PostgreSQL, unique save intent and atomic persistence. Same-intent retry and concurrent replay produce the correct behavior, conflicting payload handled; unknown outcome retains original intent; disclose post-delete replay limitation.
5. Bounded stable history and report detail show saved values; restart app and demonstrate persistence. Reuse inputs into new draft without changing original snapshot; explicit reevaluation; dirty draft conflict handled; delete identifies target, cancel changes nothing, confirm reflects actual server result.
6. Verify on real browser/actual viewport: desktop and mobile, keyboard/focus, contrast, labels, error recovery, no clipping critical data. Record actual results, not prototype appearance. Use existing test tools; no fake routes or success states.
7. Run applicable required lint, typecheck, unit/oracle, production build, actual PostgreSQL integration, security and E2E gates from canonical docs after verifying scripts. Do not bypass failures or misreport missing tests as passed. Record commands, exit codes, counts, source identity, environment, evidence paths, defects, skipped/blocked reason, and limitations. Mandatory gates remain mandatory even on deadline.
8. Demonstrate end-to-end to owner. Product acceptance is explicit, not inferred from a build or synthetic test. Real-user business value still unknown until validation. A Friday shortfall must be reported truthfully with the usable subset and blocker, not by dropping tests or redefining success.

### Bounded next execution mission (reference, not grant)

When the owner submits an explicit mission, recover preflight first and perform one cohesive local P0 delivery effort: (1) reproduce/fix actual current blockers, (2) complete real persistence and core workflows, (3) integrate approved core UX, (4) verify, (5) deliver evidence and update existing canonical docs. Scope edits, dependency restoration, isolated non-destructive migrations, tests and loopback execution explicitly. Preserve separate grants for staging/commit/push/PR/merge, destructive operations and public deployment. Routine in-scope choices do not require repeated owner approval. If a concurrent authorized agent owns the same files, do not disrupt it; stop affected work and report. Continue independent authorized work where possible. No new governance layer or agent fleet.

Recommended first action: inspect local checkout and current active mission, compare actual code against remote and canonical docs, reproduce the request lifecycle defect if present, and determine F08/persistence status. Do not generate another planning-only deliverable when authorized execution is ready. No execution was performed for this handoff.

## 8. Sources, unresolved evidence and handoff rules

Sources: owner-provided original 15-phase checklist (all 163 exact names); PRONEXIA project conversation including explicit DS02 and feature-page approvals, Phase 05.01–05.04 approvals, delegated recommended choices for remaining Phase 05 and Phase 06–15; `Pasted text(1).txt` DS Decision 02 (original review text; later approval supplied in conversation). Canonical remote evidence from read-only inspection at commit below:

- https://github.com/PoohxzycChonlasit/PRONEXIA/commit/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588
- https://github.com/PoohxzycChonlasit/PRONEXIA/blob/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588/AGENTS.md
- https://github.com/PoohxzycChonlasit/PRONEXIA/blob/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588/docs/START_HERE.md
- https://github.com/PoohxzycChonlasit/PRONEXIA/blob/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588/docs/DESIGN.md
- https://github.com/PoohxzycChonlasit/PRONEXIA/blob/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588/docs/OPERATIONS.md
- https://github.com/PoohxzycChonlasit/PRONEXIA/blob/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588/docs/DEPENDENCIES.md
- https://github.com/PoohxzycChonlasit/PRONEXIA/blob/ebee4c57b089d3b0ef3c7dbf791a2f5e1d1f1588/README.md

Remaining uncertainty: exact DS02 AC10–AC16 wording, full original DS01/design-reference assets and exact historical item-level approval mapping; local/remote parity, active mission, DB isolation/runtime, actual test/build/browser results, user validation and public operating costs. Prior in-chat specimens use small JS numbers and simulated state rather than production BigInt/network/database behavior; they do not establish accessibility, idempotency, security or actual workflow acceptance. Future-state mockups have partial interactions, not complete implementation specifications. No automatic canonical synchronization is assumed. This file consolidates design/decision knowledge for authorized reuse; it is not a new source of execution authority.
