# Known limitations and roadmap

## Built in Phase 1
Architecture, original brand set, full database schema (64 tables, RLS), authentication with sessions/lockout/rate limits,
RBAC for 7 roles and 30 permissions, application shell (17 modules, collapsible sidebar, global search, project selector,
notifications, breadcrumbs, light/dark themes, keyboard shortcuts), working pages for Overview, Projects (list, detail,
create, activate/archive), Notifications, Administration (users, tenants, permission matrix, audit trail),
Coding Guidelines (reference-data registry), Learning catalogue, Subscription & Settings.

## Built ahead of Phase 2: coding workspace
My Worklist and a three-panel coding workspace (documentation with find/highlight; selected codes with primary,
sequencing, modifiers, units, evidence; code search with notes). Save draft, validate (duplicates, billable, release
dates, excludes1/use-additional/code-first notes, one primary, E/M rules, BMI, I10 with N18/I50, laterality,
synthetic bundling), hold, provider query, submit with a preliminary accuracy result against the reference answer
(answer keys stay on the server). 9 fictional cases (3 HCC, 3 E/M, 3 surgery) on a labelled ICD-10-CM demo subset of
about 80 codes and synthetic procedure identifiers. Interactive static preview built by `scripts/build-preview.ts`.
AI suggestions panel in the workspace: rule- and keyword-based (no language model), reads only the note and the
loaded code set (never the reference answer), shows the supporting sentence, coder must accept each code. Full list in
Learning mode, at most 3 hints in Practice mode, off in Assessment mode. E/M levels are not suggested. It misses codes and
can suggest wrong ones (e.g. I10 next to CKD; the panel then points to I12). Language-model suggestions are Phase 7.
Redesign (17 Dec): public landing page at / with a live demo code search, a light graphite sidebar with tasks (Home, My
charts, Code lookup, Projects, Learning, Guidelines) and a one-click "Look up a code" button, and a working Code lookup page
(search, hierarchy, inherited notes, child codes, synonyms, provenance, date of service) on the demo subset.
Sidebar shows only working modules; unbuilt ones sit under a collapsed "Coming soon" group. Dashboard has a Start coding card.

## Not built yet (clearly labelled in the app)
Full code-set import, encoder, case library, AI assistant, assessments, certificates, quality audit UI, analytics, dictionary,
internship screens, payments. Their tables and permissions exist; their screens show "Not yet available: Phase N".

## Limitations
- Only a hand-entered ICD-10-CM demo subset (~80 codes) is loaded. The full CMS import is Phase 3; www.cms.gov downloads were blocked (403) from the build container, so the import must run where that host is reachable.
- Synthetic bundling pairs in the demo are not CMS NCCI edits.
- In the static preview the reference answers are inside the page script (demo only); in the real app they are never sent to the browser.
- No CPT content and no AMA licence. Procedure training will use synthetic identifiers until a licence is obtained.
- Course tracks are registered but have no lessons yet.
- Sign-up, invites, email verification and password reset are not built; accounts are seeded.
- Client-side behaviour has not been tested in a real browser (see test report).
- Postgres-backed rate limiting is adequate for MVP traffic only.
- Logo has had no trademark clearance search.
- The industry comparison verified one vendor's public material; other encoder/training products were not reviewed.
- Not HIPAA-assessed; intended for fictional data only.

## Decisions needed from the product owner
2. Hosting and Postgres provider (e.g. Vercel + Supabase).
3. Keep built-in auth or adopt Supabase Auth in Phase 2.
4. Email provider for verification/reset (e.g. Resend, SES).
5. Plan prices, trial lengths and seat rules; Razorpay test keys for Phase 8.
6. Whether to pursue an AMA CPT licence, and SME reviewers for the 90 fictional cases.

## Next: Phase 2
Invite/sign-up, verification and reset; user, role and batch management; Learning Academy lesson player with
objectives, examples, exercises, knowledge checks (answers server-side) and progress; first original lessons for the
beginner pathway; dashboard learning metrics.
