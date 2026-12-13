# Known limitations and roadmap

## Built in Phase 1
Architecture, original brand set, full database schema (64 tables, RLS), authentication with sessions/lockout/rate limits,
RBAC for 7 roles and 30 permissions, application shell (17 modules, collapsible sidebar, global search, project selector,
notifications, breadcrumbs, light/dark themes, keyboard shortcuts), working pages for Overview, Projects (list, detail,
create, activate/archive), Notifications, Administration (users, tenants, permission matrix, audit trail),
Coding Guidelines (reference-data registry), Learning catalogue, Subscription & Settings. 82 passing tests.

## Not built yet (clearly labelled in the app)
Worklist, encoder, case library, AI assistant, assessments, certificates, quality audit UI, analytics, dictionary,
internship screens, payments. Their tables and permissions exist; their screens show "Not yet available: Phase N".

## Limitations
- No official code-set data is imported yet; the registry lists releases with 0 records and "pending" validation.
- No CPT content and no AMA licence. Procedure training will use synthetic identifiers until a licence is obtained.
- Course tracks are registered but have no lessons yet.
- Sign-up, invites, email verification and password reset are not built; accounts are seeded.
- Client-side behaviour has not been tested in a real browser (see test report).
- Postgres-backed rate limiting is adequate for MVP traffic only.
- Logo has had no trademark clearance search.
- The industry comparison verified one vendor's public material; other encoder/training products were not reviewed.
- Not HIPAA-assessed; intended for fictional data only.

## Decisions needed from the product owner
1. Source repository (GitHub) for the code.
2. Hosting and Postgres provider (e.g. Vercel + Supabase).
3. Keep built-in auth or adopt Supabase Auth in Phase 2.
4. Email provider for verification/reset (e.g. Resend, SES).
5. Plan prices, trial lengths and seat rules; Razorpay test keys for Phase 8.
6. Whether to pursue an AMA CPT licence, and SME reviewers for the 90 fictional cases.

## Next: Phase 2
Invite/sign-up, verification and reset; user, role and batch management; Learning Academy lesson player with
objectives, examples, exercises, knowledge checks (answers server-side) and progress; first original lessons for the
beginner pathway; dashboard learning metrics.
