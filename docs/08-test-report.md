# Test report: Phase 1

Run date: 13 December 2026, in the build container (Node 22, PostgreSQL 16.15, Next.js 16.5.1 production build).
Command: `MCQ_BASE_URL=http://localhost:3100 npx vitest run` with `next start` serving the test database.

## Result

**82 tests, 82 passed, 0 failed** across 6 files (re-run after adding the hosted-preview build; first Phase 1 run was 77 of 77). Test database rebuilt from migrations + seed before the run.

| Suite | Type | Tests | Result |
|---|---|---|---|
| tests/unit/rbac.test.ts | Unit | 9 | Pass |
| tests/unit/password-and-params.test.ts | Unit | 13 | Pass |
| tests/unit/catalogue.test.ts | Unit | 5 | Pass |
| tests/integration/security.test.ts | Integration (real Postgres, runtime role) | 17 | Pass |
| tests/integration/workflow-and-auth.test.ts | Integration (real Postgres) | 14 | Pass |
| tests/http/smoke.test.ts | HTTP against production build | 24 | Pass |

Areas covered from the brief's list: authentication, user permissions, tenant isolation, case workflow transitions,
API security, audit trail, licensing constraints. Not yet covered because the features do not exist yet: code search,
coding validation, HCC mapping, E/M assessment, audit scoring, rework UI, subscriptions, payment webhooks,
certificates, dashboard calculations beyond counts, performance, accessibility automation.

## Defects found and fixed during this run

1. **Forbidden pages returned HTTP 200.** With a route-level loading boundary, a page-level permission redirect was streamed as a client-side redirect. No protected data was in the HTML (verified), but status codes were wrong. Fixed by removing the loading boundary and adding `src/proxy.ts`, which returns a real 307 before rendering.
2. **Administration and Settings crashed at runtime** because a client-module function (`roleLabel`) was called from server components. Type-checking and the build did not catch it; the HTTP tests and server log did. Moved to `src/lib/roles.ts`.
3. **Unknown project URLs returned 200** (same streaming cause as 1). Now 404.

## Not executed

- **Browser end-to-end tests (Playwright):** the container could not download a browser (network policy blocked the Playwright CDN). The HTTP suite exercises the same routes and guards but not client-side behaviour (sidebar collapse, theme toggle, command palette, keyboard shortcuts). These were not verified in a browser.
- **Visual review of pages:** not done in a browser for the same reason. Logo variants were rendered to PNG and checked visually.
- **Accessibility audit (axe):** not run. Colour contrast of the text palette was calculated: all text tokens meet WCAG AA (4.5:1) on their backgrounds after replacing success/warning text colours, which failed at 3.3:1 and 3.2:1.
- **Load/performance tests:** not run.

## Unresolved defects

None known. Open risks are listed in `10-limitations-roadmap.md`.
