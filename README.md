# PRONEXIA — Local Portfolio Decision MVP

Retail Decision Intelligence & Simulation | Local-first portfolio MVP.

## Delivery scope

PRONEXIA is a local, single-user decision tool for manually entered retail business assumptions and explicitly synthetic demo data. The approved P0 scope includes financial analysis, one-scenario comparison, target feasibility, explanations, and saved history with reports, reuse and confirmed deletion.

It is not a POS, ERP, accounting system, demand forecast or AI recommendation product. It does not use external APIs, customer data, accounts or multi-user access. Public exposure and deployment are out of scope. Synthetic software checks do not establish customer value or business validity.

## Current status

The canonical local workspace has partial scaffolding: workspace manifests, shared contract schemas and tests, deterministic engine code and tests, and a Prisma schema. Frontend and backend product workflows, migrations, persistence/history/report flows, and integrated security/E2E acceptance remain incomplete. This AI-foundation mission establishes no application launch, build, or test result.

This foundation checkpoint publishes documentation and pinned AI engineering references only. It excludes application source, manifests, schemas, tests, environment files, and runtime data, so it is not an executable product release. See [current state and evidence](docs/START_HERE.md).

## Local setup (Windows)

This foundation-only checkpoint is not an application distribution and contains no application install or launch command. The full local workspace has root scripts but no root lockfile or installed dependencies; clean installation, launch, database integration, builds, and product tests are not verified here. Do not infer a runnable product from the reference documents. Product setup requires an authorized implementation task and a verified lockfile/database target; see [engineering operations](docs/OPERATIONS.md).

## Workspace and AI foundation

The full local project is organized around frontend, backend, shared contracts, and existing canonical project documents. Its approved boundaries, formulas, runtime contracts, and open decisions are in [DESIGN](docs/DESIGN.md). The [operations guide](docs/OPERATIONS.md) records engineering, security, data, and validation gates.

AI workflows start with [AGENTS.md](AGENTS.md) and [START_HERE](docs/START_HERE.md). The [dependency index](docs/DEPENDENCIES.md) records official version-matched references and pinned repository-scoped skills under [`.agents/skills/`](.agents/skills/). Load a skill only when its task trigger applies; it grants no additional scope or safety authority.

The foundation publication allowlist is limited to this README, AGENTS.md, .gitignore, existing project docs, and the installed skills with their notices and references. Application code and runtime files are intentionally excluded.
