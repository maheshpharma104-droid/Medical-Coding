/**
 * Runtime connection string. Prefer DATABASE_URL (must use the medcodeiq_app role).
 * Otherwise derive it from MIGRATION_DATABASE_URL + DATABASE_APP_PASSWORD, so a hosted
 * preview needs only the provider's connection string and one generated password.
 */
export function appDatabaseUrl(env: Record<string, string | undefined> = process.env): string {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  const owner = env.MIGRATION_DATABASE_URL, pw = env.DATABASE_APP_PASSWORD;
  if (!owner || !pw) throw new Error("Set DATABASE_URL, or MIGRATION_DATABASE_URL and DATABASE_APP_PASSWORD");
  const u = new URL(owner);
  u.username = "medcodeiq_app";
  u.password = pw;
  return u.toString();
}
