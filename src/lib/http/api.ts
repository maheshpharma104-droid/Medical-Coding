import "server-only";
import { NextResponse } from "next/server";
import { ForbiddenError, getSession, type Session } from "@/lib/auth/session";
import { can, type Permission } from "@/lib/auth/rbac";
import { ANONYMOUS, withContext } from "@/lib/db/pool";

/** Wraps an API handler with authentication, permission check, per-user rate limit and safe errors. */
export function apiHandler(
  permission: Permission | null,
  handler: (req: Request, s: Session) => Promise<Response>,
  opts: { ratePerMinute?: number } = {},
) {
  return async (req: Request) => {
    try {
      const s = await getSession();
      if (!s) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
      if (permission && !can(s.roles, permission)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
      const limit = opts.ratePerMinute ?? 120;
      const ok = await withContext(ANONYMOUS, async (c) => (await c.query("select rate_limit_hit($1, 60, $2) ok", [`api:${s.userId}:${new URL(req.url).pathname}`, limit])).rows[0].ok);
      if (!ok) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });
      return await handler(req, s);
    } catch (e) {
      if (e instanceof ForbiddenError) return NextResponse.json({ error: "forbidden" }, { status: 403 });
      console.error("api error", e);
      return NextResponse.json({ error: "internal_error" }, { status: 500 });
    }
  };
}
