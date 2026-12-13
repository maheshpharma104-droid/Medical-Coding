// Hosted build: apply migrations and seed (when a database is configured), then build.
// Demo users are seeded only when DEMO_PASSWORD is set, which should be preview environments only.
import { execSync } from "node:child_process";
const run = (cmd) => execSync(cmd, { stdio: "inherit" });
if (process.env.MIGRATION_DATABASE_URL) {
  if (!process.env.DATABASE_APP_PASSWORD) throw new Error("DATABASE_APP_PASSWORD is required with MIGRATION_DATABASE_URL");
  run("npx tsx scripts/migrate.ts");
  run("npx tsx scripts/seed.ts");
} else {
  console.warn("MIGRATION_DATABASE_URL not set: skipping migrations");
}
run("npx next build");
