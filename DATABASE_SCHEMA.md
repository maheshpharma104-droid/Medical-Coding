# Database schema

Full description: [docs/04-database-schema.md](docs/04-database-schema.md). Source of truth: plain SQL migrations in `db/migrations/` (0001–0007), applied with `npx tsx scripts/migrate.ts`.

Every table has row-level security forced on. Patterns: `tenant_isolation` (rows belong to one institution) and `read_shared` / `write_own` (institution_id null = platform content, writable only by the platform admin).

Added since the original document:
- **0006** coding workspace support (drafts, submissions, scoring).
- **0007** `branding_settings` (one platform row plus optional row per institution; hex colour and logo checks) and the Intern, Simulated Provider and Billing Specialist roles.
- Chart allocation uses `case_allocations` (assigned_to, assigned_by, priority, due_at, ai_mode, status with guarded transitions) and `batches` / `batch_members`.
