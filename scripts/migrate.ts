/* Applies db/migrations/*.sql in order, recording each in schema_migrations.
 * Uses MIGRATION_DATABASE_URL (owner role). --reset drops and recreates the public schema (dev only). */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { Client } from "pg";

async function main() {
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) throw new Error("MIGRATION_DATABASE_URL is not set");
  const c = new Client({ connectionString: url });
  await c.connect();
  if (process.argv.includes("--reset")) {
    if (process.env.NODE_ENV === "production") throw new Error("refusing --reset in production");
    await c.query("drop schema public cascade; create schema public;");
    console.log("schema reset");
  }
  await c.query(`create table if not exists schema_migrations(
    name text primary key, sha256 text not null, applied_at timestamptz not null default now())`);
  const dir = join(process.cwd(), "db", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    const sql = readFileSync(join(dir, f), "utf8");
    const sha = createHash("sha256").update(sql).digest("hex");
    const { rows } = await c.query("select sha256 from schema_migrations where name = $1", [f]);
    if (rows.length) {
      if (rows[0].sha256 !== sha) throw new Error(`migration ${f} was modified after being applied`);
      continue;
    }
    await c.query("begin");
    try {
      await c.query(sql);
      await c.query("insert into schema_migrations(name, sha256) values ($1,$2)", [f, sha]);
      await c.query("commit");
      console.log("applied", f);
    } catch (e) {
      await c.query("rollback");
      throw new Error(`migration ${f} failed: ${(e as Error).message}`);
    }
  }
  const appPw = process.env.DATABASE_APP_PASSWORD;
  if (appPw) await c.query(`alter role medcodeiq_app with password '${appPw.replace(/'/g, "''")}'`);
  await c.end();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
