/**
 * Runtime connection string, always for the least-privileged medcodeiq_app role.
 * 1. DATABASE_URL, if it already uses the medcodeiq_app role.
 * 2. Otherwise derived from MIGRATION_DATABASE_URL + DATABASE_APP_PASSWORD. Hosting integrations
 *    (e.g. Vercel + Neon) inject an owner-role DATABASE_URL, which is deliberately ignored.
 */
export const APP_ROLE = "medcodeiq_app";

export function appDatabaseUrl(env: Record<string, string | undefined> = process.env): string {
  if (env.DATABASE_URL && safeUser(env.DATABASE_URL) === APP_ROLE) return env.DATABASE_URL;
  const owner = env.MIGRATION_DATABASE_URL, pw = env.DATABASE_APP_PASSWORD;
  if (owner && pw) {
    const u = new URL(owner);
    u.username = APP_ROLE;
    u.password = pw;
    return u.toString();
  }
  throw new Error("Set DATABASE_URL for the medcodeiq_app role, or MIGRATION_DATABASE_URL and DATABASE_APP_PASSWORD");
}

function safeUser(url: string): string | null {
  try { return decodeURIComponent(new URL(url).username); } catch { return null; }
}
