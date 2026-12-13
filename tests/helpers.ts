import { Pool } from "pg";
export const DEMO_PW = "Test!Pass2026";
export const appPool = () => new Pool({ connectionString: process.env.TEST_DATABASE_URL ?? "postgres://medcodeiq_app:change-me@127.0.0.1:5432/medcodeiq_test", max: 4 });
export const ownerPool = () => new Pool({ connectionString: process.env.TEST_MIGRATION_DATABASE_URL ?? "postgres://postgres@127.0.0.1:5432/medcodeiq_test", max: 2 });

export async function userCtx(owner: Pool, email: string) {
  const { rows } = await owner.query(
    `select u.id, u.institution_id, array(select role_key from user_roles r where r.user_id = u.id) roles from users u where email = $1`, [email]);
  const r = rows[0];
  return { userId: r.id as string, institutionId: r.institution_id as string, roles: r.roles as string[] };
}
