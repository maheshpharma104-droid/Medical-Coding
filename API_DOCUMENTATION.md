# API documentation

All endpoints need a signed-in session cookie unless noted, check permissions on the server and return JSON. Errors: `401 unauthenticated`, `403 forbidden`, `400 invalid_*`.

| Method | Path | Permission | Returns |
|---|---|---|---|
| GET | `/api/health` | none | `{ status, db, codeSystems }` service health (503 if the database is unreachable) |
| GET | `/api/v1/me` | signed in | user, roles and server-computed permissions |
| GET | `/api/v1/projects` | `projects.view` | projects visible to the user's institution |
| GET | `/api/v1/search?q=` | `dashboard.view` | modules, projects and codes matching `q` (2–80 chars), filtered by role |

Screen actions (assign charts, save/validate/submit a chart, branding) are Next.js server actions in `src/app/app/**/actions.ts`. Each one re-checks its permission (`worklist.allocate`, `worklist.own`, `branding.manage`) and validates input with zod; they are not a public API.
