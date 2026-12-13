/* Rebuilds the test database from migrations + seed before the run. Never points at the dev DB. */
import { execFileSync } from "node:child_process";

export default async function setup() {
  const admin = process.env.TEST_MIGRATION_DATABASE_URL ?? "postgres://postgres@127.0.0.1:5432/medcodeiq_test";
  if (!/_test(\?|$)/.test(admin)) throw new Error("refusing to reset a database whose name does not end in _test");
  const env = { ...process.env, MIGRATION_DATABASE_URL: admin, DEMO_PASSWORD: "Test!Pass2026", NODE_ENV: "test" } as NodeJS.ProcessEnv;
  execFileSync("npx", ["tsx", "scripts/migrate.ts", "--reset"], { env, stdio: "pipe" });
  execFileSync("npx", ["tsx", "scripts/seed.ts"], { env, stdio: "pipe" });
  process.env.TEST_DATABASE_URL ??= "postgres://medcodeiq_app:change-me@127.0.0.1:5432/medcodeiq_test";
  process.env.TEST_MIGRATION_DATABASE_URL = admin;
}
