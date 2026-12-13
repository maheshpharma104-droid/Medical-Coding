# Deployment and local setup

## Local development
Requirements: Node 20+ (tested on 22), PostgreSQL 15+ (tested on 16).

```bash
cp .env.example .env.local            # edit passwords
createdb medcodeiq
npm install
set -a; . ./.env.local; set +a
npm run db:migrate                    # creates schema, RLS, the medcodeiq_app role
npm run db:seed                       # catalogue + fictional demo tenants/users (DEMO_PASSWORD)
npm run dev                           # http://localhost:3000
```

Sign in with any demo account listed on the login page and the `DEMO_PASSWORD` you set.

## Tests
```bash
createdb medcodeiq_test
npm test                                            # unit + integration (rebuilds medcodeiq_test)
npm run build && DATABASE_URL=<app-url-for-medcodeiq_test> npx next start -p 3100 &
MCQ_BASE_URL=http://localhost:3100 npm test         # adds the HTTP smoke suite
```

## Production (recommended path, not yet performed)
1. **Database:** a managed Postgres where you control roles (Supabase, Neon, AWS RDS). Run migrations with the owner URL from CI, never from the app.
2. **App role:** set a strong `DATABASE_APP_PASSWORD`; the app's `DATABASE_URL` must use `medcodeiq_app`, never the owner.
3. **Hosting:** Vercel (or any Node host). Set `DATABASE_URL`, `SESSION_TTL_HOURS`; do not set `DEMO_PASSWORD` or `SHOW_DEMO_ACCOUNTS` in production.
4. **Do not seed demo users in production:** run `db:seed` without `DEMO_PASSWORD` to load catalogue data only.
5. **TLS** is provided by the host; HSTS is sent automatically in production builds.
6. **Backups:** enable point-in-time recovery on the Postgres host and test a restore before launch.
7. **Connection pooling:** with serverless hosting use the provider's pooler (transaction mode is fine: all context is set per transaction).

Nothing has been deployed. Hosting, domain, database provider, email provider and Razorpay credentials are open decisions.
