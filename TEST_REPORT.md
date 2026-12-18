# Test report

Only results of commands that were actually executed are recorded here.

## Run of 2026-12-18, later (concept lessons, terminology, interview prep, assign fixes)

| Suite | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | No errors |
| Production build | `npx next build` | Compiled successfully |
| Unit + integration | `npx vitest run tests/unit tests/integration` | First run 142 of 143: the catalogue test expected 20 course tracks (now 21 with Career Readiness). Test updated; re-run 5 of 5. |
| HTTP smoke | `MCQ_BASE_URL=http://localhost:3100 npx vitest run tests/http` | First run 47 of 48: the new concept-lesson check looked for a label that is drawn in the browser, not in the server HTML. Check changed to the chart data; re-run 1 of 1 passed. |

New: `tests/unit/learning-content.test.ts` (5: unique lessons and valid quiz answers; every chart highlight exists in its chart; walkthrough codes only from the demo ICD-10-CM subset or synthetic IDs, no 5-digit CPT codes; interview tests kept out of Learn; glossary and question bank sizes). HTTP: concept lessons, glossary, interview page (practice-only wording, mock test hides answers).

Manual check (Playwright): in the app a team leader filtered beginner HCC charts, searched, assigned one to the intern ("1 assigned"). In the preview: assigned 2 E/M charts and opened one in the coding tool, "Get today's charts" listed 3 charts, glossary flashcards, interview answers and mock-test link, chart walkthrough highlights. No page errors.

## Run of 2026-12-18 (rebuild: Learn, Practice, Internship)

| Suite | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | No errors |
| Production build | `npx next build` | Compiled successfully |
| Unit + integration | `npx vitest run tests/unit tests/integration` | **138 passed of 138** (12 files) |
| HTTP smoke | `MCQ_BASE_URL=http://localhost:3100 npx vitest run tests/http` | First full run: **38 of 41 passed**. 3 failures fixed (landing page lost its `hero-demo` mount; the "Day N of 30" check did not allow React's text separators; the project page check used a coder, who no longer has Projects). Those 3 re-run: **3 of 3 passed**. |

New tests: `tests/unit/chart-generator.test.ts` (6: library sizes, reproducible output, only known billable codes and RT/LT modifiers, exclusion rules, fictional labels, all levels present) and `tests/integration/learn-practice-internship.test.ts` (12: students limited to beginner charts, level filter, opening a chart reuses one self-assigned allocation, random chart, phase timeline, enrol once and no charts in onboarding, today's target handed out once in training, daily log marks attendance, questions sent without answers and the answer table unreadable for learners, grading keeps the best score, invalid ids rejected). HTTP smoke rewritten for the new pages (learn, body explorer, lesson without answers, practice, internship, Team hidden from students).

Manual check (Playwright, screenshots viewed): Home, Learn, body explorer (clicked left ventricle and left kidney), lesson and quiz, Practice, Internship, landing, sign-in. No page errors. The static preview was also clicked through: body map to urinary system, lesson quiz graded, Practice "Code this chart" opened HCC-1001 in the coding tool, "Give me a new chart" opened a surgery chart.

## Run of 2026-12-17 (specialty layout and Assign charts)

Environment: Linux container, Node 22, Postgres 16 (`medcodeiq_test`, rebuilt from migrations and seed before each run), Next.js 16.5.1 production build.

| Suite | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | No errors |
| Production build | `npx next build` | Compiled successfully |
| Unit + integration | `npx vitest run tests/unit tests/integration` | **120 passed of 120** (10 files) |
| HTTP smoke | `MCQ_BASE_URL=http://localhost:3100 npx vitest run tests/http` against `next start` on the test DB | **35 passed of 35** |

New tests in this run: `tests/integration/assign.test.ts` (7: specialty counts, specialty page scoping, learner list limited to own institution and coding roles, assign + notify + audit + duplicate skip, beginner-only rule for students, cross-tenant and cross-specialty refusal, input validation) and 2 HTTP checks (student sees specialty tabs and gets 404 for an unknown specialty; Assign charts allowed for admin and redirected to Forbidden for a student).

Manual check: screenshots of Home, Specialties, HCC page and Assign charts (team leader assigned a chart to the demo batch; 1 assigned, 2 skipped with reasons shown).

## Earlier run (2026-12-17, branding and roles)

Unit + integration 113/113; HTTP 33/33 after one defect fix: the branding page returned HTTP 500 for a student instead of a redirect. Fixed by adding a sub-route guard in `src/proxy.ts`.

## Known issues

- Running unit, integration and HTTP suites in one command can hit the login rate limiter (`rate_limited`); run `tests/http` on its own.
- No browser end-to-end suite yet.
