import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ANONYMOUS, withContext, type DbContext } from "../db/pool";
import { sha256 } from "./password";
import { can, permissionsFor, type Permission } from "./rbac";

export const SESSION_COOKIE = "mcq_session";

export interface Session {
  sessionId: string;
  userId: string;
  institutionId: string;
  email: string;
  fullName: string;
  roles: string[];
  isDemo: boolean;
}

/** Resolves the session cookie against the database. Cached per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const rows = await withContext(ANONYMOUS, async (c) =>
    (await c.query("select * from auth_resolve_session($1)", [sha256(token)])).rows,
  );
  const r = rows[0];
  if (!r) return null;
  return {
    sessionId: r.session_id, userId: r.user_id, institutionId: r.institution_id,
    email: r.email, fullName: r.full_name, roles: r.roles, isDemo: r.is_demo,
  };
});

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

export class ForbiddenError extends Error {
  constructor(public permission: string) { super(`forbidden: ${permission}`); }
}

/** Server-side authorization gate. Use in every page, action and API handler. */
export async function requirePermission(permission: Permission): Promise<Session> {
  const s = await requireSession();
  if (!can(s.roles, permission)) throw new ForbiddenError(permission);
  return s;
}

export function hasPermission(s: Session, p: Permission) {
  return can(s.roles, p);
}

export function sessionPermissions(s: Session) {
  return permissionsFor(s.roles);
}

/** Database context for a session. Answer-key access is only granted when the role permits it. */
export function dbContext(s: Session, opts: { answers?: boolean } = {}): DbContext {
  const isPlatformAdmin = can(s.roles, "platform.admin");
  if (opts.answers && !can(s.roles, "answers.view")) throw new ForbiddenError("answers.view");
  return { userId: s.userId, institutionId: s.institutionId, isPlatformAdmin, answerAccess: !!opts.answers };
}

export async function clientIp(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || h.get("x-real-ip") || null;
  return ip && /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : null;
}

/** Page guard: redirects to the 403 page when the user has none of the permissions. */
export async function requireAnyPermission(perms: readonly Permission[]): Promise<Session> {
  const s = await requireSession();
  if (!perms.some((p) => can(s.roles, p))) redirect("/app/forbidden");
  return s;
}
