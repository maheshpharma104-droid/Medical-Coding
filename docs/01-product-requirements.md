# MedCodeIQ product requirements (Phase 1 baseline)

**Tagline:** Learn. Code. Audit. Excel.

## Problem
Medical coding learners in India and elsewhere train on static content and multiple-choice tests, then join production
teams that work from worklists, SOPs, productivity and quality targets, and audits. Training institutions lack a safe way
to simulate that environment without real patient data or unlicensed code content.

## Users and roles
Student, Professional Coder, Trainer, Quality Auditor, Team Lead, Institution Administrator, Super Administrator.
The permission matrix lives in `src/lib/auth/rbac.ts` and is visible in-app under Administration.

## Principles (non-negotiable)
1. Fictional data only, visibly labelled; the database rejects non-fictional case rows.
2. No CPT content without an AMA licence; synthetic `SYN-P` identifiers until then.
3. Every code reference shows source, release and effective date.
4. Authorization on the server and in the database, never only in the UI.
5. No fake numbers: dashboards are computed from records; unfinished modules say so.
6. Risk scores are educational simulations; internships are simulated and not employment; no HIPAA compliance claim.
7. Compliance first: never suggest modifiers or unbundling to raise reimbursement.

## Navigation (17 modules)
Work: Overview Dashboard, My Worklist, Coding Encoder, Projects, Virtual Internship, Medical Case Library, AI Coding Assistant.
Learn: Learning Academy, Assessments, Certificates. Quality: Quality Audit, Performance Analytics.
Reference: Medical Dictionary, Coding Guidelines. Account: Notifications, Administration, Subscription & Settings.

## Phase plan and acceptance criteria

| Phase | Scope | Done when |
|---|---|---|
| 1 | Architecture, branding, schema, app foundation | Migrations apply cleanly; RLS isolation, answer-key protection and workflow guards proven by tests; shell with 17 modules, RBAC, themes, search, shortcuts; logo set. **Status: delivered.** |
| 2 | Auth completion, dashboard, Learning Academy, role management | Sign-up/invite, email verification, password reset; lesson player with objectives, examples, exercises, knowledge checks, progress; user/batch/role management UI. |
| 3 | Coding encoder, reference data import | Importers for official ICD-10-CM/PCS, HCPCS files with validation; search (keyword, synonym, index, tabular), notes, 7th characters, PCS builder, favourites, recent, compare; CPT connector interface. |
| 4 | HCC, E/M, Surgery projects + 90 fictional cases | Case generator with consistency checks; 30/30/30 cases SME-reviewed; HCC V28 import and RAF simulation with hierarchies/interactions; MDM worksheet; NCCI checks. |
| 5 | Coding workspace, worklist, virtual internship | Three-panel workspace with drafts, validation, hold, query, submit, history; allocation and bulk assignment; 30/60/90-day internship flows. |
| 6 | Quality audit, analytics | Comparison view, error classification, accuracy methods, disputes, CAPA; dashboards from records. |
| 7 | AI assistant, assessments, certificates | Three AI modes with validation against reference data; timed randomised assessments; verifiable certificates. |
| 8 | Subscriptions, security testing, deployment | Razorpay test mode with server-side signature and webhook verification; entitlement checks; pen-test checklist; production deploy. |

## Out of scope for MVP
Real EHR integration, real claims submission, production billing, CEU accreditation, mobile apps.
