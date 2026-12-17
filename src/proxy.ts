import { NextResponse, type NextRequest } from "next/server";
import { resolveSession } from "@/lib/auth/service";
import { canAny } from "@/lib/auth/rbac";
import { NAV } from "@/lib/nav";

/**
 * Network-boundary guard for /app pages, so unauthenticated and unauthorized requests get a
 * real 307 before any HTML streams. Every page, action and API handler still re-checks
 * permissions itself; this proxy is an additional layer, not the only one.
 */
/** Sub-pages that need more than their parent module's permission. */
const SUB_GUARDS: { href: string; anyOf: Parameters<typeof canAny>[1] }[] = [
  { href: "/app/settings/branding", anyOf: ["branding.manage"] },
];
const BY_LENGTH = [...SUB_GUARDS, ...NAV].sort((a, b) => b.href.length - a.href.length);

export async function proxy(req: NextRequest) {
  const token = req.cookies.get("mcq_session")?.value;
  const session = token && token.length <= 100 ? await resolveSession(token).catch(() => null) : null;
  if (!session) {
    const res = NextResponse.redirect(new URL("/login", req.url));
    if (token) res.cookies.delete("mcq_session");
    return res;
  }
  const path = req.nextUrl.pathname;
  if (path === "/app/forbidden") return NextResponse.next();
  const mod = BY_LENGTH.find((m) => path === m.href || path.startsWith(m.href + "/"));
  if (mod && !canAny(session.roles, mod.anyOf)) return NextResponse.redirect(new URL("/app/forbidden", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/app", "/app/:path*"] };
