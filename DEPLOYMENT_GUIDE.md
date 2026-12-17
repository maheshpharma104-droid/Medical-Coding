# Deployment guide

Steps: [docs/09-deployment.md](docs/09-deployment.md) (any Node host + Postgres 16) and [docs/11-preview-deployment.md](docs/11-preview-deployment.md) (Vercel + Neon preview).

Short version:
1. Create a Postgres 16 database and an app role without BYPASSRLS.
2. Set `DATABASE_URL` (app role) and `MIGRATION_DATABASE_URL` (owner).
3. `npm ci && npx tsx scripts/migrate.ts && npx tsx scripts/seed.ts` (set `DEMO_PASSWORD` only for demo environments).
4. `npx next build && npx next start`.

Hosting is not chosen yet; this is an open decision for the owner.
