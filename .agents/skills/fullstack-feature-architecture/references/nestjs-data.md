# NestJS and persistent data ownership

Fakebuck separates feature modules, HTTP controllers, services, database configuration and real infrastructure. Transfer the responsibility model, not its auth stack, social data model or dependency cycles.

| Concern | Owner |
|---|---|
| Route, status, request parsing | Controller / approved transport adapter |
| Workflow, authorization, business transitions | Feature service |
| Deterministic domain rules | Domain/engine |
| Queries and transaction scope | Feature service or cohesive persistence module |
| Connection and environment validation | Approved database/configuration provider |
| External provider details | Infrastructure adapter when actually needed |

Keep AppModule a composition root as features grow. Use constructor DI and limited exports. Avoid new cycles, routine forwardRef, generic repositories and duplicate DTO authorities. Use approved shared runtime schemas; Nest DTOs may adapt them. Project only authorized response fields and use supported public Prisma APIs. Reuse existing connection providers and least privilege. Do not change package versions or trust boundaries to match Fakebuck.

## Schema and snapshots

Design tables, keys, constraints, indexes and delete semantics from actual authorized data needs. No empty future tables. Preserve historical evidence independently of mutable catalog records. In financial projects follow the approved exact money, ratio, bounds and missing-value contracts. Check physical numeric bounds (PostgreSQL bigint is signed 64-bit); do not assume JavaScript BigInt has the same limit. Preserve supported snapshot versions and replay behavior. Keep database-independent evaluation independent where required.

## Seed policy (original owner-requested addition)

Fakebuck's inspected tree does not include tracked seed scripts. For authorized persistent demos:

1. Distinguish synthetic demo data, isolated test fixtures and real observations. Reuse the approved seed command and database guards; verify live target, role, isolation and migration readiness before writes. Do not infer disposability from a DB name.
2. Use stable seed keys and deterministic business inputs. Record ownership with existing suitable metadata or an approved seed identity manifest; a matching ID alone does not prove ownership. Insert missing records only. Skip known existing seed records without overwriting edits; stop on unknown ownership conflicts. Never silently upsert or delete user records. Handle concurrency using appropriate DB constraints/transactions; verify reruns.
3. Generate analytical outputs using the authoritative engine and approved save invariants, preferably the existing service/API. Do not bypass validation or enter invented financial totals. Do not imply synthetic observations are actual sales.
4. Verify real API/UI reads, constraints, absence of duplicates, preservation of existing data and target refusal. Cleanup only authorized seed-owned records. No implicit startup or production seeding. Follow existing backup and mutation permissions.

Use the project's migration policy. Investigate unexplained ledger/schema discrepancies; do not rewrite applied history or checksums to manufacture agreement. Do not apply migrations, reset, restore or create databases without applicable grants. A backup checksum is not restore proof.

Use installed Prisma/version guidance for commands, NestJS guidance for modules and validation, and existing security/testing skills for controls. Official references: https://docs.nestjs.com/modules ; https://docs.nestjs.com/fundamentals/circular-dependency ; https://docs.nestjs.com/techniques/validation ; https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding .
