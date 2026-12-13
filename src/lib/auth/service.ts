/* Authentication business logic, independent of Next.js so it can be tested directly. */
import { z } from "zod";
import type { Pool } from "pg";
import { ANONYMOUS, getPool, recordAudit, withContext } from "../db/pool";
import { newOpaqueToken, sha256, verifyPassword } from "./password";

export const LoginInput = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

export type LoginResult =
  | { ok: true; token: string; userId: string; institutionId: string }
  | { ok: false; error: "invalid" | "locked" | "rate_limited" | "validation" };

const GENERIC_FAIL = { ok: false as const, error: "invalid" as const };

export async function login(
  raw: unknown,
  meta: { ip: string | null; userAgent: string | null },
  pool: Pool = getPool(),
): Promise<LoginResult> {
  const parsed = LoginInput.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "validation" };
  const { email, password } = parsed.data;
  const ttl = Number(process.env.SESSION_TTL_HOURS ?? 12);

  return withContext(ANONYMOUS, async (c) => {
    const allowedIp = (await c.query("select rate_limit_hit($1, 900, 30) ok", [`login-ip:${meta.ip ?? "unknown"}`])).rows[0].ok;
    const allowedAcct = (await c.query("select rate_limit_hit($1, 900, 10) ok", [`login-acct:${email}`])).rows[0].ok;
    if (!allowedIp || !allowedAcct) return { ok: false, error: "rate_limited" } as const;

    const u = (await c.query("select * from auth_find_user_for_login($1)", [email])).rows[0];
    if (!u) {
      await verifyPassword(password, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "=="); // equalise timing
      return GENERIC_FAIL;
    }
    if (u.locked_until && new Date(u.locked_until) > new Date()) return { ok: false, error: "locked" } as const;
    if (u.status !== "active") return GENERIC_FAIL;

    const ok = await verifyPassword(password, u.password_hash);
    await c.query("select auth_record_login($1, $2)", [u.id, ok]);
    if (!ok) return GENERIC_FAIL;

    const { token, hash } = newOpaqueToken();
    await c.query("select auth_create_session($1,$2,$3,$4,$5)", [u.id, hash, ttl, meta.ip, meta.userAgent ?? ""]);
    await c.query("select set_config('app.institution_id', $1, true), set_config('app.user_id', $2, true)", [u.institution_id, u.id]);
    await recordAudit(c, { institutionId: u.institution_id, actorId: u.id, action: "auth.login", entityType: "user", entityId: u.id, ip: meta.ip });
    return { ok: true, token, userId: u.id, institutionId: u.institution_id } as const;
  }, pool);
}

export async function logout(token: string, pool: Pool = getPool()) {
  await withContext(ANONYMOUS, (c) => c.query("select auth_revoke_session($1)", [sha256(token)]), pool);
}

export async function resolveSession(token: string, pool: Pool = getPool()) {
  return withContext(ANONYMOUS, async (c) => (await c.query("select * from auth_resolve_session($1)", [sha256(token)])).rows[0] ?? null, pool);
}
