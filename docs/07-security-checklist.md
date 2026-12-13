# Security checklist

Status key: **Done** (implemented and covered by a passing test), **Done (untested)**, **Partial**, **Planned (phase)**.

| Control | Status | Evidence / notes |
|---|---|---|
| Secure authentication (scrypt, opaque sessions) | Done | `src/lib/auth/password.ts`, `service.ts`; tests in `tests/unit/password-and-params.test.ts`, `tests/integration/workflow-and-auth.test.ts` |
| Session tokens stored hashed, revocable, expiring | Done | `sessions.token_hash`; logout test |
| Account lockout and login rate limiting | Done | 5 failures → 15 min lock; per-IP and per-account limits; tests |
| Password reset | Planned (2) | `auth_tokens` table exists; flow not built |
| Email verification | Planned (2) | Needs an email provider decision |
| Role-based authorization on the server | Done | Proxy + `requirePermission` + API wrapper; HTTP tests for 401/403/redirects |
| Row-level security / multi-tenant isolation | Done | Migration 0005; 7 isolation tests |
| Answer keys unreachable by coders | Done | RLS `answer_access`; tests |
| Input validation | Done for existing inputs | zod on login, project create/status, search, ids |
| SQL injection | Done | Parameterised queries only; ORDER BY columns whitelisted (unit test) |
| Cross-site scripting | Done (untested) | React escaping; no user HTML rendered; CSP. Inline theme script needs `'unsafe-inline'` for scripts; move to nonce-based CSP in Phase 8 |
| CSRF | Done for server actions | Next.js origin check on POST server actions; no mutating API routes yet |
| Clickjacking | Done | `frame-ancestors 'none'`, `X-Frame-Options: DENY`; HTTP test |
| API rate limiting | Done | Per-user per-route limits (`apiHandler`) |
| Server-side entitlement validation | Planned (8) | Plans carry entitlement keys; enforcement with subscriptions |
| Secret management | Done | Secrets only in env vars; `.env*.local` git-ignored; licensed-data table stores secret *names* only |
| Private storage + signed URLs | Planned (4/7) | Schema stores object keys only |
| Activity logging / audit trail | Done | Append-only `audit_trail`; tests prove UPDATE/DELETE blocked |
| Backup and recovery | Planned (8) | Depends on host; see deployment guide |
| Payment signature + webhook verification | Planned (8) | `webhook_events` idempotency table exists |
| Bulk-extraction controls (watermarks, rate limits) | Partial | API rate limits exist; watermarking with case content in Phase 4. Browser content can never be made impossible to copy or screenshot. |
| Dependency audit | Done at time of writing | `npm install` reported 0 vulnerabilities |
| HIPAA | Not claimed | No formal assessment. Platform stores fictional data only. |
