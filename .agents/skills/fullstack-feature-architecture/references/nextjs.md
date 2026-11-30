# Next.js: composition and interaction ownership

The Fakebuck Friends routes own metadata, data loading, copy and page composition. Their list/card/action modules reuse actual behavior. Its Profile route also legitimately delegates to one feature module. These are examples, not mandatory shapes.

| Concern | Default owner | Check |
|---|---|---|
| Route params, metadata, headings, explanatory copy and section order | Route page | Respect Server/Client and metadata rules |
| Shared shell and navigation | Layout | Preserve mounted state and draft lifetime |
| Table, card, form, dialog | Cohesive feature component | Keep inline markup when extraction adds no value |
| Reusable primitives | Existing shared UI | No duplicate primitives |
| Coupled list, pagination and mutation lifecycle | One feature coordinator, optionally a hook | No competing owners of the same state |
| Endpoint paths, transport, response parsing | Existing feature API / transport | Preserve cancellation, gateway and response identity |
| Cross-layer shapes | Approved runtime contracts | Type assertions do not validate data |

Illustrative route, not a replacement implementation:

```tsx
import { ReportsList } from "../../features/reports/components/ReportsList";

export default function ReportsPage() {
  return (
    <main>
      <header>
        <h1>รายงาน</h1>
        <p>เปิดดูผลการวิเคราะห์ที่บันทึกไว้</p>
      </header>
      <ReportsList />
    </main>
  );
}
```

Preserve real styles, semantic structure, focus and behavior. Do not create a header component merely to reduce lines. Keep client loading/error/empty/table branches together when they depend on shared state. Extract table or dialog presentation when their interface is meaningful. Do not prescribe a separate delete hook if it fragments request reconciliation.

## Compatibility with existing guidance

Use codebase-design for depth, interface design, locality and its deletion test. A meaningful Page is not an excuse for exposing complex internals. Use Vercel React guidance for performance details; avoid recreating its rules here.

- Static page copy can remain literal. Hoisting static JSX or constants for a measured/applicable rendering concern need not mean a separate file.
- Prefer the existing Server/Client boundary. Server fetching, Server Actions, caches or request deduplication must not bypass auth, origin/host checks, server-only credentials, no-store policy or stale-result protection. Do not add SWR, another form library or a new dependency just to imitate an example.
- Respect package public exports and approved import conventions. Direct imports within a module do not authorize reaching into another package's private files.
- Use typed props and actual validated responses. Preserve pending, error, unknown, empty and success states, input retention, focus and accessible feedback. A typed action map is UI presentation, not server authorization.

References for version-sensitive work: https://nextjs.org/docs/app/getting-started/server-and-client-components ; https://nextjs.org/docs/app/guides/backend-for-frontend ; https://nextjs.org/docs/app/guides/data-security . Verify against the target version. Read existing Vercel rule files only as relevant.
