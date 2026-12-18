# Changelog

## 2026-12-18 — Concept lessons on charts, terminology, interview preparation, assigning fixes
- Learn: new units "ICD-10-CM on a chart" (4 lessons) and "Procedure and CPT concepts on a chart" (4 lessons, synthetic IDs only). Each lesson has a fictional note with tappable highlights that say "code it", "do not code" or "evidence", and why.
- Learn: "Coding terminology" unit (2 lessons) and a glossary of 51 terms with flashcards (/app/learn/glossary).
- New Interview prep stage (/app/interview): readiness checklist from the learner's own progress, 3 server-graded mock tests, a 18-question practice bank with "answer out loud" timer, honest CV tips. Labelled practice only.
- Assign charts: search, level filter, "pick first 50" (the old "Select all" picked 1,000+ charts and was refused by the 50-chart limit), clear message when over the limit.
- Preview: Assign charts and "Get today's charts" now work (saved in the browser), plus glossary, interview and the new lessons.

## 2026-12-18 — Rebuilt from scratch for students
- Old screens removed (kept on branch `archive/previous-ui`). New top menu: Home, Learn, Practice, Internship, Code lookup, and Team for trainers.
- Learn: 7 clickable body-system diagrams with a "Find the part" quiz; 16 visual lessons with quizzes graded on the server (migration 0008 `grade_lesson`).
- Practice: 1,000 HCC, 400 E/M and 400 surgery fictional charts from a reproducible generator, filters by level, "Give me a new chart".
- Simulated internship: 30/60/90-day programmes, phases, daily chart target, accuracy, attendance, daily log, demo mentor feedback.
- New look: cobalt and coral, new logo, new landing and sign-in pages.
- Queries that ran in parallel on one database connection now run in order (`inOrder`), ahead of pg 9.

## 2026-12-17 — Specialty-first layout and chart assignment
- New Specialties area: HCC Risk Adjustment, E/M Coding, Surgery Coding open; 11 more listed as being prepared. Each has Learn, Practice charts, Test and My scores tabs with live data.
- New Assign charts page (trainers, team leaders, admins): pick specialty, charts, people or a whole batch, hand-out mode, due date, AI mode and priority. Notifies each person and writes the audit trail. Students receive beginner charts only.
- Sidebar regrouped: Work, Specialties, Team, Learn. Projects moved under Team for managers; learners reach a project's SOP from its specialty page.
- Home shows a Specialties row; overdue charts are marked.
- Demo batch "Batch A · Jan 2027 (demo)" added to the seed.

## 2026-12-17 — Brand-neutral name, branding settings, new roles (77a363c)
- Temporary name "Medical Coding Platform" with navy, teal and light orange defaults; new logo set.
- `branding_settings` table and Settings > Branding page (platform default and per-institution override).
- Roles added: Intern, Simulated Healthcare Provider, Billing Specialist (with demo accounts).

## 2026-12-17 — Redesign (ec32c7a)
- Landing page with live demo code search, Code lookup page, simplified sidebar.

## 2026-12-13 — Coding workspace and AI suggestions (3a1a556, 83da1df)
- Worklist, three-panel coding screen, validation, scoring, keyword AI suggestions, 9 fictional charts.

## 2026-12-13 — Phase 1 foundation (278a064)
- Next.js + Postgres foundation, authentication, RBAC, row-level security, audit trail.
