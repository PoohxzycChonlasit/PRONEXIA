# PRONEXIA — Consolidated Product & System Design

## Authoritative Master Frontend Specification — FE-01 (2026-12-04)

**Authority and precedence.** The owner-approved PRONEXIA-FE-01 objective, as amended by PRONEXIA-FINAL-VISUAL-REPAIR on 2026-12-05, supplies the current frontend requirements below. This section is the single active frontend specification; the following product, mathematical, API, persistence and security requirements remain in force unless explicitly superseded here. Earlier visual directions, design prototypes, token candidates, media briefs and milestone status in this document are dated history, not competing active frontend directions. The earlier Graphite/Citron-only Home and dark-only Workspace direction is superseded: Home retains its editorial composition while Home and Workspace share one Light/Dark/System preference, Light remains the default, and Dark applies to every route. Older catalog-free P0, candidate-font, missing Home route and incomplete F09/F10 claims describe earlier candidates. The approved temporary hero placeholder remains until an appropriately authorized successor is supplied. No later frontend mission is authorized by this specification.

### Approved requirements

- **Product and integrity:** Preserve local MVP F01–F10, Home H01–H06 and Workspace Experience V1. Home retains its editorial composition across themes; one Light/Dark/System preference is shared across Home and Workspace, Light is the default, and System follows current OS preference. Preserve existing Workspace V1 composition and prior behavior while adapting presentation. The interface remains Thai-primary; Anuphan Variable is the selected local typeface.
- **Materials, palette and tokens:** Use the shared material language A Satin Ceramic, D Clear Coated Glass and E Pearl Ceramic on appropriate surfaces, preserving their distinct identities, depth, lighting, highlights and shadows. Use Brand/Primary `#2E5C47` consistently for equivalent actions. Keep the approved financial marks assigned to their semantic roles: revenue `#1FB8F9`, cost `#F9851F`, gross profit `#22C55E`, inventory `#7127F1`, and negative `#F42547`. Apply these roles consistently across Home and Workspace routes, themes, shared controls, financial text, charts, backgrounds and component states by correcting shared tokens and components at their source. Preserve documented accessible theme-specific foreground variants. Dark Citron `#D8F675` is an existing contrast treatment for focus and selected state; it is not a primary action or financial mark. Do not make color the only carrier of meaning, mix historical accents into equivalent interactions, or assert that every solid is legible on every background. Do not invent a new palette.
- **Analytical presentation:** Apache ECharts is the approved analytical chart engine. Compact precision visualization applies across all product pages: thin lines, restrained bars, microcharts and dense tables as appropriate to actual data. OpenMarket is an inspiration for information density and dynamic presentation, not a source of implementation, assets, trading language, predictions or copied layout. Preserve numeric axes, signs, units, labels, exact values and text/table equivalents; unknown, zero, invalid, unbounded and negative are distinct. Existing SVG/DOM charts are current implementation, not proof of completed ECharts adoption. No duplicate business formulas or synthetic forecasts.
- **Media, motion and loading:** Support purposeful media slots, responsive images, video and posters with usable fallbacks and independently verified asset rights. Natural motion, scroll reveal and stagger run normally by default; retain the accessible pause/resume control required for auto-updating content and honor the operating-system reduced-motion preference. Essential content and actions remain available without animation. Skeleton loading and progressive content readiness must distinguish loading, empty, error and successful states. A design direction does not grant rights to any file or authorize media generation.
- **Adaptive quality and state:** Support desktop, tablet and mobile with accessible keyboard/focus, touch, readable contrast, reflow and measured performance. Test representative widths 320, 390, 768, 1024, 1440 and 1920 CSS px as applicable; horizontal table scrolling may remain local to the table. Preserve stale-result invalidation, all five Decision Lab modes, draft, explicit evaluation and save/retry semantics, report reuse and confirmed deletion. Historical reports display stored versioned snapshots, never silently recompute; preserve BigInt satang, exact wire strings and ratio presentation. No new database, engine, auth, public deployment or product capability follows from this frontend specification.

**Specificity boundary.** The FE-01 owner objective approves the requirements above and the ordered roadmap below, but the exact full original Master specification, component-by-component creative references, values for unspecified tokens, media rights and detailed motion timings have not been recovered in this repository. Do not manufacture them or treat historical design-system readiness badges, old dark media-generation prompts, screenshots or synthetic examples as owner approval of missing details. Recover the applicable approved references before dependent implementation. Where current source and the approved target differ, the source establishes the implementation baseline, not a revision to the target.

### Current implementation and gaps at base `809df26a40c29a123539453ea7f70fd832af2b83`

The following is source inspection at the named checkpoint, not a fresh browser, accessibility, database or performance certification. Paths link to owning modules; historical test results are separately scoped in [START_HERE](START_HERE.md) and [OPERATIONS](OPERATIONS.md).

| Area | Observed ownership and status | Remaining gap / caution |
|---|---|---|
| Shell, type, routes | [Root layout](../apps/frontend/src/app/layout.tsx) loads local Anuphan and `DraftTransferProvider`; [WorkspaceShell](../apps/frontend/src/components/WorkspaceShell.tsx) owns shell/navigation; [DecisionStudio](../apps/frontend/src/components/DecisionStudio.tsx) composes modes. Existing routes include `/`, `/products`, `/decision-lab`, `/reports`, `/reports/[id]` and `/design-system`. | [Global CSS](../apps/frontend/src/app/globals.css) and shell currently use dark styling. No Light/Dark/System preference control or first-paint/system handling was established by source inspection; FE-07 owns the gap. |
| Home and state | [HomePage](../apps/frontend/src/features/home/components/home-page.tsx) mounts Hero, Living Intelligence, Financial Proof and Workflow with motion and locale providers; [Hero](../apps/frontend/src/features/home/components/home-hero.tsx) includes the accessible CSS placeholder and evaluator. [Home tests](../tests/e2e/home-experience-v2.spec.ts) contain H02/H04/H05 and responsive/motion coverage. | H01–H06 are semantic requirements, not six required React components; the mounted page has no separate H03 section. White-first editorial fidelity across the whole Home and actual media readiness remain unverified. `HomeDecisionStudio` and `HomeRoadmapBento` have no source importers found; preserve pending ownership investigation. The original rights-unverified hero image remains local and excluded from the checkpoint. |
| Materials | [MaterialSurface](../apps/frontend/src/components/material/MaterialSurface.tsx) provides A/D/E variants; [scoped tokens](../apps/frontend/src/components/material/material.tokens.css) and [Home financial colors](../apps/frontend/src/components/material/financial-colors.ts) exist; shared primitives are exported from [UI](../apps/frontend/src/ui/index.ts). | Material adoption, accessible contrast/fallback and consistent cross-surface depth remain to be audited. Existing classes or showcase labels are not product-wide acceptance. |
| Charts and exact data | [EChartSurface](../apps/frontend/src/components/charts/EChartSurface.tsx) and its [lazy wrapper](../apps/frontend/src/components/charts/LazyEChartSurface.tsx) serve Home charts; [FinancialCharts](../apps/frontend/src/components/ds/FinancialCharts.tsx) implements shared SVG/DOM views used by live and historical results, with partial feasibility still owned by [FeasibilityPanel](../apps/frontend/src/components/FeasibilityPanel.tsx). [Financial presentation](../apps/frontend/src/lib/financial-presentation.ts) shares inverse explanations. | ECharts and the precision system are not yet shown to be adopted across all pages. Audit semantics before reuse or migration; finite, partial, unbounded and stored historical data must retain their distinct meanings. |
| Features and persistence | [Analysis](../apps/frontend/src/features/decision-lab/components/AnalysisPanel.tsx), [Comparison](../apps/frontend/src/components/ComparisonPanel.tsx), [Feasibility](../apps/frontend/src/components/FeasibilityPanel.tsx), [Inverse Pricing](../apps/frontend/src/components/InversePricingPanel.tsx), [Sensitivity](../apps/frontend/src/components/SensitivityPanel.tsx), [Products](../apps/frontend/src/features/products/components/ProductsPageClient.tsx), [Reports workspace](../apps/frontend/src/components/ReportsWorkspace.tsx) and [report detail](../apps/frontend/src/components/ReportDetail.tsx) are present. | Source existence and prior synthetic browser checks do not prove all real persistence paths or owner acceptance on the new target. Preserve gateway contracts, result identity and snapshots. |
| Media, motion, readiness | [MediaSlot](../apps/frontend/src/ui/MediaSlot.tsx) supports video/image/poster/placeholder paths, reduced-motion and visibility behavior; [HomeMotionProvider](../apps/frontend/src/features/home/components/home-motion-context.tsx) provides pause/visibility controls; [ScrollReveal](../apps/frontend/src/ui/ScrollReveal.tsx) and lazy chart fallback exist. | Runtime use, asset rights and consistent reduced-motion behavior across all surfaces are not fully qualified. No route-level `loading.tsx` was found; progressive readiness and skeleton coverage across routes are partial/unverified. |

### Approved dependency-ordered frontend roadmap

The sequence is owner-approved; each later mission requires a separate execution assignment and must adapt to current source and evidence. A step's presence does not imply authorization, completion or a requirement to replace a working implementation.

| Mission | Objective |
|---|---|
| FE-01 | Reconcile specification, source map, evidence and roadmap in canonical documentation. |
| FE-02 | Shared material foundation. |
| FE-03 | Home hero and media. |
| FE-04 | Living Intelligence. |
| FE-05 | Financial story and product journey. |
| FE-06 | Home motion, loading and QA. |
| FE-07 | Workspace theme and shell. |
| FE-08 | Shared precision chart foundation. |
| FE-09 | Products. |
| FE-10 | Analysis and Comparison. |
| FE-11 | Feasibility, Inverse Pricing and Sensitivity. |
| FE-12 | Reports. |
| FE-13 | Integrated frontend quality verification. |
| FE-14 | Frontend closure and owner acceptance. |

### Proposed bounded FE-02 assignment and acceptance — not yet authorized

**Objective:** Reconcile and improve the existing shared A/D/E material primitives and scoped tokens so they can support the approved layered Home and later Workspace themes without changing product behavior. Reuse [MaterialSurface](../apps/frontend/src/components/material/MaterialSurface.tsx), its CSS/token files and existing UI seams; first map actual consumers, overlaps and approved token provenance. Preserve the current placeholder and all financial, navigation, state and persistence invariants.

**Measurable acceptance:** (1) A source-backed A/D/E adoption and ownership matrix identifies existing consumers and remaining gaps, without a parallel material system. (2) Each material variant has documented, testable foreground/background, border/focus, depth and an opaque fallback when blur/transparency is unavailable; actual theme-specific contrast is measured on affected normal/hover/focus/disabled states, with applicable WCAG 2.2 AA criteria and exceptions explicitly recorded. (3) Existing accessible names, keyboard focus, 24 CSS-px minimum target rule and applicable exceptions, 44 px touch target where practical, and reduced-motion behavior remain intact. (4) Representative affected surfaces are checked at 320, 390, 768, 1024, 1440 and 1920 CSS px with screenshots and overflow/fallback evidence; any real reports or products persistence checks require separately authorized isolated DB use. (5) Targeted regressions, applicable lint/typecheck/build, independent review and exact candidate identity are recorded; unresolved evidence is reported as partial, not passed.

**Exclusions:** FE-02 does not itself authorize global Light/Dark/System switching (FE-07), Home hero/media replacement (FE-03), chart-engine migration (FE-08), new dependencies, financial engine/contracts, database operations, unlicensed media, public deployment or owner acceptance. Surface/theme test fixtures must not be represented as a completed theme system.


### FE-02 shared material foundation — local candidate (2026-12-04)

**Adoption and ownership:** At base `cf54570fe4ce28d553afc1cea86b0be288c185e6`, mounted Home Intelligence uses A ×4, D ×1 and E ×1; the Home evaluator uses outer D, an A form and E results. `HomeDecisionStudio` has a D instance but no source importer found. The Design System Material section now contains A/D/E normal and compact specimens, focus examples, nested depth and an opaque D specimen. This is scoped reuse, not product-wide migration or a theme system. [MaterialSurface](../apps/frontend/src/components/material/MaterialSurface.tsx) owns material identity, optional density, depth, radius, interactive state and transparency independently; omitted density preserves existing caller sizing. [Material CSS](../apps/frontend/src/components/material/MaterialSurface.module.css) retains material gradients, inset/outer depth and highlights. Decorative layers no longer force positioning on every direct child; standard depth resets an inherited subtle-depth override. Opaque D is available explicitly and for unsupported backdrop-filter or reduced transparency; no broad blur was added.

**Accessibility and contrast:** Scoped Home metric foregrounds reuse the existing light evaluator's darker foreground values while vivid approved financial colors remain on chart marks and bars. Against reference backgrounds `#FFFFFF`, `#E9E7E2` and `#EAE8E3`, calculated foreground pairs for the six scoped text roles range from 5.99:1 to 8.66:1; these are color-pair probes, not sampled composite-pixel measurements or a product-wide WCAG certification. Home scenario focus is tested for at least 3:1 against the section canvas; keyboard focus specimens retain main material shadows and D's inset coating. An independent review first found depth lost on focus, inherited subtle depth and Home reduced-motion transitions; these were corrected. Operating-system reduced motion and the global Home pause disable the affected Home indicator transitions; the existing local carousel-only pause remains separate.

**Validation boundary:** For the local candidate, `npm run lint` exited 0 with four existing warnings; `npm run typecheck` exited 0; `npm run test:gateway` passed 97 tests; `npm run build:frontend` exited 0; `npm run test:e2e` passed 38 DB-free tests after correcting a test that incorrectly demanded a specific blue focus color where the rendered ring was a contrast-safe dark 3 px ring. Browser checks covered A/D/E, compact/normal padding, standard/subtle and nested depth, focus shadow preservation, reduced motion, explicit opaque fallback and Chromium-emulated reduced transparency. Matched Home and Design System captures at 320/390/768/1024/1440/1920 showed no page-wide overflow; Home's first material-card height remained 154 px at all measured widths. Captures and JSON measurements are local temporary evidence, not repository assets.

**Performance observation:** One matched 120-frame, reduced-motion, idle Home sample at 1440 px measured p50 16.7 ms and p95 16.8 ms both before and after; CDP task duration was 42.8 ms before and 23.1 ms after, with layout and style durations recorded as zero. This is a single local idle sample, not evidence of an improvement, production performance, blur cost under active animation, or field Web Vitals. DB-backed tests, product-wide theme/contrast verification and owner acceptance were not run.

**Focus correction and closure:** The earlier focus shadow stacked two white rings, hiding the dark 3 px outline (root cause). The fix inserts `0 0 0 5px #111312` between them for `.interactive` and clear glass; a rendered sample showed a 3 px `rgb(17,19,18)` band, and the e2e assertions use `expect.poll` to wait out the 170 ms transition. Final lint, typecheck, gateway 97/97 and DB-free e2e 38/38 passed; independent review of the final diff passed. Not audited: other interactive variants with their own focus shadows, and DB-backed gates.

**Next proposed slice:** FE-03 may address Home hero and media only after a separate owner assignment, current asset-rights evidence and its own measured acceptance. Preserve the approved temporary hero placeholder until then. Independent integrated review passed the local source and evidence, without rerunning tests. The prior verification turn deferred publication under its no-push instruction; read the current checkpoint and remote identity from Git.


## 1. Product definition and discovery (D003 V0.2)

PRONEXIA helps retail owners ask: “If I change price, cost or assumed quantity sold, how do revenue, gross profit and stock change? Is a target achievable under the stated constraints?” The original D003 persona was an independent IT/electronics retailer; it was a hypothesis, not interview evidence. The owner approved Fashion & Apparel as the V2 synthetic demonstration context; this is not customer research or market validation. PRONEXIA is decision support, not a POS, ERP, accounting, replenishment or automatic-purchasing system. The user supplies manual values and scenario assumptions; demo data is synthetic. The proposed TechNova B2C context (one branch plus online, THB, 20 SKUs / 6 categories / 30 days) remains an illustrative dataset plan, not required MVP data or observed performance.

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
| F02 / F09 / F10 / F11 / F12 / F14 | Product CRUD / inverse price / sensitivity / stress / CSV / report export | P1; F09 is implemented in the current local candidate, others remain deferred |
| F13 / F15 / F16 | Overview / actual outcome tracking / accounts and workspaces | P2 deferred |
| F17 / F18 / F19 | Forecast / multi-product optimization / POS integration | P3 deferred |

Seven P0 IDs correspond to eight user-facing capability labels when History and Report are described separately. Quick entry and what-if are workflows, not separate storage entities. The integrated P0 baseline used `/` for Decision Lab. The owner-approved V2 candidate uses `/` for a local synthetic Home and `/decision-lab` for Decision Lab; `/reports` and `/reports/[id]` remain supported. This is a local visual/navigation change, not an expansion of business capabilities. No product catalog, analytics dashboard, settings, accounts or forecasts are implied. Do not claim probability of success, net profit, cash flow, optimization, causality, personalized recommendations or sales demand. Any hosted demo is a separate security and authority gate. Business model, willingness to pay and distribution are unvalidated.

### Requirement traceability (V1.1; reconstructed mapping)

These labels are a reconstructed crosswalk, not recovered original acceptance IDs. They describe requirements; the latest P0 verification verdicts and exact commands are recorded in OPERATIONS. The V01 design review did not rerun those checks. The original DS02 AC10–AC16 wording remains unknown.

| P0 ID | Design source | Milestone | Verification / acceptance evidence |
|---|---|---|---|
| F01 | D003, D004 | M002 | manual/demo entry, explicit provenance, valid evaluation without DB |
| F03 | D002, D007 | M002 | exact revenue, COGS, gross profit, margin and unknown/zero cases |
| F04 | D002, D004 | M004 | change only selected assumptions; resolve discount; no forecast |
| F05 | D002, D010 | M005 | integer solver versus independent enumeration; missing bounds and negative targets |
| F06 | D002, D008 | M004 | compatible contexts, frozen baseline, exact delta, stale-response protection |
| F07 | D001, D004 | M002–M007 | show sources, formula, model version, assumptions and limitations |
| F08 | D006–D008 | M006–M007 | real DB save/replay/history; original snapshot/reuse/delete E2E |

See OPERATIONS.md sections 5 and 8 for milestone checks. This mapping does not promote F09 or deferred F02/F10–F19 to P0. Recover original acceptance wording if it becomes available; do not invent it.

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

Provenance must remain meaningful for each decision-critical input: origin MANUAL or DEMO; quantity evidence ASSUMPTION or REPORTED_OBSERVATION; derived values CALCULATED; and completeness/limitations as defined by the current versioned shared contract. The source schema now exists in `packages/contracts/src/schemas.ts`; use it instead of treating the runtime structure as open. Manual input is not independently verified evidence. Unknown is not zero; a missing optional target is no constraint. Validation status does not prove real-world truth.

## 3. Mathematical design (D002 V0.2 + D010 amendments)

For a single product and consistent horizon/tax basis, p = net unit selling price (THB/unit), c = net unit cost of goods (THB/unit), q = units sold (nonnegative integer), s = compatible available stock (nonnegative integer or unknown). Prices/costs nonnegative, profit may be negative. Use consistent tax-exclusive basis as in examples; user prepares net values; no VAT/tax engine. Do not confuse historical COGS with future replacement cost.

- Revenue R = p × q; COGS C = c × q; gross profit G = R − C = (p − c) × q. Gross profit is not net profit, contribution margin or cash flow.
- Gross margin = G/R when R > 0, otherwise null with reason. May be less than −100%; do not clamp. Display percent by multiplying ratio by 100.
- Remaining stock = s − q only if stock and sales are compatible. For assumed sales, q > s when s is known is invalid, not silently clipped. For historical sales, current stock must not constrain past quantity; remaining stock unknown unless compatible stock context exists.
- Unknown c blocks C and G when q > 0; D010 critical amendment: when q = 0, C = G = 0 under unit-cost model even if c unknown. Revenue 0 still gives undefined margin. No assumed demand response or price elasticity; sales quantity is an assumption/reported observation, not predicted demand.
- Comparison: absolute delta B − A, relative delta (B − A)/A only if A > 0. The backend reports the margin delta as the exact ratio 100 × (GM_B − GM_A) in percentage points. The UI displays this ratio directly. The synthetic baseline 7/20 and scenario 5/18 give −65/9 percentage points. Require compatible contexts. Do not infer causality.

### Feasibility solver

Given optional minimum revenue T_R and minimum gross profit T_G, find integer q satisfying q ≥ 0, q ≤ s if compatible stock known, p q ≥ T_R if selected, and (p − c)q ≥ T_G if selected. A loss cap L ≥ 0 maps to T_G = −L; omitted target is null, not 0. No target selected → NOT_EVALUATED, not saveable. Distinguish fixed assumed-quantity evaluation from existence of some feasible quantity. For each inequality a q ≥ b: if a > 0, lower bound ceil(b/a); if a < 0, upper bound floor(b/a); if a = 0, all q satisfy iff b ≤ 0, otherwise empty. Intersect bounds with q ≥ 0 and known stock; empty if lower > upper. Signed floor/ceil must not use truncation toward zero directly. With known stock and unit cost, maximum gross profit over [0,s] is max(0,(p−c)s). When stock is zero, the maximum is zero even if cost is unknown. With a profit target and a known maximum, shortfall is max(0,T_G−maxGP). Null means the maximum or shortfall is unavailable. If selected cost/stock is unknown, give known partial bounds; proven contradiction → INFEASIBLE even if other inputs unknown. Without known stock, no unconditional stock-feasibility claim. D010 distinguishes finite, UNBOUNDED, UNKNOWN and EMPTY; exact discriminated wire structure remains open before M005. A mathematical bound exceeding input quantity cap is not proof of business impossibility. No claim of achievable demand.

Evaluation completeness and feasibility are separate from demand evidence. `NOT_EVALUATED` means no target was selected. A meaningful evaluated target with unresolved cost or applicable stock reports `PARTIAL` unless there is a proven contradiction. Explicit `NOT_APPLICABLE` stock permits a genuinely unbounded mathematical range. Legacy inputs with numeric stock imply applicable stock. Legacy null stock means unknown. Invalid/technical errors are separate. Return reasons for unavailable metrics. A partial or infeasible meaningful valid result is saveable. F09 inverse pricing is now implemented as a separate `INVERSE_PRICING` analysis with exact integer-satang bounds and a versioned result; sensitivity, stress tests and assumed-demand fulfillment remain deferred. No ML or Monte Carlo required.

### Mathematical acceptance cases (V1.1; reference requirements)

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

A known-constraint interval is not a claim that all unknown constraints are satisfied. The current discriminated bound wire shapes, horizon range, unit-price/cost cap and reduced positive-denominator ratio validation are implemented in the shared schemas. Read `packages/contracts/src/schemas.ts` as the current contract; do not treat the earlier “OPEN” statements below or old proposed caps as current source facts. These code limits are not empirical retailer limits, and changing them requires an authorized contract decision. The table defines expected behavior; prior execution evidence is recorded in OPERATIONS and was not rerun in V01.

Model 1.1.0 retains schema version 1 and adds exact COGS relative change, maximum gross profit, shortfall and the meaningful partial state. Reports read archived model 1.0.0 snapshots with their original result values. Exact replays of existing historical save IDs return the original record. A fresh save must use the current model.

### Precision and representation

Use exact integer satang in BigInt internally, integer-string money and derived quantity bounds on the wire; input quantities are safe integers from 0 to 1,000,000,000, and horizon is 1–366 days in the current shared schemas. Unit price and cost are capped at 1,000,000,000,000 satang by `UnitMoneySchema`; the signed/unsigned integer-string schemas accept at most 101 characters. Canonical integer syntax means up to 101 digits for unsigned or nonnegative signed values, and up to 100 digits plus a minus sign for negative signed values. These are implementation contract limits, not empirical retailer limits. Reject excess decimal precision, negative nonnegative fields, exponent notation, invalid strings and overflow before evaluation. Discount basis points are integers from 0 to 10,000; current engine resolution is half-up per-unit satang. Direct price and discount are mutually exclusive; scenario discount is anchored to baseline price. Preserve pricing intent and resolved price in the snapshot. Ratios use the canonical `{numerator, denominator}` string object with reduced numerator/positive denominator; undefined ratios are null with a reason. Use shared formatters at display boundaries. Never use JavaScript `Number` for authoritative money or quantity bounds; chart geometry may use bounded display coordinates only, with exact values retained in table/text. These contracts are source facts; changing them requires an authorized contract decision.

### Reference cases (synthetic; arithmetic and prior P0 verification evidence)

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

**Integrated P0 baseline route tree:** `/` opened Decision Lab; `/reports` is history; `/reports/[id]` is the saved report detail; `/design-system` is a separate component showcase. Analysis, comparison and feasibility are modes within Decision Lab. This corrects the earlier proposed `/studio` and `/experiments` paths.

**Owner-approved V2 candidate routes:** `/` is the local product Home; `/decision-lab` is the workspace; `/reports` and `/reports/[id]` stay in place. The final candidate retains direct route navigation and report input reuse; the existing routes are present in the production build and browser checks. Every visible link leads to a supported local feature. Home renders its labelled synthetic proof without reading the database and does not show fabricated activity or report counts. This historical V2 route amendment did not authorize a public landing, account, catalog or unsupported endpoint; F02 Product Catalog was implemented under a later grant.

Keep Thai-primary interface language, concise user-facing labels and English technical identifiers only where useful. Use question-first form labels and a readable input/result layout; mobile stacks inputs before results. Baseline freeze, explicit calculate/save, no automatic evaluation or save, and current-result eligibility remain. Transfer a selected scenario into feasibility only with its context visible and user confirmation. Preserve draft semantics across mode changes. Show exact values, assumptions, sources and limitations; no probability, fabricated time series or recommendation. Reports remain newest-first and include loading/error/empty/not-found states, confirmed delete, and reuse into a new draft. Historical results display their stored snapshot instead of being silently recomputed. Only a current valid evaluated result is saveable; stale, invalid, technical-failure and target-free feasibility states are not.

## 5. Historical visual direction and design system (D005 provisional, D008)

**Superseded visual direction:** The palette table, font candidates, and dark-only Home direction below are historical. The active Home, Workspace and semantic-color requirements are defined in the Master Frontend Specification above; retained accessibility and financial principles continue to apply.

The P0 visual baseline uses Graphite/Citron/Canvas/Forest colors. The owner selected V2 Direction B — Analytical Terminal — and the V02–V07 candidate applies Graphite/Citron across Home, Decision Lab and Reports with Thai-first hierarchy and exact financial result states. This is a selected local design, not owner acceptance. Relay/Metabase/Linear/Stripe/Attio remain conceptual references, not implementation dependencies. Colors never determine functionality or financial values. Earlier D005 experiments sometimes changed layout or used CSS `zoom`; do not scale a workspace with `zoom`. Preserve viewport and tune spacing, typography, component sizing and reflow independently.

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

**Historical P0 data model (superseded for table count):** PostgreSQL + Prisma were chosen for the earlier local MVP with `experiment_runs` JSONB snapshots. F02 subsequently added the `products` table; the current two-table invariant is recorded in [project instructions](../AGENTS.md). This does not imply customer/inventory tables, a warehouse or shared demo DB writes. Evaluation does not depend on DB; save persists only explicit user intent.

| Column | Type and constraint |
|---|---|
| id | UUID primary key |
| save_request_id | UUID NOT NULL UNIQUE |
| title | VARCHAR(120), nullable (matches the shared runtime schema and Prisma model) |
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

NestJS modular monolith: DecisionsModule, ExperimentsModule, DatabaseModule; pure TypeScript SimulationEngine independent of NestJS/Prisma/network; functions for financials, pricing, comparison and feasibility. The P0 REST JSON API and same-origin frontend gateway are implemented under `/api/v1`. Shared runtime schemas in `packages/contracts` are the wire-shape authority; the root lockfile pins the selected package graph. A complete OpenAPI document is not established by the P0 evidence. Do not duplicate financial formulas in the frontend or infer a second contract from this summary.

| Method / path | Success | DB behavior |
|---|---|---|
| POST /decisions/evaluate | 200 | no business read/write |
| POST /experiments | 201 created / 200 replay | atomic insert or read |
| GET /experiments | 200 | list summaries |
| GET /experiments/:id | 200 | original full snapshot |
| DELETE /experiments/:id | 204 | confirmed deletion |
| GET /health | 200 / 503 | backend + DB readiness; evaluation may remain usable if DB down |

Evaluate uses a discriminated union by `analysisType`, not one all-optional DTO. Current versioned Zod schemas define THB/ex-VAT context, 1–366 day horizon, optional product label (max 120 characters), MANUAL/DEMO origin and ASSUMPTION/REPORTED_OBSERVATION quantity evidence. ANALYSIS, COMPARISON and FEASIBILITY have strict shapes; ratio and bounds are explicit; bounds distinguish FINITE, UNBOUNDED, UNKNOWN and EMPTY; feasibility status distinguishes FEASIBLE, INFEASIBLE, PARTIAL and NOT_EVALUATED. The envelope is versioned by model and schema. Refer to `packages/contracts/src/schemas.ts` and its tests for exact current fields; this design summary is not a replacement schema. Prior statements that discriminated schemas, provenance or bounds wire forms remained open are superseded by the implemented contract.

### Persistence protocol

**Approved report-integrity policy — PRONEXIA-REPORT-INTEGRITY-001 (2026-11-30):** after validating the complete save request, a fresh current-model save is recomputed by the existing server engine. The parsed reviewed result must equal the parsed server result by canonical JSON structure: object key order is ignored; array order, exact integer strings, ratios, null, omitted optional fields, discriminated states and version fields remain significant. Only a match may be inserted. The client snapshot expresses what was reviewed; it is never authoritative for persistence. A mismatch returns HTTP 409 REVIEWED_RESULT_MISMATCH with no row. A matching target-free feasibility result remains 422 ANALYSIS_NOT_SAVEABLE; fresh legacy-model saves remain 409 STALE_MODEL_VERSION.

The complete persisted save intent is keyed by saveRequestId and consists of title, model version, schema version, analysis type, input snapshot and reviewed result snapshot. evaluation.requestId identifies the frontend evaluation lifecycle and is deliberately not a persisted intent field. An exact same-ID intent replays the original record without recomputation or rewriting; a changed title, input, version or result conflicts with 409 SAVE_REQUEST_CONFLICT. Concurrent unique-key winners use the same full-intent comparison.

**Historical compatibility limit:** rows created before this policy store the server result but not the submitted client result or a policy marker. The former service accepted a differing reviewed result and persisted its recomputation, so the original client intent cannot be recovered from a row or inferred from its model version. A historical replay is accepted only when the incoming full intent matches the stored snapshots, including the result; a previously accepted request whose reviewed result differed from the stored result now conflicts. Historical records remain unchanged and readable under their supported schemas; this check does not prove what was originally reviewed. No migration or snapshot rewrite is authorized.

The existing protocol also uses unique save IDs for concurrent insert protection, reports unknown outcomes when commit status cannot be established, and preserves a retry/delete race: idempotency lasts while the row exists, and a delayed retry after hard deletion can recreate a current-model report. Do not describe it as exactly-once after deletion. Do not automatically issue a new save ID for an uncertain retry. Keep the frozen submitted intent and disclose the residual race; do not add tombstone infrastructure by default. History uses a bounded page size (default 20, maximum 100) and descending `(created_at,id)` cursor. Concurrent changes may affect traversal; snapshot-isolated browsing is not promised.

### Errors and validation

HTTP 200 for valid business outcome including INFEASIBLE/PARTIAL. 400 invalid transport/JSON; 403 access denied; 404 not found; 409 idempotency/model version/evaluation mismatch; 413 payload too large; 415 unsupported media type; 422 invalid business input; 500 internal error; 503 database unavailable. Stable error.code, details(field, reason), requestId; UI localizes messages. Reject unknown fields, malformed money, invalid nested/discriminated shape, absent required fields; null semantics explicit. Proposed 128 KiB HTTP limit before parsing, 64 KiB saved snapshot limit, align checks with actual serialization and gateway. No SQL/secrets/stack traces in client response. Exact status policy for malformed upstream/mutation outcome and deletion replay to be finalized when implementing.

### Local trust boundary (D010)

Browser → Next.js same-origin gateway on loopback → fixed NestJS loopback upstream → local PostgreSQL. The frontend gateways compare the actual `Host` with the configured application authority and ignore forwarded headers for authorization. Evaluation POST and Reports POST/DELETE require the exact configured `Origin`; Reports GET may omit `Origin` only with the exact `Host`. Gateway code does not copy caller headers; it injects the server-only credential. The backend rejects business API bypass. The credential is never sent to the browser and is not user authentication. Keep an explicit route/method allowlist, fixed `http://127.0.0.1:3001` upstream, body limits, no business-data cache, loopback service binds, and restricted DB roles. CORS alone is insufficient. `APP_ORIGIN` defaults to `http://127.0.0.1:3000` only when unset; explicit values must be canonical HTTPS origins or one of the two exact HTTP loopback origins (`127.0.0.1:3000`, `[::1]:3000`). This is an inbound identity check, not an upstream destination or proof of TLS. The retained IPv6 spelling is a configuration allowance only; the current launcher and backend guard do not establish end-to-end IPv6 transport. Local malicious programs that read secrets remain outside protection. HTTPS-origin compatibility does not provide TLS termination, user authentication, authorization to expose the service publicly, or production readiness. Before any important real data, verify bypass/cross-origin/DNS-rebinding defenses, safe logging, migration/restore. Any hosted use still requires an approved access-control and isolation gate.

## 8. Frontend architecture (D008 V0.2)

Next.js App Router + React/TypeScript, feature-based Decision Lab/Reports, app shell, reusable UI/data components, shared runtime schemas and gateway, and exact formatters. Use Server Components for structure and Client Components for interaction. Existing frontend uses native fetch, AbortController, response-schema validation, no-store private data and the same-origin gateway. Zod is already the shared contract runtime; do not add another form, chart, state or animation library without demonstrated need and explicit dependency authority. SVG/CSS or an accessible table may suffice. Do not store business data in browser storage by default.

Keep draft plus monotonically increasing revision; evaluation identity includes request ID and draft revision; stale/out-of-order success or error cannot become current or saveable. A meaningful input/provenance/horizon/mode change invalidates current-result eligibility; UI-only interaction does not. Save uses a frozen complete request intent and distinguishes idle, saving, unknown outcome, saved and failed. **Approved pending-save policy — PRONEXIA-REPORT-INTEGRITY-001 (2026-11-30):** while status is SAVING, lock inputs, demo actions, mode changes, report title and report reuse; navigation between work areas remains available. A confirmed failure unlocks editing. An uncertain result preserves the original request and save ID, unlocks the draft, and offers retry of that exact intent; a newer draft/evaluation remains distinct and cannot replace or duplicate the pending request. A correlated REVIEWED_RESULT_MISMATCH invalidates save eligibility only when it refers to the currently displayed evaluation, then requires a fresh successful evaluation. A delayed mismatch from an older unknown request must not invalidate a newer result. Validate returned record identity and complete intent snapshots before showing success; malformed or contradictory success responses remain uncertain. Reload or close may still lose in-memory retry context. Refresh history after confirmed save/delete. Reuse copies the original input into a new draft; it does not mutate the report. Use shared exact formatters at the UI boundary and preserve zero/unknown/undefined distinctions. No frontend business formula; chart geometry may be approximate, with exact values and units in text/table equivalents.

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

The “close before M00x” entries are historical P0 planning gates; the latest P0 status and evidence are recorded in OPERATIONS. They are not evidence of a current V2 gate failure, nor do they override the normative requirements in this document. Source-backed contract details are corrected above. The owner-authorized Report Integrity mission resolved the current save/replay and pending-save UI policies described in §§7–8; pre-policy rows still cannot prove which result was originally reviewed. See [OPERATIONS §12](OPERATIONS.md#12-report-integrity--pronexia-report-integrity-001--2026-11-30). At V01 entry, neither prototype choice, Home route amendment nor source implementation had been approved; the later owner-approved Direction B and V02–V07 candidate are recorded in §11 and OPERATIONS. Technical P0 readiness is distinct from owner acceptance, real-user value, commercial validity and any hosted-release gate.

## 10. Evidence and source register

The rows below are the dated V1.1 foundation evidence register, not current P0 delivery status. For later local-P0 evidence, use [OPERATIONS](OPERATIONS.md#10-readiness-acceptance-current-local-evidence). Historical counts and `UNKNOWN` items remain as recorded for that foundation review; newer evidence supersedes only the matching claim and does not recover missing original DS02 wording.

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

## 11. Historical Experience V2 design and implementation record (2026-11-30)

**Historical visual record:** Direction B and the candidate scope in this section describe that dated implementation. They do not override the current white-first Home, Light/Dark/System Workspace or material requirements above.

**Historical V01 status:** This paragraph records the state before the V02–V07 owner authorization: two static synthetic prototypes existed and production direction/implementation had not yet been approved. It is superseded by the owner’s subsequent Direction B selection and V02–V07 implementation evidence recorded below and in [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30).

### 11.1 Historical V2 candidate baseline and ownership

The integrated P0 source is at product commit `6566610d180899bee5157911385e6eabe3077046`; V2 frontend source and E2E changes are an unstaged working-tree candidate on `dev` HEAD `25051d993a600c08e97a514c3c8592d05b459933`. The P0 operations ledger records the prior full local verification; the V2 evidence and current source fingerprint are in [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30). V01’s read-only product observation and its limits are retained as historical evidence.

At that candidate, ownership and routes were recorded as follows: `WorkspaceShell` owns Home, Decision Lab and Reports navigation; `DecisionStudio` composes analysis, comparison and feasibility; Reports list/detail are `ReportsWorkspace` and `ReportDetail`; the shared Zod contract is in `packages/contracts`; the deterministic engine is in `apps/backend/src/engine`. V02–V07 unify production/showcase semantic tokens and preserve the existing caller-facing frontend/backend interfaces. The engine and shared schemas remain unchanged; no second component library was added.

### 11.2 Historical V01 visual directions and prototypes

Both concepts use the same route/content outline and the synthetic fixtures in §3 so the owner can compare visual hierarchy rather than different business behavior. Both are static prototypes with visual-only input fields and result layouts. Their buttons switch prototype screens/states only; they do not calculate, call the real API, save, delete, or connect to a database. A prototype is not production persistence or a forecast.

The two static V01 HTML prototypes remain owner-local and are not repository assets. **Owner clarification on 2026-11-30:** retire these static prototypes as production design constraints; leave both files untouched. They are historical artifacts only and are not fidelity targets. Direction B remains the approved brand direction, but the production experience must be judged from its rendered implementation and may use independent design judgment within the approved product, color and Thai-first requirements. The earlier Codex browser restriction applies only to the V01 review; current production rendering evidence is in OPERATIONS.

The prior OpenMarket first-fold observation is a hierarchy reference only: a direct value statement, short scope explanation, two clear actions and one prominent visual. Do not reuse its trading language, rising-price metaphor, palette, layout or assets; PRONEXIA makes deterministic hypothetical calculations and does not forecast demand. [OpenMarket](https://openmarket.xyz/)

| Direction | Composition | Strength | Trade-off to review |
|---|---|---|---|
| **A — Editorial Financial Intelligence** | Graphite Home with one strong Thai value statement, one geometric financial proof, clear start/demo actions and concise local-scope disclosure. Decision Lab and Reports use light Canvas surfaces, a narrow navigation rail, and an asymmetric input/result workspace. | Gives a first-time retail owner a clear narrative and calmer reading surface while keeping a distinct PRONEXIA identity. | Moves between dark Home and light analytical pages; route transition and shared navigation must feel intentional. |
| **B — Analytical Terminal** | Graphite throughout Home and application, Citron for selected/action states, compact persistent navigation, precise alignment and dense result tables/charts. It is a focused analytical workspace, not a trading screen. | Keeps one dark visual environment and foregrounds exact values and comparison structure. | Dark Thai body text, dense tables and many state colors can reduce readability; contrast, spacing and mobile hierarchy need close review. |

Conceptual desktop wireframes (orientation only):

```text
A — Home:       [brand/nav] [Thai proposition + CTA] [labelled comparison proof]
   Workspace:   [light rail] [inputs 4/12] [profit result + chart/table 8/12]
B — Home:       [Graphite nav] [Citron action] [compact fixture proof with exact values]
   Workspace:   [Graphite rail] [inputs] [dense aligned result grid + explicit states]
```

Both historical prototypes covered Home, Decision Lab analysis/comparison/feasibility, Reports list/detail, narrow mobile layout, and loading/empty/error/stale/unknown examples. Static zero, unknown-cost, invalid-input, loss, partial, empty and unbounded examples were labelled fixtures, not live computation. Unknown stock is not unbounded: only an explicit `NOT_APPLICABLE` stock constraint can yield an unbounded interval; omitted/unknown stock remains partial/unknown. A missing required sales quantity is invalid, while an unknown unit cost with a known quantity can produce a partial analysis. Home must explain manual/synthetic inputs and that quantity is not a demand forecast. No rising sales chart, fabricated metric, forecast probability, fake dashboard activity or guarantee is permitted. The prior A/B selection exercise is complete; neither prototype limits the production composition. The prototype review did not establish user preference or product value.

### 11.3 V01 shared design foundation proposal — historical

Use a single semantic token source consumed by production components and the existing showcase. Proposed anchors (not final contrast approval): Graphite `#171D19`, Citron `#D8F675`, light Canvas `#F1F2EE`, white Surface `#FFFFFF`, raised Graphite `#252F28`, and Forest action `#275B3C`. Primary light ink is Graphite; muted light ink `#526158`; primary dark ink `#F1F2EE`; muted dark ink `#B5C2B8`. Use Citron with dark ink. Test every actual text, control, focus, status and chart pair in both directions; the P0 contrast evidence does not certify these V2 combinations.

Metric series are not status colors: Revenue blue `#3B82F6`, Gross Profit green `#22C55E`, Cost amber `#F59E0B`, Inventory violet `#8B5CF6`. Negative values use a signed label and a contrast-tested negative color such as `#B91C1C`; unknown/unavailable is neutral and explicitly labelled, not zero; warning `#E8AC46` uses dark text. Color never carries meaning by itself, and higher revenue or cost is not automatically better or worse. Baseline and scenario remain distinguishable in text, position and, where useful, pattern.

Use the local Thai font fallback observed in the P0 environment (Leelawadee UI/Tahoma) unless an approved self-hosted font is available and tested. Plus Jakarta Sans and Anuphan remain candidates only; verify Thai glyphs, offline availability, weights and licensing before selecting them. Do not load remote fonts or add dependencies for V01. Set Thai-friendly line-height around 1.5–1.7, use tabular numerals for financial columns, keep digits and Thai marks unclipped, and align numeric values consistently. Body copy should remain readable at 15–16 px where practical; metadata should not carry essential meaning alone.

Use one page heading, a skip link and named landmarks. Desktop navigation may use a 216–232 px rail with a 56–64 px collapsed state and a 48–64 px header. At 320/390 px stack inputs and results; at 768 px prefer a balanced stack unless both columns remain readable; from 1024 px use the available analytical grid while limiting long text width at 1440/1920. Touch actions target about 44 px; focus is visible and not covered. Keep a compact 4/8/12/16/24/32/48/64 spacing scale, modest 8–16 px radii and clear section dividers rather than nested cards. Component anatomy should cover primary/secondary/quiet/destructive actions; labelled fields with hints/errors; selected mode/navigation; KPI with unit/sign/status; exact result table; chart with text alternative; loading/empty/error state; confirmation; report metadata/actions. Every action also needs visible hover, active, focus, disabled and pending treatment where applicable. The Home story sequence is proposition → synthetic proof (revenue rises while gross profit falls) → three existing decision tasks → Reports/reuse → assumptions and local scope → one final action. These are design targets to validate in rendered screens, not current measurements.

Financial hierarchy starts with gross profit (signed) and gross margin; Revenue and COGS are secondary, with compatible stock shown when present. Use existing validated results and shared formatters only. Comparison shows baseline, scenario, absolute and relative deltas, and margin change in percentage points. Use a zero baseline and diverging bars for signed values; never use a pie chart for negative amounts. Feasibility distinguishes finite, unbounded, unknown, empty, partial and not-evaluated states; show interval and stock bounds only where authoritative. A table/text equivalent is always available. No trend line, likelihood or fabricated maximum. Historical Reports show their stored versioned snapshot without recalculation, keep input assumptions separate from results, and reuse into a new draft. Save or deletion feedback follows confirmed server outcomes; an uncertain write is not success.

Motion is optional and CSS-first: short 120–160 ms control feedback, 160–220 ms navigation/mode transitions, and 240–320 ms result/chart reveal only for a current result. Never count financial values through false intermediate amounts, hide a CTA until animation completes, or run perpetual motion. Respect `prefers-reduced-motion` by removing nonessential movement. Keyboard navigation, labels, live status, modal focus return, Escape behavior, accessible chart equivalents, 200% text resize and applicable 400% reflow are part of acceptance. Target WCAG 2.2 AA contrast ratios where applicable; manual checks do not establish certification. The V2 review should include keyboard-only and representative screen-reader checks if supported, with exact limits reported.

### 11.4 Consolidated owner decisions

| Decision | Current behavior / alternatives | Recommendation | Compatibility impact | Risk and unresolved choice |
|---|---|---|---|---|
| **A. Home and route** | The integrated P0 baseline used `/` for Decision Lab. The owner approved Home at `/`, Decision Lab at `/decision-lab`, and retained Reports routes. | **Owner approved and implemented** in the V2 local candidate. | Home renders a DB-independent synthetic proof; navigation, route and reuse regressions pass in the current candidate. | The route choice is approved for the local candidate. Visual/product acceptance remains pending. |
| **B. Product framing** | Historical D003 says IT/electronics; the V2 synthetic demo uses Fashion & Apparel. Neither has customer research. | **Owner approved** Fashion & Apparel as the initial synthetic example. | Demo labels only; no financial contract change. | Do not present the example as market validation or evidence of customer fit. |
| **C. Saved-result equality** | The report-integrity mission requires a current-model server recomputation to match the validated reviewed result before a fresh row is inserted; the result is part of full save-intent replay equality. | **Resolved:** mismatch returns 409 REVIEWED_RESULT_MISMATCH with no row; exact intent replays the immutable stored record. | Existing rows have no persisted reviewed-result or policy marker; see the historical compatibility limit in §7. | Verified by isolated PostgreSQL integration and gateway checks recorded in OPERATIONS §12. |
| **D. Inputs during pending save** | The report-integrity mission requires relevant edits and mode/reuse actions to be locked while status is SAVING; unrelated work-area navigation stays available. UNKNOWN preserves the original intent and ID, unlocks draft editing and retries the original request. | **Resolved:** confirmed mismatch invalidates only the still-current submitted evaluation; a newer evaluation remains eligible. | UI lifecycle behavior is tested through browser flows; no contract or storage schema change is required. | The in-memory retry context can still be lost on reload or close; delayed retry after hard delete remains possible. |
| **E. Frontend scoped instructions** | Root `AGENTS.md` and DESIGN already define product, visual and module rules. A separate production token source exists in code, but this is a design inconsistency, not evidence of a repeated instruction failure. R01 also has an untracked generated Next `apps/frontend/AGENTS.md`; it is not a canonical project rule. | Do not add a project-owned frontend `AGENTS.md` now. Keep the UI foundation in DESIGN and root authority in `AGENTS.md`. Add a scoped file only after a repeated, actionable frontend failure shows unique rules are missing. | No implementation impact; the existing R01 file/worktree remains untouched. | A new file now would duplicate policies and risk drifting. Reassess only with concrete evidence after V2 implementation. |

Decisions A and B were approved for the V2 candidate. Decisions C and D were unresolved at the time of V2 verification, then resolved and implemented under PRONEXIA-REPORT-INTEGRITY-001. The V2-era behavior and test evidence remain historical; the current policy, compatibility limit and verification are recorded above and in OPERATIONS §12.

### 11.5 V01 acceptance plan and implementation scope (historical)

The acceptance mapping and proposed allowlist below record the V01 pre-authorization plan. V02–V07 implementation, actual test results and current gate dispositions supersede its “pending” statuses; see [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30).

| Criterion | Required evidence and current V01 disposition |
|---|---|
| VX01 — visual direction | Two inspectable prototypes exist; **owner selection pending**. No visual acceptance claim. |
| VX02 — Home/navigation | Current route tree is recorded; proposal is `/` Home and `/decision-lab`. **Blocked on owner route approval**; later verify links, old root/deep links, keyboard/mobile navigation, DB-free Home and Reports reuse. |
| VX03 — P0 functionality | Prior P0 ledger reports F01/F03–F08 and G02/G03 PASS. V01 did not modify production; rerun affected and full gates on any V2 candidate. |
| VX04 — exact math | Reference cases in §3 and current engine/contracts are the authority. Prior operations evidence reports exact ratios, `−65/9 pp`, `[140,150]`, `[117,150]`, zero/unknown/loss/feasibility cases passing. Prototype values are static fixtures only. |
| VX05 — chart/table/state consistency | No P0 chart is introduced by V01. V2 must keep visible values consistent with one validated result and provide text/table equivalents. Verify zero, unknown, invalid, loss, partial, infeasible, empty, unbounded, no-target and large-value cases; unknown stock must not be presented as unbounded. Prototype fixtures are static only. |
| VX06 — stale/save lifecycle | At V01 entry the two save policies remained unresolved. PRONEXIA-REPORT-INTEGRITY-001 later resolved them; current result eligibility, full-intent replay, mismatch handling and pending-save recovery evidence is in OPERATIONS §12. |
| VX07 — Reports persistence | Prior ledger reports isolated PostgreSQL save/replay/history/detail/reuse/delete/restart PASS. V01 did no DB work. Any Reports change must repeat authorized isolated-test evidence and preserve owner records. |
| VX08 — Thai/responsive/accessibility | P0 G08/M12 has prior reported PASS with limits, including no screen-reader certification. V01 observed one desktop browser size; responsive prototype rules are proposals, not width testing. V2 requires rendered 320/390/768/1024/1440/1920 checks, keyboard/focus/reduced-motion evidence, accessible names, and chart/table alternatives. Manual checks do not establish certification. |
| VX09 — performance | Existing P0 resource observations are in OPERATIONS, not a matched V2 baseline. V01 ran no benchmark. On the exact V2 candidate, collect comparable evidence against the existing baseline and verify no material unjustified regression, unapproved dependencies, or network requests. Reuse representative measurements; no new load-benchmark campaign is implied. Do not infer field Web Vitals from local screenshots. |
| VX10 — mandatory gates | P0 G01–G10 are recorded PASS in OPERATIONS, with historical limits. Exact original DS02 AC10–AC16 remains UNKNOWN. For V2, rerun `npm run verify` on the exact final candidate and obtain independent Sol review; no gate is waived. |
| VX11 — owner/release acceptance | Owner acceptance, visual selection, commercial validation and hosted release remain pending/separate. No source implementation or deployment occurred in V01. |

**Proposed V02–V07 production allowlist, only after owner design/route selection and a separate implementation grant:**

- **V02 shared UI foundation:** `apps/frontend/src/app/globals.css`, `apps/frontend/src/components/ds/primitives.tsx`, and `apps/frontend/src/components/ds/DesignSystemShowcase.tsx`; one semantic token source, shared primitive states and a showcase consuming the same tokens.
- **V03 Home and routing:** `apps/frontend/src/app/page.tsx`, `apps/frontend/src/app/decision-lab/page.tsx` (new route), and `apps/frontend/src/components/WorkspaceShell.tsx`; retain `apps/frontend/src/app/reports/page.tsx`, `apps/frontend/src/app/reports/[id]/page.tsx`, and current report IDs/deep links. Route compatibility and dirty-draft behavior must be decided first.
- **V04 Decision Lab:** `apps/frontend/src/components/DecisionStudio.tsx`, `ComparisonPanel.tsx`, `FeasibilityPanel.tsx`, `DraftTransfer.tsx`, `ReportSaveControl.tsx`, `apps/frontend/src/hooks/useEvaluationLifecycle.ts`, and `apps/frontend/src/lib/format.ts`, limited to presentation and approved interaction semantics. No duplicated formulas or API changes under a visual-only grant.
- **V05 Reports:** `apps/frontend/src/components/ReportsWorkspace.tsx` and `ReportDetail.tsx` plus their existing route pages; preserve pagination, snapshot display, reuse, explicit confirmation and deletion results.
- **V06 regressions:** modify only the existing affected tests, including `apps/frontend/src/lib/format.test.ts`, `tests/e2e/evaluation-lifecycle.spec.ts`, `tests/e2e/reports-persistence.spec.ts` and `tests/e2e/reports-unavailable.spec.ts`. Use synthetic records in the verified isolated test database only under an explicit test/DB grant.
- **V07 final integration:** on the exact candidate, focused regressions, browser review, full root `npm run verify`, build/source identity reconciliation and independent Sol review. Reuse the existing lockfile and local workflow. No new dependency, harness, branch, worktree, backend, contract, schema, migration or hosting change is included.

Main risks are route/draft transfer, stale eligibility during edits, presenting a different stored result from the one reviewed, historical snapshot display, Thai/dark contrast, and mobile data density. If the owner selects result-mismatch rejection, that needs a separate backend/contracts/API scope rather than expanding the frontend allowlist. Keep the existing P0 engine, contracts, persistence model and security boundary unchanged unless separately approved.

### 11.6 Friday target and release options

Friday 2026-12-04 (Asia/Bangkok) is a target, not a time guarantee or permission to cut gates. The V02–V07 candidate has now run the full local gate and the documented loopback production workflow; the current service and handoff evidence is in [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30). Owner acceptance and release decisions remain separate.

If online access is required, the smallest hosted surface would be a nonpersistent synthetic-only demo with save/delete and database access absent. It is not equivalent to P0 Reports and still requires separate authorization for public network exposure, a dedicated isolated deployment, security review and release gates. An access-controlled hosted single-user product could preserve more functionality, but this app has no user authentication and binds backend/database for local use; it needs an approved access boundary, TLS, isolated production data/roles, recovery/operations, budget/region and security verification. Do not expose the current local backend or database. Public persistent multi-user use remains outside P0. No host, budget, domain, access policy or deployment authority is currently established. **Recommendation:** retain local release as the current safe target; decide an online option only in a separately authorized release scope.

### V01 revision record

2026-11-30 — V01 reconciled source-backed route/schema/title/version facts, corrected stale AI-foundation and Global V6 instructions, retained historical P0 evidence, documented unresolved save policies, added the V2 UI foundation/decision package/VX mapping, and produced two isolated static prototypes. Independent Sol review found prototype fixture/state and wording defects; corrected those before owner handoff. Browser rendering remained blocked by local-file policy, so visual quality and rendered accessibility are unknown. The four authorized Markdown changes remain unstaged; no production source, test, config, dependency, DB, service, or Git metadata change was made. Owner direction and all V2 implementation decisions remain pending.

### V02–V07 revision record

2026-11-30 — Owner approved Direction B, the Home/Decision Lab route change, and Fashion & Apparel synthetic framing, then authorized the frontend, affected E2E tests, canonical Markdown and local verification. The V2 candidate implements the shared Graphite/Citron foundation, Home, Decision Lab and Reports presentation while preserving backend, engine, contracts, schema, dependencies and configuration. Exact final verification, loopback browser observations, independent Sol review, screenshot references, two unresolved normative save policies and the uncommitted source identity are recorded in [OPERATIONS](OPERATIONS.md#11-experience-v2-v02v07-local-candidate-2026-11-30). Owner acceptance, commercial validation, screen-reader certification and a matched performance conclusion remain unestablished.

### 11.7 Production design system and rendering principles — continuation

The owner clarified on 2026-11-30 that the two V01 HTML prototypes are retired as production constraints. Their files remain untouched and historical; production quality is judged from the live PRONEXIA implementation. Direction B establishes the approved Graphite/Citron identity, while composition and interactions use independent product design judgment. No new business capability is implied by this system work.

The production system is a coordinated set of runtime rules, not only a token palette or component gallery:

- **Foundations:** semantic brand/surface/text/focus tokens; distinct metric-series, result-state and warning/error tokens; Thai-first font fallbacks; tabular financial numerals; spacing, radii, content-width and motion scales.
- **Interaction grammar:** primary, secondary, quiet and destructive controls; selected navigation and modes; labels, hints and field errors; loading, empty, success, uncertain-write and failure feedback; disabled/pending states; native confirmation dialogs with keyboard focus and return behavior.
- **Decision-page composition:** one task heading, assumptions and provenance before action, inputs separated from authoritative backend results, exact-value tables and bounded explanatory charts, and explicit limitations. Responsive rules preserve readable input/result order, compact navigation and scrollable dense tables without page-wide overflow.
- **State contract:** a result is current only for the inputs and request that produced it; material edits clear stale results and save eligibility. Decision Studio remains mounted when navigating between Home, Decision Lab and Reports so an in-progress local draft is preserved. Report snapshots remain historical; reuse creates a draft and does not evaluate or save automatically.
- **Data-visualization contract:** native text/table values remain authoritative. Geometry uses only bounded display coordinates; chart labels and exact ratios remain in DOM text. Pattern, position, label and color jointly distinguish cost, gross profit, baseline and scenario. A chart must not imply demand, probability, a forecast, net profit or causality.
- **Rendering contract:** decorative motion is brief, selection-driven, visibility-aware and optional. Reduced-motion users receive a static state. Canvas is enhancement only: exact inputs and the CSS/DOM bar remain available if Canvas, observers or rendering context are unavailable. No financial amount is drawn as a changing animation.

The new Home financial bar uses a small original 2D Canvas texture: diagonal strokes for cost, dots for gross profit and a short selection emphasis. It caps device pixel ratio at 2 and backing pixels at 1 million, pauses animation when the document or bar is out of view, observes resizing and reduced-motion preference, handles context loss, and disconnects listeners/observers on cleanup. The bar segments and figures remain native DOM; Canvas contains no labels, values or interaction. WebGL is deliberately not used for a two-segment financial comparison: its extra context, shader and lifecycle complexity has no demonstrated user value here. The current E2E suite checks exact relative bar geometry, accessible fallback semantics and reduced-motion state; full runtime verification is recorded in OPERATIONS.

OpenBot was studied only as a design and rendering reference. The current [public homepage](https://openbot.run/) presents a direct product proposition, an interactive application preview and successive sections about agent collaboration, local data, workflows and team use. This text/page-structure review does not establish the live animation's visual quality or runtime behavior. The pinned [landing source](https://github.com/nightly-labs/openbot/tree/8e77a4271a79f86796391f77fae68cf38c6255a5/apps/auth-api/src/components/landing) was reviewed for rendering architecture: seeded procedural Canvas with a 320-node bound; lifecycle controls for reduced motion, document/intersection visibility, resize, DPR/pixel budget, fallback and cleanup; and a WebGL2 glass-lens effect with capability checks, a 5-megapixel budget, context-loss handling and disposal. `LandingAppPreview.tsx` validates message origin and iframe source and cleans up listeners/work; this source review did not establish a timeout/retry fallback. Transferable ideas are a clear proposition, product-tied proof, staged explanation, bounded rendering and deliberate lifecycle handling. PRONEXIA applies only those general principles through its original small Canvas texture; no OpenBot code, shader or asset was copied. The pinned project uses the [PolyForm Noncommercial License 1.0.0](https://github.com/nightly-labs/openbot/blob/8e77a4271a79f86796391f77fae68cf38c6255a5/LICENSE). These inspections are design/engineering reference, not comparative product testing.

### 11.8 Product vision beyond P0 — recovered capability map, not implementation authority

The existing D001–D010 material, product-design handoff, roadmap and owner-supplied V2 handoff describe a longer product vision. The feature IDs below are recovered from those existing documents; this summary neither creates new requirements nor authorizes implementation. Original D001–D005 wording and some historical acceptance wording remain unavailable as stated above.

| Horizon | Recovered capability group | Current evidence / remaining gap |
|---|---|---|
| P0 | F01/F03–F08: manual or synthetic entry; exact financial analysis; what-if; target feasibility; baseline comparison; explainability; save/history/detail/reuse/confirmed delete | Implemented in the local product. Current verification, resolved save policies and historical-row compatibility limit are in OPERATIONS §12; earlier V2 evidence is retained in §11. |
| P1 | F02/F09/F10/F11/F12/F14: products; inverse price; sensitivity; stress cases; CSV import; report export | F09 (`modelVersion 1.2.0`) and F10 (`modelVersion 1.3.0`) are implemented and verified with isolated `pronexia_test` and local `pronexia_dev` persistence. F02/F11/F12/F14 remain deferred. |
| P2 | F13/F15/F16: owner overview; actual outcome tracking; user accounts/workspaces | No actual outcomes or user/workspace domain is present. Accounts require an explicit access-control and data-ownership design. |
| P3 | F17/F18/F19: forecast; multi-product optimization; POS integration | No demand data, calibration, forecast or cross-product optimizer exists; no POS connector or source-data contract exists. These require separate product and evidence decisions. |

### 11.9 F10 Sensitivity Analysis (`analysisType: "SENSITIVITY"`, `modelVersion: "1.3.0"`)

- **Scope:** Single-product, deterministic, one-at-a-time sensitivity analysis over `UNIT_PRICE`, `UNIT_COST`, or `SALES_QUANTITY` while holding all non-swept baseline assumptions fixed.
- **Inputs:** Baseline (`unitPriceSatang`, required known `unitCostSatang`, `salesQuantity`, `availableStock` with `quantityEvidence: "ASSUMPTION"`), one sweep axis with `3–21` strictly ascending, unique points including the baseline axis value exactly once (all within existing domain bounds: price/cost `<= 10^12` satang, quantity `<= 10^9`, horizon `1–366` days), and optional signed `minimumGrossProfitSatang` (`null` means no target, not zero).
- **Exact Mathematics:** Reuses `evaluateCase` per point using `BigInt` satang and reduced exact ratios (`M = G / R` when `R > 0`, else `null`). Computes `deltaGrossProfit = G_i - G_baseline`, `deltaMarginPP = 100 * (M_i - M_baseline)` (`null` if either margin is undefined), and `targetHeadroom = G_i - T` (`MET` if `>= 0`, `NOT_MET` otherwise; `null` / `NOT_SELECTED` when `T` is `null`).
- **Model Compatibility & Persistence:** `modelVersion 1.3.0` (`schemaVersion 1`) supports `ANALYSIS`, `COMPARISON`, `FEASIBILITY`, `INVERSE_PRICING`, and `SENSITIVITY`; historical `1.0.0`, `1.1.0`, and `1.2.0` (`INVERSE_PRICING`) snapshots remain readable and replayable without recomputation. Stored in `experiment_runs` with `experiment_runs_analysis_type_check` extended to include `'SENSITIVITY'`. No demand elasticity, forecasting, probability, or optimization is modeled.


## Historical Production Living Design System & AI Reuse Rules (2026-12-01)

Readiness labels below are dated implementation claims; current FE-01 ownership and approved target take precedence.

- **Canonical UI Entrypoint:** Always inspect and import shared primitives from `apps/frontend/src/ui/index.ts` (and semantic dark-monochrome tokens from `apps/frontend/src/app/globals.css`) before creating new UI components.
- **Interactive Reference:** `/design-system` exposes all 15 Living Design System categories (`01 Design Foundations` through `15 Usage & Engineering`) with explicit readiness badges (`PRODUCTION`, `READY_FOR_REUSE`, `SPECIFIED`).
- **Boundaries:** Keep financial math in `apps/backend/src/engine/`, contracts in `packages/contracts/`, and domain-specific feature components inside `apps/frontend/src/features/<feature>/`. Do not introduce parallel UI libraries, external font fetches, or duplicate token hex values.


## Historical Media Manifest & M5 Generation Briefs (2026-12-01)

**Superseded creative direction:** The dark-only concepts, paths, budgets and component ownership in this table are historical proposals, not active artwork approval, proof of present slots, generation authorization or publication rights. Recover current references and verify actual source and rights for FE-03.

The prior M4 record described runtime media slots using `MediaSlot` (`apps/frontend/src/ui/MediaSlot.tsx`) with `videoSrc -> imageSrc -> placeholder` fallback priority, `focalPoint`, `prefers-reduced-motion`, and `IntersectionObserver` pause/cleanup. Final creative media generation is **NOT** part of M4 and is deferred to M5.

### 11.1 Historical proposed Home media slots (4 slots)
| Asset ID | Component & Label | Desktop / Mobile Box | Fit & Focal Point | Target Asset Path | Format & Budget | English Generation Brief (Dark Monochrome + Citron) |
|---|---|---|---|---|---|---|
| `HOME-HERO-BG` | `home-page.tsx` · `HERO MOTION VIDEO` | `1440×820` (`16:9` full-bleed) / `390×680` (poster fallback) | `object-cover` · `center` | `/media/home/hero-bg.mp4`, `/media/home/hero-bg-poster.webp` | MP4/WebM `8–12s ≤2.5 MB` + WebP poster `≤180 KB` | Slow atmospheric dark-studio architectural retail motion on obsidian `#0B0B0C` backdrop with subtle warm-graphite reflections and soft depth of field; zero baked text, zero logos, high legibility behind foreground white typography. |
| `HOME-HERO-FG` | `home-hero.tsx` · `FOREGROUND PRODUCT RENDER` | `640×400` (`16:10`) / `358×224` (`16:10`) | `object-contain` · `center` | `/media/home/hero-fg.webp` | Transparent WebP/PNG `1600×1000 ≤350 KB` | Crisp studio-lit retail decision-intelligence hardware/apparel merchandising composition isolated on transparent alpha, tuned for `#111113` surface with subtle `#D5FF40` rim highlight; no baked text. |
| `HOME-EDITORIAL-01` | `home-capabilities.tsx` · `RETAIL EDITORIAL IMAGE` | `600×375` (`16:10`) / `358×224` (`16:10`) | `object-cover` · `center 35%` | `/media/home/editorial-01.webp` | WebP `1280×800 ≤250 KB` | Modern multi-category retail store floor and merchandising studio in moody architectural lighting, showing organized shelving, inventory tags, and store operations; dark charcoal palette, zero text overlays. |
| `HOME-REPORTS-MOCK` | `home-reports-story.tsx` · `PRODUCT MOCKUP` | `600×375` (`16:10`) / `358×224` (`16:10`) | `object-cover` · `top center` | `/media/home/reports-mock.webp` | WebP `1280×800 ≤250 KB` | Clean high-resolution editorial visual of a dark-mode retail profitability & scenario comparison workspace on a minimalist dark desk, dark monochrome `#111113` UI aesthetic with `#1E8E4A` profit accents; no fake forecast claims. |

### 11.2 Approved 12-SKU Apparel Demo Inventory (`scripts/seed-products.mjs`)
Reconciled verbatim against `SEED_PRODUCTS` in `scripts/seed-products.mjs`. All 12 SKUs currently render via `DsProductThumbnail` (deterministic category-coded monogram + `failedSrc === src` image recovery). Target M5 thumbnails: `1:1` (`512×512` WebP `≤80 KB` each, `object-cover`, `focalPoint: center`, neutral dark studio backdrop `#19191D`, soft directional key light, zero baked text).

| SKU | Product Name | Category | Seed Price / Cost (THB) | Target Asset Path | English Generation Brief |
|---|---|---|---|---|---|
| `TEE-001` | Classic Cotton Tee | T-Shirts | 2,000.00 / 1,300.00 | `/media/products/sku-tee-001.webp` | Premium crew-neck heavyweight cotton t-shirt in matte charcoal, ghost-mannequin studio shot on `#19191D` backdrop. |
| `TEE-002` | Oversized Graphic Tee | T-Shirts | 890.00 / 420.00 | `/media/products/sku-tee-002.webp` | Relaxed drop-shoulder oversized t-shirt in washed off-black with minimal abstract geometric print, studio shot on `#19191D`. |
| `DEN-001` | Straight Denim | Denim | 2,490.00 / 1,450.00 | `/media/products/sku-den-001.webp` | Straight-leg raw dark indigo denim jeans laid flat with crisp selvedge cuff detail, studio shot on `#19191D`. |
| `DEN-002` | Selvedge Denim Jacket | Denim | 3,290.00 / 2,050.00 | `/media/products/sku-den-002.webp` | Structured dark indigo selvedge denim trucker jacket with matte metallic buttons, ghost-mannequin studio shot on `#19191D`. |
| `HOD-001` | Everyday Hoodie | Hoodies | 1,690.00 / 950.00 | `/media/products/sku-hod-001.webp` | Minimalist pullover cotton fleece hoodie in deep slate-black, structured hood, studio product shot on `#19191D`. |
| `HOD-002` | Heavyweight Zip Hoodie | Hoodies | 2,290.00 / 1,350.00 | `/media/products/sku-hod-002.webp` | Heavyweight full-zip fleece hoodie in obsidian charcoal with brushed gunmetal zipper, studio product shot on `#19191D`. |
| `SHR-001` | Oxford Shirt | Shirts | 1,590.00 / 850.00 | `/media/products/sku-shr-001.webp` | Tailored long-sleeve Oxford button-down shirt in crisp ash-white, ghost-mannequin studio shot on `#19191D`. |
| `SHR-002` | Linen Relaxed Shirt | Shirts | 1,890.00 / 1,050.00 | `/media/products/sku-shr-002.webp` | Breathable relaxed-fit woven linen shirt in warm stone grey, natural fabric texture visible, studio shot on `#19191D`. |
| `TRS-001` | Tailored Trousers | Trousers | 2,190.00 / 1,250.00 | `/media/products/sku-trs-001.webp` | Clean pleated tailored wool-blend trousers in charcoal black, crisp front crease, studio shot on `#19191D`. |
| `TRS-002` | Cargo Trousers | Trousers | 1,790.00 / 1,020.00 | `/media/products/sku-trs-002.webp` | Structured utility cargo trousers in dark olive-graphite with low-profile side pockets, studio shot on `#19191D`. |
| `ACC-001` | Canvas Tote | Accessories | 490.00 / 220.00 | `/media/products/sku-acc-001.webp` | Heavyweight structured natural-black canvas tote bag standing upright, clean stitched handles, studio shot on `#19191D`. |
| `ACC-002` | Everyday Cap | Accessories | 590.00 / 260.00 | `/media/products/sku-acc-002.webp` | Unstructured 6-panel brushed cotton twill cap in matte obsidian black, three-quarter angle studio shot on `#19191D`. |
