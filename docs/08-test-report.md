# Test report: Phase 1 + coding workspace + AI suggestions

Run date: 13 December 2026, in the build container (Node 22, PostgreSQL 16.15, Next.js 16.5.1 production build).
Command: `MCQ_BASE_URL=http://localhost:3100 npx vitest run` with `next start` serving the test database.

## Result

**Latest (17 Dec 2026, after the redesign: new palette, landing page, Code lookup):** unit + integration 104 of 104 passed; HTTP suite run on its own 31 of 31 passed (total 135). In one combined run the HTTP suite hit the login rate limit (`rate_limited`) on its fourth demo login and was skipped; it passed when run on its own. That is a test-isolation issue, not an app defect, and is still open.

Previous (13 Dec 2026, after AI suggestions and the simpler menu): full run with the HTTP suite: 130 of 130 passed across 9 files. After two final small fixes (specific-over-unspecified suggestion rule, document scroll), unit + integration re-run: 102 of 102 passed; the HTTP suite was not re-run for those two changes.

Previous: **120 tests, 120 passed, 0 failed** across 8 files, after adding the coding workspace (earlier runs: 77 of 77 for Phase 1, 82 of 82 after the hosted-preview build). Without a running server (no MCQ_BASE_URL) the unit and integration suites give 92 of 92. Test database rebuilt from migrations + seed before the run.

| Suite | Type | Tests | Result |
|---|---|---|---|
| tests/unit/rbac.test.ts | Unit | 9 | Pass |
| tests/unit/password-and-params.test.ts | Unit | 13 | Pass |
| tests/unit/catalogue.test.ts | Unit | 5 | Pass |
| tests/integration/security.test.ts | Integration (real Postgres, runtime role) | 17 | Pass |
| tests/integration/workflow-and-auth.test.ts | Integration (real Postgres) | 14 | Pass |
| tests/unit/coding-rules.test.ts | Unit (validation + scoring) | 21 | Pass |
| tests/integration/workspace.test.ts | Integration (worklist, save, validate, submit, answer-key isolation) | 13 | Pass |
| tests/unit/suggest.test.ts | Unit (keyword suggester: negation, E/M skipped, modes, specificity) | 8 | Pass |
| tests/http/smoke.test.ts | HTTP against production build (incl. workspace pages, no answer leak, cross-tenant 404) | 28 | Pass |

Areas covered from the brief's list: authentication, user permissions, tenant isolation, case workflow transitions,
API security, audit trail, licensing constraints. Also covered now: demo code search, coding validation, preliminary scoring, submit/hold/resume workflow.
Not yet covered because the features do not exist yet: HCC mapping, E/M assessment wizard, audit scoring, rework UI, subscriptions, payment webhooks,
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


## Interactive preview check

The static preview (`scripts/build-preview.ts`) was opened in headless Chromium on 13 Dec 2026: worklist loaded, EM-0001 coded (search, add, validate, submit, 100% preliminary result), worklist updated; HCC-0001 with I10 + N18.32 showed the blocking I12 error. No page errors. Server actions of the real app are covered by service-level tests, not by browser tests.
