# System architecture

## 1. Stack evaluation

| Layer | Recommended in brief | Decision | Reasoning |
|---|---|---|---|
| Frontend | Next.js, React, TypeScript | **Adopted** (Next.js 16, React 19, TS strict) | Server components keep data access and authorization on the server; one codebase for UI and APIs. |
| Styling | Tailwind CSS | **Adopted** (Tailwind 4) | Brand tokens as CSS variables; light/dark via a class. |
| Components | shadcn/ui or equivalent | **Deferred** | Phase 1 uses small in-house accessible primitives (tables, badges, panels). shadcn/Radix can be added for dialogs/menus in Phase 2 without lock-in. |
| Database | PostgreSQL | **Adopted** (Postgres 16) | RLS, check constraints, triggers, full-text and trigram search for code lookup. |
| Auth | Supabase Auth or equivalent | **Built-in for MVP, Supabase-compatible** | Runs with zero external accounts: scrypt hashes, opaque DB sessions, lockout, rate limits. The session resolver is a single function, so Supabase Auth (or another IdP) can replace it in Phase 2 if chosen. |
| Backend | Secure server-side APIs | **Adopted**: route handlers + server actions | Every handler: session → permission → rate limit → validated input → RLS-scoped transaction. |
| Charts | Recharts | Phase 6 | Not needed until analytics. |
| Storage | Private object storage | Phase 4/7 | Supabase Storage or S3-compatible with signed URLs; only keys stored in DB. |
| Hosting | Vercel or equivalent | **Open decision** | Vercel + Supabase/Neon Postgres is simplest. RLS needs a Postgres where we control roles (Supabase, Neon, RDS all fine). |
| ORM | (not specified) | **None**: plain SQL migrations + `pg` | RLS, triggers and policies are first-class SQL; no paid or heavy dependency. |

## 2. Layering

```
src/app/**            Presentation: pages (server components), client islands, server actions, API routes
src/lib/services/**   Business logic (no Next.js imports, unit/integration-testable)
src/lib/auth/**       rbac.ts (permission catalogue), password.ts, service.ts (login), session.ts (Next glue)
src/lib/db/pool.ts    Data access: withContext() sets tenant/user per transaction; recordAudit()
src/proxy.ts          Network-boundary guard: real 307s for unauthenticated/unauthorized page requests
db/migrations/*.sql   Schema, constraints, triggers, RLS policies, SECURITY DEFINER auth functions
db/seed/*.ts          Original catalogue content (projects, tracks, plans, registry); no CPT content
```

Validation uses zod at every input boundary. Authorization is checked in three places: the proxy (route level),
the page/action/API handler (permission level), and Postgres RLS (row level).

## 3. Security model

- **Two database roles.** Migrations run as the owner. The app runs as `medcodeiq_app`: not superuser, no BYPASSRLS, owns no tables. All tables have `FORCE ROW LEVEL SECURITY`.
- **Per-transaction context.** `withContext` sets `app.user_id`, `app.institution_id`, `app.is_platform_admin`, `app.answer_access` with `set_config(..., true)`, so values die with the transaction and cannot leak across pooled connections.
- **Tenant isolation.** Tenant tables: `institution_id = app_institution()`. Shared content (`institution_id is null`) is readable by all tenants, writable only by the platform.
- **Answer keys.** `reference_answers`, `assessment_questions`, `lesson_checks` are readable only when the server has verified `answers.view` and set `app.answer_access`. Candidates use views without answer columns.
- **Sessions.** 256-bit random tokens; only SHA-256 stored; httpOnly, SameSite=Lax, Secure in production; server-side revocation.
- **Login hardening.** Generic errors, timing equalisation, 5-failure lockout for 15 minutes, per-IP and per-account rate limits in Postgres.
- **Headers.** CSP, frame-ancestors none, nosniff, referrer policy, permissions policy, HSTS in production; `x-powered-by` removed.
- **CSRF.** Server actions are POST-only with Next.js origin checks; API routes are read-only GETs in Phase 1. Any future mutating API route must check Origin.
- **Audit trail.** Append-only table (trigger blocks UPDATE/DELETE even for the owner; runtime role has no UPDATE/DELETE grant).
- **CPT licensing.** A check constraint rejects any CPT release not marked licensed.

## 4. Workflow enforcement in the database

`case_allocations.status` transitions are validated against `allocation_transitions` by trigger, and every change is
written to `allocation_status_history` with the acting user. An application bug cannot skip audit or jump a case from
"assigned" to "approved".

## 5. Request flow

1. Proxy resolves the session cookie and checks the module permission for `/app/*`.
2. Page/action calls `requireAnyPermission` / `requirePermission` again.
3. Data access via `withContext(dbContext(session))`; RLS filters rows.
4. Mutations write `audit_trail` in the same transaction.

## 6. Known architecture gaps (tracked in the roadmap)

- Rate limiting is Postgres-backed; at scale move to Redis/edge.
- No background job runner yet (needed for imports, notifications, renewals in Phases 3 and 8).
- Single region; backup/restore depends on the chosen Postgres host (see deployment guide).
