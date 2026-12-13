import { NextResponse } from "next/server";
import { z } from "zod";
import { apiHandler } from "@/lib/http/api";
import { dbContext } from "@/lib/auth/session";
import { canAny } from "@/lib/auth/rbac";
import { withContext } from "@/lib/db/pool";
import { NAV } from "@/lib/nav";

const Q = z.string().trim().min(2).max(80);

export const GET = apiHandler("dashboard.view", async (req, s) => {
  const parsed = Q.safeParse(new URL(req.url).searchParams.get("q") ?? "");
  if (!parsed.success) return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  const q = parsed.data;
  const needle = q.toLowerCase();
  const modules = NAV.filter((m) => canAny(s.roles, m.anyOf) && (m.label.toLowerCase().includes(needle) || m.summary.toLowerCase().includes(needle)))
    .map((m) => ({ type: "module", title: m.label, subtitle: m.summary, href: m.href }));
  const like = `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
  const [projects, courses] = await withContext(dbContext(s), async (c) => Promise.all([
    c.query(`select code, name, fictional_client from projects where status <> 'archived' and (name ilike $1 or code ilike $1 or specialty ilike $1 or fictional_client ilike $1) order by name limit 8`, [like]),
    c.query(`select slug, title, level from courses where status <> 'archived' and (title ilike $1 or summary ilike $1) order by sort_order limit 8`, [like]),
  ]));
  const results = [
    ...modules,
    ...projects.rows.map((p) => ({ type: "project", title: `${p.code} · ${p.name}`, subtitle: p.fictional_client, href: `/app/projects/${p.code}` })),
    ...(canAny(s.roles, ["learning.view", "learning.author"]) ? courses.rows.map((c) => ({ type: "course", title: c.title, subtitle: c.level, href: `/app/learning#${c.slug}` })) : []),
  ];
  return NextResponse.json({ q, results });
}, { ratePerMinute: 90 });
