# Dependency and official documentation index

## Technology freshness and compatibility

For an authorized application dependency selection, use the latest stable, supported versions that are mutually compatible at that execution time. Check official package registries, engine and peer dependency metadata, official version-specific documentation, support matrices, and release notes. Verify the framework, runtime, adapters, plugins, type packages, and build/test tools as one set. Do not rely on model recall, silently downgrade, or suppress resolver errors; explain incompatibilities and choose a compatible set with evidence. Keep resolved versions in the single root lockfile rather than duplicating a full version inventory here.

Use version-matched official documentation for code examples and APIs. Apply the same freshness check to AI skills, development tools, and engineering practices, while retaining pinned skill provenance and licenses. Freshness review does not automatically authorize dependency or skill updates. Load a skill only when its task trigger applies and its scope fits the current owner mission; see [repository-scoped skills](#repository-scoped-ai-skills) and [project instructions](../AGENTS.md).

At the 2026-11-28 workspace review, the root manifest declared Node `>=24.11 <25` and npm `>=10`; local Node `24.15.0`, npm `11.12.1`, and Git `2.55.0` were observed. The app manifests declare Next.js `^16.4.6`, React `^19.3.1`, NestJS `^11.2.12`, Prisma `^7.10.1`, and their associated packages. These are declared ranges and local observations, not a claim that the toolchain is the latest or proof of compatibility. The root `package-lock.json` (385,565 bytes) and `node_modules/` directory were present in the canonical checkout on 2026-11-30; this supersedes the old “no lockfile or installed dependencies” statement in the 2026-11-28 review. Presence does not prove a clean installation or current package compatibility. The previous P0 `npm run verify` and build results are recorded in [OPERATIONS](OPERATIONS.md#10-readiness-acceptance-current-local-evidence). V01 did not install, resolve, build, or test. Dependency changes and migrations remain separately authorized operations.

### Dated freshness check (2026-11-28)

- **Runtime:** The [Node release schedule](https://nodejs.org/en/about/previous-releases) shows Node 26 entered LTS in October 2026 and Node 27 is Alpha. Current Node 24 documentation is at 24.22.3; the project engine range excludes Node 26, and observed Node 24.15.0 is behind the current 24.x patch. npm's [CLI 12 workspaces documentation](https://docs.npmjs.com/cli/v12/using-npm/workspaces/) identifies CLI 12.2.3 as latest, while local npm 11.12.1 was observed. The installed runtime is still on a supported LTS line, but the project toolchain is not aligned with the latest LTS major. Resolve Node/npm and application compatibility in the next authorized product mission.
- **Database:** [PostgreSQL 19](https://www.postgresql.org/about/news/postgresql-19-released-3449/) was released on 2026-11-19 and is the current major; [PostgreSQL 18 remains supported](https://www.postgresql.org/support/versioning/) through November 2030. Existing PostgreSQL 18 references are historical project/environment guidance, not a latest-version decision. Re-evaluate the target and migration path before database implementation; do not migrate in this foundation mission.
- **Framework and developer tools:** Official npm registry `latest` tags checked for this documentation pass report [`@nestjs/core`](https://registry.npmjs.org/%40nestjs%2fcore/latest) 12.6.3 versus the declared 11.2.12 range, [TypeScript](https://registry.npmjs.org/typescript/latest) 7.0.2 versus `~5.9.3`, [ESLint](https://registry.npmjs.org/eslint/latest) 10.16.0 versus 9.39.5, and [`@types/node`](https://registry.npmjs.org/%40types%2fnode/latest) 26.6.11 versus `^24.10.0`. The same check found the declared [Next.js](https://registry.npmjs.org/next/latest) 16.4.6, [React](https://registry.npmjs.org/react/latest) 19.3.1, [Tailwind CSS](https://registry.npmjs.org/tailwindcss/latest) 4.3.5, [Zod](https://registry.npmjs.org/zod/latest) 4.6.7, [Vitest](https://registry.npmjs.org/vitest/latest) 5.1.2, [`@playwright/test`](https://registry.npmjs.org/%40playwright%2ftest/latest) 1.65.1, and [`pg`](https://registry.npmjs.org/pg/latest) 8.23.1 match the registry's current stable `latest` versions at that time. Matching registry tags do not establish compatibility across the full dependency set.
- **Prisma:** [`@prisma/client`](https://registry.npmjs.org/%40prisma%2fclient/latest) and [`@prisma/adapter-pg`](https://registry.npmjs.org/%40prisma%2fadapter-pg/latest) currently publish stable 7.10.1; Prisma 8.0.0-rc.36 is a release candidate, not a stable selection. [Prisma's official v7 documentation](https://www.prisma.io/docs/orm/v7) says v7 remains fully supported. Continue to use the pinned v7 skill references for the current declared major and recheck official release status before future work.

These dated observations are evidence for deferring a compatibility decision, not an upgrade recommendation or compatibility pass. Verify exact package versions, peer/engine ranges, official version-specific APIs, support status and release notes together before any authorized application change. Do not silently downgrade or suppress resolver errors.

| Area | Current project context | Official reference |
|---|---|---|
| Runtime and workspaces | The current Node engine range permits only 24.x; observed local versions are not current-version recommendations. | [Node.js 24 API](https://nodejs.org/docs/latest-v24.x/api/), [Node.js release schedule](https://nodejs.org/en/about/previous-releases), [npm CLI 12 workspaces](https://docs.npmjs.com/cli/v12/using-npm/workspaces/), [npm CLI 11 workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces/) |
| Frontend | Next.js 16 and React 19 ranges are declared; exact selected versions are in the root lockfile. V01 did not re-resolve or test compatibility. | [Next.js 16 upgrade and API changes](https://nextjs.org/docs/app/guides/upgrading/version-16), [React versions and releases](https://react.dev/versions) |
| Language | TypeScript is declared in the root and workspace manifests; exact selected packages are pinned by the root lockfile. Compatibility still requires version-matched verification after any authorized change. | [TypeScript documentation](https://www.typescriptlang.org/docs/) |
| Backend | NestJS 11 and RxJS 7 ranges are declared; exact selected packages are pinned by the root lockfile. Check Node and RxJS compatibility before any authorized change. | [NestJS 11 first steps](https://docs.nestjs.com/v11/first-steps), [NestJS version compatibility](https://docs.nestjs.com/faq/versions) |
| Runtime contracts | Zod is the existing shared-schema package; keep one authoritative schema source. | [Zod documentation](https://zod.dev/) |
| Styling | Tailwind CSS 4 is declared; shadcn/ui remains optional and should be added only if the implemented UI benefits from it. | [Tailwind CSS documentation](https://tailwindcss.com/docs), [shadcn/ui documentation](https://ui.shadcn.com/docs) |
| Database | The P0 operations ledger records PostgreSQL 18.4 and isolated dev/test databases and roles. V01 did not reconnect or check current listener availability. Prisma ORM 7 and its PostgreSQL adapter are pinned in the root lockfile; no V01 compatibility check was run. Re-evaluate the target before any separately authorized selection or migration. | [PostgreSQL 19 release](https://www.postgresql.org/docs/19/), [PostgreSQL 19 announcement](https://www.postgresql.org/about/news/postgresql-19-released-3449/), [PostgreSQL 18 documentation](https://www.postgresql.org/docs/18/), [Prisma ORM 7 documentation](https://www.prisma.io/docs/orm/v7) |
| Tests | Vitest is the declared unit/integration runner; Playwright is declared for browser E2E. Use project scripts and current version-matched guidance. | [Vitest guide](https://vitest.dev/guide/), [Playwright documentation](https://playwright.dev/docs/intro) |
| Static checks | ESLint and TypeScript are declared; use compatible configuration formats and check the selected tool version's migration notes. | [ESLint documentation](https://eslint.org/docs/latest/), [TypeScript documentation](https://www.typescriptlang.org/docs/) |
| AI/browser workflow | Use native Codex instructions, skills, and Browser where exposed; otherwise use the existing project Playwright workflow. Do not install duplicate browser automation. | [Codex documentation](https://developers.openai.com/codex/) |

These are reference links, not bundled manuals or dependency binaries. Add only tools needed for an implemented feature. Preserve the root workspace manifest and single lockfile as dependency sources of truth. Before generating secrets, databases, clients, or build output, verify paths and ignore rules. Preserve existing files and user data; never reset an existing database. No Redux/Zustand, Axios, Redis, Kafka, Docker Desktop requirement, Nx/Turborepo, dedicated GPU, custom monitoring, or AI API without demonstrated need. Report compatibility errors with the actual command and result; do not describe mock tests as database integration evidence.

## Repository-scoped AI skills

These skills are on-demand references under [`.agents/skills/`](../.agents/skills/); they add no runtime dependencies. Load only the skill and relevant references for the current task. Localized source repairs, provenance, and known limitations are recorded below. Follow [project instructions](../AGENTS.md), current owner authorization, product requirements, safety limits, and mandatory validation gates when a skill conflicts.

| Installed skill | Pinned upstream source | Intended use |
|---|---|---|
| [`codebase-design`](../.agents/skills/codebase-design/SKILL.md) | [mattpocock/skills](https://github.com/mattpocock/skills/tree/bbadaa631c37af594e5a05c9cefacd9956136b18/skills/engineering/codebase-design) @ `bbadaa631c37af594e5a05c9cefacd9956136b18` | Cohesive modules, interfaces, and seams. |
| [`diagnosing-bugs`](../.agents/skills/diagnosing-bugs/SKILL.md) | [mattpocock/skills](https://github.com/mattpocock/skills/tree/bbadaa631c37af594e5a05c9cefacd9956136b18/skills/engineering/diagnosing-bugs) @ `bbadaa631c37af594e5a05c9cefacd9956136b18` | Difficult, intermittent, or performance bugs that benefit from a focused reproduction loop. |
| [`frontend-design`](../.agents/skills/frontend-design/SKILL.md) | [anthropics/skills](https://github.com/anthropics/skills/tree/e4bb5d960d87126ff3b3a8af1a104b7db67560ba/skills/frontend-design) @ `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | Visual direction when custom design is in scope. |
| [`vercel-react-best-practices`](../.agents/skills/vercel-react-best-practices/SKILL.md) | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/react-best-practices) @ `5a37a6329fbad3666c3207392a6a7c0110e92efb` | React/Next.js performance review or implementation. |
| [`web-design-guidelines`](../.agents/skills/web-design-guidelines/SKILL.md) | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines) @ `5a37a6329fbad3666c3207392a6a7c0110e92efb` | UI/accessibility review using its bundled pinned guideline snapshot. |
| [`prisma-cli`](../.agents/skills/prisma-cli/SKILL.md) | [prisma/skills](https://github.com/prisma/skills/tree/b4bebffd0d0c3499c3d342f69380886a28e28880/prisma-cli) @ `b4bebffd0d0c3499c3d342f69380886a28e28880` | Existing Prisma ORM 7 CLI, migration, and generation guidance. |
| [`prisma-client-api`](../.agents/skills/prisma-client-api/SKILL.md) | [prisma/skills](https://github.com/prisma/skills/tree/b4bebffd0d0c3499c3d342f69380886a28e28880/prisma-client-api) @ `b4bebffd0d0c3499c3d342f69380886a28e28880` | Prisma Client queries, transactions, and raw-query safety. |
| [`prisma-orm-setup`](../.agents/skills/prisma-orm-setup/SKILL.md) | [prisma/skills](https://github.com/prisma/skills/tree/b4bebffd0d0c3499c3d342f69380886a28e28880/prisma-orm-setup) @ `b4bebffd0d0c3499c3d342f69380886a28e28880` | Existing Prisma 7 PostgreSQL setup and connection repair. |
| fullstack-feature-architecture v1.1.0 ([repository-scoped skill](../.agents/skills/fullstack-feature-architecture/SKILL.md)); owner-supplied archive SHA-256 bd402e613c6ac1347d442aaa0ee440e9414cb72a902d487755b5d4ccd02838d5 | Locally authored guidance inspired by a read-only Fakebuck study ([source-study](../.agents/skills/fullstack-feature-architecture/references/source-study.md)): [frontend](https://github.com/earth824/dnc02-fakebuck-web/tree/4d7784f672682efcae1798e2e6ed31db54d1021f) @ 4d7784f672682efcae1798e2e6ed31db54d1021f; [backend](https://github.com/earth824/dnc02-fakebuck-api/tree/6b66bce9cf2cf7f13ee233c819277458bce18d31) @ 6b66bce9cf2cf7f13ee233c819277458bce18d31. No upstream code/assets are included in this package. The supplied study reports that the API package declares UNLICENSED and neither inspected tree lists a LICENSE; reuse rights and endorsement are unverified. Source study is non-exhaustive. | Use for material Next.js App Router/NestJS feature work, architecture and persistence changes, and related reviews. Complements codebase-design (module seams), Vercel React guidance (React/Next.js), and Prisma skills (version-matched database workflows). Sol reviewed the exact archive before installation and the installed copy afterward; five file hashes match and the AGENTS.md invocation rule is preserved. Native discovery and real-work effectiveness remain unverified. |

### Provenance, licenses, and known limitations

- Matt Pocock skills declare MIT; each installed skill retains its upstream `LICENSE`. Anthropic `frontend-design` declares Apache-2.0 and retains its upstream `LICENSE.txt`. Prisma skills declare MIT and retain their upstream `LICENSE` files.
- Vercel's repository README and React skill metadata declare MIT; the pinned repository tree has no standalone license file. The Web Design Guidelines `command.md` snapshot points to `vercel-labs/web-interface-guidelines` commit `434b7f91364665f2f733b310ec54809bf8f37937`; its corresponding MIT `LICENSE` is retained at [`references/LICENSE`](../.agents/skills/web-design-guidelines/references/LICENSE). The expected command snapshot SHA-256 is `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`.
- Three relative rule links in the copied Vercel React `AGENTS.md` pointed outside `rules/`; the installed copy now points to the matching `rules/*.md` files. No other upstream skill content was changed. Some Prisma setup references point to optional sibling skills (`prisma-postgres-setup`, `prisma-postgres-upgrade`, and `prisma-mongodb-upgrade`) that were intentionally not installed because this project uses local PostgreSQL and no ORM upgrade is in scope. Those unresolved paths refer to optional skills, not project dependencies; use the official Prisma documentation linked above where applicable.
- The Prisma skill set is pinned to Prisma skills revision `b4bebffd0d0c3499c3d342f69380886a28e28880` and targets ORM 7. Official Prisma documentation checked 2026-11-28 states ORM 7 remains supported and ORM 8 is a release candidate. Recheck before future dependency work; do not apply ORM 8 instructions to this project without an authorized version change.
- The installed NestJS guidance is documentation for version 11 and is retained as a version-matched reference for the declared package range. Official NestJS compatibility guidance now records version 12 as released in August 2026; the app's declared version 11 was not upgraded in this Markdown-only foundation mission. Re-evaluate Nest/runtime/tooling compatibility in the next authorized product dependency task.
- Skill README/package scripts and references were inspected but not run. No upstream script was executed, no dependency was installed, and no application manifest or lockfile was changed in this mission. Skills are advisory Markdown/reference content; they do not alter the application dependency graph or grant authorization.

The P0 workspace uses local Thai font fallbacks. Leelawadee UI and Tahoma were present on the verification host. The separate design-system preview retains its existing Next font imports, which can fetch font files during production builds. Both upstream font projects publish SIL Open Font License 1.1 terms. [Anuphan license](https://github.com/google/fonts/blob/main/ofl/anuphan/OFL.txt) · [Plus Jakarta Sans license](https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt)

## Third-party source notices — checkpoint 2026-12-04

The files below identify their upstream adaptations. The linked immutable revisions are license reference revisions inspected on 2026-12-04; the original adaptation revisions were not recorded and remain unknown. These third-party licenses do not select a license for PRONEXIA as a whole.

### shadcn/ui

Applies to `apps/frontend/src/components/ui/{collapsible,slider,tabs,tooltip}.tsx` and the associated `cn` convention. Verified upstream license: [4057453399be6b9737a1645da46a78acc415c93a](https://raw.githubusercontent.com/shadcn-ui/ui/4057453399be6b9737a1645da46a78acc415c93a/LICENSE.md).

```text
MIT License

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Magic UI

Applies to `apps/frontend/src/components/ui/number-ticker.tsx`. Verified upstream license: [2ef6969696aa8ddea19dbaf9a77536285e318694](https://raw.githubusercontent.com/magicuidesign/magicui/2ef6969696aa8ddea19dbaf9a77536285e318694/LICENSE.md).

```text
MIT License

Copyright (c) Magic UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```


## Media Provenance and Usage Terms (2026-12-07)

### Active Generated Studio Assets (`apps/frontend/public/media/home/`)
- `hero-studio.mp4` (`2,089,487` bytes, `1920×1080` H.264, `7.92s`, 0 audio, SHA-256 `3D764E8455C9DAFBBE08D6C40DC858EFAE629881FD2396E40A6E885F57B22158`): derived via WinRT `MediaTranscoder` audio removal from owner-generated Google Flow source `Animate_reference_image_for_website_41732d83_1080p.mp4` (SHA-256 `2BF81940255B634ABC1ACBBAB5873C745A9C0317D42F33C180472231328E285E`). Full decoding verified + sampled visual inspection of 5 frames (`t = 0.2, 2.0, 4.0, 6.0, 7.7s`); not exhaustive frame-by-frame inspection.
- `hero-studio-poster.webp` (`40,936` bytes, `1280×720` WebP, SHA-256 `4FCE1135A922962051D46C9D4A11E17C48DCDD2E446143B625E239F7B4042ECE`): derived from `hero-studio.mp4` frame `t = 2.0s`.
- `workflow-studio.webp` (`59,996` bytes, `1536×1024` `3:2` WebP, SHA-256 `BA29A08BBD3D4CD0849A91F21DB4C86C9BC8BA66938BE1A549C41C1A7EEFACF3`): encoded from owner-generated ChatGPT Image Generation PNG `retail_intelligence_workflow_in_glass.png` (SHA-256 `FDBF331D903C08DA064418288CC5CF465E3457908DDB5538237B7190FE170F4A`).
- **Rights Note:** Governed by Google Flow and OpenAI usage terms. AI generation does not guarantee exclusive copyright ownership; visual inspection confirmed zero unintended logos, identifiable persons, watermarks, or third-party protected marks.

### Previously Tracked Pexels Assets (Retained, Not Active)
- `hero-refraction.mp4` (`1,976,594` bytes, SHA-256 `1CE571B61A5B44FAC34BD74F514C725DFAE82111354C93C59A73D387B42D7E79`) and `hero-refraction-poster.webp` (`31,002` bytes, SHA-256 `B8735764841FB922BC9B123A6485FD58E64CBDDE56D8F0C2A54245CD5104283B`): Pexels ID `6602733` ("Light Refraction Through Textured Glass", creator Allan Zander Chris Urpina, [Pexels License](https://www.pexels.com/license/)). Full decoding verified + sampled visual inspection of 6 frames (`t = 0.2–9.5s`). Website use is permitted; standalone raw-file redistribution is restricted under Pexels terms if distributed publicly.
