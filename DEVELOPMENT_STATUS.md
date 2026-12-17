# Development status

Last updated: 2026-12-17. Temporary product name: **Medical Coding Platform** (set in Settings > Branding, never hard-coded).

Status words: **Done** = built and covered by executed tests. **Partial** = some of the section works; the rest is listed. **Pending** = not started. Phases follow the 7-phase plan in the 31-section specification.

## Navigation (changed 2026-12-17 after user feedback)

The app is organised **by specialty**. The sidebar shows Work (Home, My charts, Code lookup), Specialties (HCC Risk Adjustment, E/M Coding, Surgery Coding, All specialties), Team (Assign charts, Projects, for trainers, team leaders and admins only) and Learn (Learning, Guidelines). Each specialty page has four tabs: Learn, Practice charts, Test, My scores.

## Spec sections

| # | Section | Status | Notes |
|---|---|---|---|
| 1 | Temporary branding | Done | Name, company, tagline, logo, colours, login text, certificate/report/email footers in `branding_settings`; platform default plus per-institution override; Settings > Branding. |
| 2 | Visual design (navy, teal, white, light orange) | Done | Tokens in `globals.css`, runtime overrides from branding. Palette presets and contrast warnings. |
| 3 | User roles (10) | Partial | All 10 roles, permissions and demo accounts exist. Role-specific dashboards for Provider and Billing come with Phases 4 and 5. |
| 4 | Authentication | Partial | Email/password (scrypt), DB sessions, lockout, rate limits. Sign-up, invite, password reset and email verification: Phase 2. |
| 5 | Learning management (LMS) | Partial | 20 course tracks registered and linked to specialties. Lesson player, quizzes and progress: Phase 2. |
| 6 | Specialty modules (18) | Partial | 14 specialties listed; HCC, E/M and Surgery are open with practice charts. Others show "being prepared". |
| 7 | Synthetic database minimums | Pending | 9 hand-written fictional charts today. Reproducible generator for 1,800 charts etc.: Phase 3. |
| 8 | Answer-key protection | Done | Reference answers readable only with `answers.view` (RLS); never sent to coders. SME validation flag on cases. |
| 9 | Coding workspace | Partial | Three panels, draft save, validation, submit, hold, query, AI suggestions, scoring. Autosave timer, POA, next/previous chart: Phase 3. |
| 10 | Encoder (ICD-10-CM, PCS, CPT, HCPCS) | Partial | Demo ICD-10-CM subset (98 records incl. synthetic procedures and 2 HCPCS modifiers). Full CMS import blocked from this container (www.cms.gov 403). CPT only with an AMA licence. |
| 11 | Chart allocation | Done | Assign charts page: specialty, charts, people or batch, "everyone" or "share evenly", due date, AI mode, priority; notifications and audit trail. |
| 12 | Virtual internship | Pending | Phase 4. Always labelled simulated, never employment. |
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
| 30 | Phased plan | In progress | Phase 1 complete; parts of Phases 2 and 3 started early. |
| 31 | Token / change discipline | Followed | Changes limited to needed files; existing features kept working (all earlier tests still pass). |

## Next pending work (in order)

1. Synthetic chart generator (Phase 3): reproducible seed script, answer keys flagged for SME review, only verified codes or synthetic IDs.
2. Lesson player and specialty tests (Phase 2).
3. Quality audit, provider query responses, virtual internship (Phase 4).

## Open decisions for the owner

Hosting/DB provider, built-in auth vs Supabase Auth, email provider, plan prices, Razorpay test keys, AMA CPT licence, SME reviewers, permission to reach www.cms.gov for the full ICD-10 import.
