# Security checklist

Detailed list: [docs/07-security-checklist.md](docs/07-security-checklist.md).

- Row-level security forced on every table; app connects as `medcodeiq_app` (no BYPASSRLS).
- Permissions checked on the server for every page, action and API route; `src/proxy.ts` adds a route guard (including sub-pages such as Settings > Branding).
- Answer keys only readable with `answers.view`; never shipped to coder screens or the preview.
- Chart assignment only to active members of the caller's own institution, only to roles that code charts, beginner charts only for students; every assignment is audited.
- Passwords hashed with scrypt; sessions in the database; lockout and rate limits on sign-in.
- No secrets, service-role keys or DB credentials in frontend code. Razorpay only in test mode (not yet connected).
- Fictional data only. No HIPAA compliance is claimed.
