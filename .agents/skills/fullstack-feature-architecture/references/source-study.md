# Source study and transfer decisions

Research date: 2026-12-01. Pinned DNC02 reference pair from the same GitHub owner, selected to avoid mixing course generations. Read-only source study; no installation, build, runtime audit, or test execution. Selected implementation files and complete tracked file inventories inspected; not an exhaustive line-by-line audit. No endorsement or authorship by the reference author is claimed. No upstream code/assets included in this package. API package declares UNLICENSED and neither inspected tree lists a LICENSE file; public access is not a reuse license. Use independently authored implementations, preserve provenance, and obtain permission for any actual upstream code redistribution.

## Frontend — observed evidence

Base: https://github.com/earth824/dnc02-fakebuck-web/tree/4d7784f672682efcae1798e2e6ed31db54d1021f

| Source path (relative to pinned root) | Observed pattern | Transfer |
|---|---|---|
| `src/app/(main)/friends/page.tsx` | Route metadata, async data loading, empty branch and direct heading, 38 lines in inspected source | Keep route intent and composition visible; no mandatory line target |
| `src/app/(main)/friends/find/page.tsx` | Same list component in a distinct route with distinct copy | Reuse behavior and UI where requirements actually overlap |
| `src/app/(main)/friends/layout.tsx` | Shared navigation and layout | Use route layout for real shared structure |
| `src/components/features/friend/UserList.tsx` | Typed list-to-card composition | Typed props and cohesive display units |
| `src/components/features/friend/UserCard.tsx` | User display and action composition | Preserve card responsibility, not social-domain details |
| `src/components/features/friend/ActionButton.tsx` | Client transition and action callback | Local interactive state; improve visible error handling where needed |
| `src/components/features/friend/FriendActionMap.tsx` | Typed relationship-to-action map | Reuse typed mappings for repeated UI variants only |
| `src/lib/api/friend.api.ts` | Named domain API functions | Keep endpoint knowledge separate from UI |
| `src/lib/api/api-fetch.ts`, `auth-fetch.ts` | Shared serialization/transport, server session access | Reuse transport pattern but validate runtime responses and preserve target trust boundary |
| `src/lib/actions/friend.action.ts` | Server-side actions and redirect after mutation | Use only if compatible with target; do not force Server Actions |
| `src/lib/schemas/auth.schema.ts`, `src/components/features/auth/LoginForm.tsx` | Zod schema, inferred types, form validation and pending state | Prefer one authoritative contract and existing form tools |
| `src/components/features/profile/AvatarUploadDialog.tsx` | Isolated interactive dialog | Adopt lifecycle ownership, not exact upload implementation |
| `src/app/(main)/profile/[[...targetUserId]]/page.tsx` | Parameter/session resolution and delegation to ProfileHeader | A thin page is legitimate when delegation is meaningful |
| `package.json` | Next 16.2.10, React 19.2.4, TypeScript, Zod, form and UI dependencies | Keep target's pinned dependencies; reference is not a version recommendation |

## Backend — observed evidence

Base: https://github.com/earth824/dnc02-fakebuck-api/tree/6b66bce9cf2cf7f13ee233c819277458bce18d31

| Source path | Observed pattern | Transfer |
|---|---|---|
| `src/app.module.ts` | Composition root imports config/database/auth/user/friend; APP_GUARD | Feature module boundaries and policy-owned security |
| `src/friend/friend.module.ts` | Registers controllers and services, exports FriendService | Limit cross-feature interface |
| `src/friend/friend.controller.ts` | HTTP decorators, UUID parsing, injected service | Thin HTTP boundary |
| `src/friend/friend.service.ts` | Feature-specific Prisma read/delete and relationship logic | Keep business queries with feature owner |
| `src/friend/friend-request.service.ts` | Reject self request, createMany paired rows, map P2002/P2003, state-conditioned updates | Enforce transitions and map expected persistence conflicts; test concurrency |
| `src/user/user.module.ts`, `src/auth/auth.module.ts` | Feature DI, imported hash/JWT/upload dependencies | Separate actual infrastructure from business modules |
| `src/auth/guards/auth.guard.ts`, `auth.service.ts` | Guard and credential verification, password omission | Central access boundary, safe response projection; no new auth scope |
| `src/config/env.validation.ts`, `src/main.ts` | Zod env check and global validation setup | Fail early, avoid exposing configuration secrets |
| `src/database/database.module.ts`, `prisma.service.ts` | Central PrismaPg provider with typed config | Reuse one approved connection provider; avoid defaulting to global modules |
| `prisma/schema.prisma` | User UUID, unique email; Friend directed pairs with relations and unique composite pair | Derive relational constraints from business domain; do not copy mirrored social-graph design |
| `prisma.config.ts` | Schema, migrations directory and datasource configured | Match target Prisma version and guarded migration workflow |
| `test/app.e2e-spec.ts` | Scaffold-style root Hello World check | A test file alone is not evidence of verified application behavior |

## Findings not to canonize

- API `apiFetch<T>` casts parsed JSON or text to `T`; this does not verify schema or response identity. Error JSON parsing is assumed. Prefer runtime validation, bounded responses and explicit failures.
- UserModule/FriendModule and services use mutual forwardRef; this is a real dependency cycle, not a desired architecture standard. Prefer avoiding new cycles.
- Reference ActionButton awaits an action but does not visibly render the returned error result in that component. Preserve a clear error path in target code.
- AvatarUploadDialog creates object URLs during rendering; cleanup is not shown in the inspected component. Use an explicit lifecycle when implementing this behavior.
- Prisma known error imports use a generated internal path in inspected services; avoid making internal generated APIs a dependency of new application code.
- Frontend Zod form validation and backend DTO classes are independently defined. In a monorepo with existing shared runtime contracts, retain that single authority; do not replace it with duplicate DTOs.
- The reference schema contains two business models, User and Friend. Its directed relationship duplication is domain-specific, not a general ERD pattern. Do not reuse its data model in retail software.
- No tracked migration SQL, seed script or CI workflow found in the inspected API tree; no comprehensive executed test evidence established. The root E2E check appears scaffold-oriented. This is a teaching reference, not proven production readiness. The skill adds safe migration/seed and verification rules because the user's projects need them, not because the reference demonstrates them.

## PRONEXIA transfer example

At checkpoint https://github.com/PoohxzycChonlasit/PRONEXIA/tree/f78c868da6512e0ebfdfea069282076023e836e0, `apps/frontend/src/app/reports/page.tsx` delegates to `ReportsWorkspace.tsx`, which owns page header, list requests, pagination, request cancellation, delete recovery, table and dialog. A sensible future seam is route-specific shell plus a cohesive client list coordinator and independent table/dialog/transport responsibilities. Do not make this a new unsolicited rewrite. Preserve existing gateway, exact snapshot contracts, focus behavior and tested report lifecycle. Home R01 is not rejected just for having a thin route: it composes actual feature sections behind that route. Evaluate change locality.

Persistent business data is an owner requirement; PRONEXIA currently has `experiment_runs` and no catalog table in this checkpoint. Seed reports only after database readiness and explicit authority; future product seeds belong to authorized catalog work. No changes to product scope or migration gates are granted by this document.

## Independent standards consulted

- https://agentskills.io/specification
- https://learn.chatgpt.com/docs/build-skills
- https://nextjs.org/docs/app/getting-started/server-and-client-components
- https://nextjs.org/docs/app/guides/backend-for-frontend
- https://nextjs.org/docs/app/guides/data-security
- https://docs.nestjs.com/modules
- https://docs.nestjs.com/fundamentals/circular-dependency
- https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/seeding
- https://www.prisma.io/docs/cli/v7/migrate/deploy
