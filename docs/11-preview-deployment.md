# Live preview on Vercel + Neon (free tiers)

Goal: a private preview link with fictional demo accounts. About 10 minutes of clicking.

## What the owner needs
- GitHub repo `medcodeiq` with the code pushed (Claude does the push once the repo is added to the project).
- A Vercel account (free Hobby plan), signed in with GitHub.
- A Neon Postgres database, created from inside Vercel (Storage → Neon, free plan). Supabase Postgres also works.

## Steps
1. Vercel → **Add New → Project** → import `medcodeiq`. Framework: Next.js. Leave build settings default (the repo's `vercel-build` script runs migrations, seeding and the build).
2. Before the first deploy, open **Storage → Create → Neon (Postgres)** and connect it to the project. Vercel adds `DATABASE_URL` and others automatically.
3. In **Settings → Environment Variables**, add:
   | Name | Value |
   |---|---|
   | `MIGRATION_DATABASE_URL` | copy the value of Neon's **unpooled** owner URL (`DATABASE_URL_UNPOOLED`) |
   | `DATABASE_APP_PASSWORD` | any long random password (used for the restricted app role) |
   | `DEMO_PASSWORD` | password for the fictional demo accounts |
   | `SHOW_DEMO_ACCOUNTS` | `true` |
4. **Delete or rename the `DATABASE_URL` variable Vercel added** (it uses the owner role, which bypasses the least-privilege design). The app derives its connection from the two variables above.
5. Deploy. Open the URL, sign in with e.g. `student@lumenridge.demo.medcodeiq.test` and your `DEMO_PASSWORD`.

## Before real users
Remove `DEMO_PASSWORD` and `SHOW_DEMO_ACCOUNTS`, deactivate demo users, and set up backups (see `09-deployment.md`).

Verified locally on 13 Dec 2026 by building a fresh database with only `MIGRATION_DATABASE_URL` + `DATABASE_APP_PASSWORD` set. Not yet verified on Vercel or Neon themselves.
