# Development status

Last updated: 2026-12-18. Temporary product name: **Medical Coding Platform** (set in Settings > Branding, never hard-coded).

Status words: **Done** = built and covered by executed tests. **Partial** = some of the section works; the rest is listed. **Pending** = not started. Phases follow the 7-phase plan in the 31-section specification.

## Rebuild (2026-12-17/18, after user feedback)

The owner asked for a new product built from scratch, useful for students. The old screens were removed (kept on the GitHub branch `archive/previous-ui`); the secure backend (auth, RLS, answer-key protection, coding workspace engine) was kept.

New top menu: **Home · Learn · Practice · Internship · Code lookup**, plus **Team** for trainers, team leaders and admins. Projects, Notifications, Administration and Settings sit in the avatar menu.

- **Learn**: body explorer with 7 clickable body-system diagrams (explore mode and a "Find the part" quiz), and 16 visual lessons in 6 units (body systems, medical words, ICD-10-CM basics, HCC, E/M, surgery) with quizzes graded on the server.
- **Practice**: pick HCC, E/M or Surgery, filter by level, open any of 1,800 generated fictional charts (plus 9 hand-written ones) in the coding tool. Students are limited to beginner charts.
- **Internship (simulated)**: 30/60/90-day programmes, phases (onboarding, guidelines, training, assessment, production, final evaluation), today's chart target, accuracy, attendance and a daily log with mentor feedback.
- New look: cobalt and coral, Plus Jakarta Sans, new logo.

## Spec sections

| # | Section | Status | Notes |
|---|---|---|---|
| 1 | Temporary branding | Done | Name, company, tagline, logo, colours, login text, certificate/report/email footers in `branding_settings`; platform default plus per-institution override; Settings > Branding. |
| 2 | Visual design | Done | Rebuilt: cobalt #2348C7, coral #FF7A59, mint #0B7A5A on warm white; tokens in `globals.css`, runtime overrides from branding. |
| 3 | User roles (10) | Partial | All 10 roles, permissions and demo accounts exist. Role-specific dashboards for Provider and Billing come with Phases 4 and 5. |
| 4 | Authentication | Partial | Email/password (scrypt), DB sessions, lockout, rate limits. Sign-up, invite, password reset and email verification: Phase 2. |
| 5 | Learning management (LMS) | Partial | 16 published visual lessons with server-graded quizzes and progress (`grade_lesson`, migration 0008); body explorer. Authoring screens: later. |
| 6 | Specialty modules (18) | Partial | HCC, E/M and Surgery have charts and lessons. Other specialties: later. |
| 7 | Synthetic database minimums | Partial | 1,000 HCC, 400 E/M, 400 surgery charts from a reproducible generator (`db/seed/chart-generator.ts`, seed 20261217), flagged for SME review. Codes come from the demo subset; checking every code against the official CDC/CMS files needs those hosts allowed. Other minimums (assessments, providers etc.): later. |
| 8 | Answer-key protection | Done | Reference answers readable only with `answers.view` (RLS); never sent to coders. SME validation flag on cases. |
| 9 | Coding workspace | Partial | Three panels, draft save, validation, submit, hold, query, AI suggestions, scoring. Autosave timer, POA, next/previous chart: Phase 3. |
| 10 | Encoder (ICD-10-CM, PCS, CPT, HCPCS) | Partial | Demo ICD-10-CM subset (98 records incl. synthetic procedures and 2 HCPCS modifiers). Full CMS import blocked from this container (www.cms.gov 403). CPT only with an AMA licence. |
| 11 | Chart allocation | Done | Assign charts page: specialty, charts, people or batch, "everyone" or "share evenly", due date, AI mode, priority; notifications and audit trail. |
| 12 | Virtual internship | Partial | Enrol, phases, daily target hand-out, daily log, attendance, demo mentor feedback. Trainer review and final evaluation screens: later. Always labelled simulated. |
| 13 | Quality audit | Pending | Phase 4 (tables exist). |
| 14 | Provider queries | Partial | Coders can raise a query from the workspace. Provider response screen: Phase 4. |
| 15 | Assessments / exams | Pending | Phase 2 (Test tab shows an honest empty state). |
| 16 | Billing / RCM simulation | Pending | Phase 5. No real claims are transmitted. |
| 17 | Trainer tools | Partial | Assign charts and team queue. Lesson authoring and batch management screens: Phases 2 and 5. |
| 18 | Institution management | Partial | Admin page with users and roles per tenant. Batch, seat and report screens: Phase 5. |
| 19 | Role dashboards | Partial | Home shows live counts and specialties. Team and institution analytics: Phase 6. |
| 20 | Certificates with QR and verification | Pending | Phase 6. Never presented as an official coding credential. |
| 21 | Subscriptions / Razorpay test mode | Pending | Phase 6; needs test keys from the owner. |
| 22 | Reports (Excel/CSV/PDF) | Pending | Phase 6. |
| 23 | Notifications | Partial | In-app notifications (welcome, assignments). Email delivery needs a provider decision. |
| 24 | Security | Partial | RLS on every table, server-side permission checks, proxy route guard, audit trail. See `SECURITY_CHECKLIST.md`. No HIPAA claim. |
| 25 | Performance / UX | Partial | Server components, no client data fetching on lists. Accessibility pass on new pages (labels, aria-current, live regions). |
| 26 | Tech stack | Done | Next.js 16, TypeScript, Tailwind 4, Postgres 16. Supabase/Supabase Auth not adopted yet: open decision. |
| 27 | Testing | Partial | See `TEST_REPORT.md`. No end-to-end browser suite yet. |
| 28 | Documentation | Done | README, DEVELOPMENT_STATUS, DATABASE_SCHEMA, API_DOCUMENTATION, TEST_REPORT, SECURITY_CHECKLIST, DEPLOYMENT_GUIDE, CHANGELOG. |
| 29 | Compliance wording | Done | Fictional-record label, simulation labels, CPT licence notice, no HIPAA claim. |
| 30 | Phased plan | In progress | The rebuild delivered Learn, Practice and Internship ahead of the original phase order, as the owner requested. |
| 31 | Token / change discipline | Followed | Changes limited to needed files; existing features kept working (all earlier tests still pass). |

## Next pending work (in order)

1. Check every code in the chart generator against the official ICD-10-CM and CMS-HCC files (needs www.cms.gov and ftp.cdc.gov allowed; a new session picks up the new network setting) and add more conditions.
2. Trainer side of the internship: review logs, give feedback, final evaluation.
3. More lessons (oncology, injuries, ICD-10-PCS), assessments, quality audit.

## Open decisions for the owner

Hosting/DB provider, built-in auth vs Supabase Auth, email provider, plan prices, Razorpay test keys, AMA CPT licence, SME reviewers, permission to reach www.cms.gov for the full ICD-10 import.
