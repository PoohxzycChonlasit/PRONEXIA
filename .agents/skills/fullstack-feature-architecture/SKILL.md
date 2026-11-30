---
name: fullstack-feature-architecture
description: Organize Next.js App Router and NestJS features by meaningful page composition, cohesive UI and lifecycle ownership, typed API boundaries, domain services, Prisma/PostgreSQL persistence and safe database seeds. Use for material feature implementation, refactoring, or architecture review in either part of this stack, including data-backed workflows. Not for unrelated stacks, copy-only changes, or infrastructure-only work.
metadata:
  version: "1.1.0"
  provenance: "Original guidance inspired by pinned earth824 DNC02 Fakebuck web and API snapshots; see references/source-study.md"
---

# Full-stack feature architecture

Make product behavior easy to find, change and verify. Do not optimize file counts or imitate a reference repository mechanically.

## Apply

Follow the active owner grant, repository requirements, global operating contract and mandatory gates. This skill adds no authority and does not replace existing skills.

Recover the affected feature and actual request path. Use the existing version-matched framework, codebase-design, React performance, Prisma, security and testing guidance where applicable. Read only what the task needs:

- `references/nextjs.md`: frontend composition and interaction ownership.
- `references/nestjs-data.md`: backend, contracts, schema or seeds.
- `references/source-study.md`: pinned Fakebuck observations when selecting or challenging a pattern; not a routine full-repository fetch.
- `references/verification.md`: change-locality and applicable acceptance checks.

## Compose the feature

- Let a route page express its intent: page-specific headings, copy, layout and meaningful component composition belong there by default. Keep a thin route when it preserves a real boundary. Never replace a monolithic page with a renamed monolithic workspace.
- Extract meaningful UI, independent behavior and real reuse, not every element or string. Keep simple state inline. Keep coupled request, pagination and mutation state under one coherent owner.
- Separate endpoint mechanics from presentation when useful. Retain the existing gateway and runtime contracts. Server/Client placement follows actual interactivity, data security and lifecycle needs, not a folder template.
- NestJS modules express feature ownership; controllers handle HTTP, services coordinate workflows, pure domain logic owns calculations, and Prisma-backed persistence owns stored records. Reuse existing seams; do not require generic repositories or layers without a concrete need.

## Place data deliberately

Literal UI copy is legitimate. Stable rules belong to their owning domain/configuration/contract. Persistent mutable business records belong in approved database models. Render actual API data, never fake success or fallback records. Seed persistent demo workflows explicitly, with verified targets, provenance, deterministic content and non-destructive reruns. Keep isolated fixtures and intentionally offline examples. Preserve analytical snapshots and the authoritative engine where required.

## Deliver

Apply the smallest authorized feature change. Use existing tests, mandatory review and evidence rules. Verify that change ownership is discoverable, behavior is preserved, and actual data-backed paths work where claimed. Resolve conflicts in favor of approved requirements and safety; report blockers rather than inventing new layers or relaxing gates. Demonstrate concrete application in the diff and verification evidence, not a separate ceremonial report. Do not start unsolicited refactoring or install dependencies.
