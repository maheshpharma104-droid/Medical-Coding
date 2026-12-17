import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/app-shell";
import { requireSession, dbContext } from "@/lib/auth/session";
import { canAny } from "@/lib/auth/rbac";
import { withContext } from "@/lib/db/pool";
import { NAV } from "@/lib/nav";
import { getBranding } from "@/lib/branding/service";
import { brandingCss } from "@/lib/branding/config";
import { SPECIALTIES } from "@/lib/specialties";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  const { unread, projects, institution, todo } = await withContext(dbContext(s), async (c) => {
    const t = await c.query("select count(*)::int n from case_allocations where assigned_to = $1 and status in ('assigned','in_progress','rework_required')", [s.userId]);
    const [n, p, i] = await Promise.all([
      c.query("select count(*)::int n from notifications where user_id = $1 and read_at is null", [s.userId]),
      c.query("select id, code, name, kind from projects where status = 'active' order by code"),
      c.query("select name from institutions where id = $1", [s.institutionId]),
    ]);
    return { unread: n.rows[0].n as number, projects: p.rows, institution: (i.rows[0]?.name as string) ?? "", todo: t.rows[0].n as number };
  });
  const selected = (await cookies()).get("mcq_project")?.value ?? null;
  const modules = NAV.filter((m) => canAny(s.roles, m.anyOf)).map(({ key, label, href, icon, group, status, phase, shortcut }) => ({ key, label, href, icon, group, status, phase, shortcut }));
  const brand = await getBranding(s.institutionId);
  const activeKinds = new Set(projects.map((p) => p.kind as string));
  const specialties = SPECIALTIES.filter((sp) => activeKinds.has(sp.key)).map((sp) => ({ key: sp.key, label: sp.label }));
  return (
    <>
    <style dangerouslySetInnerHTML={{ __html: brandingCss(brand) }} />
    <AppShell brand={{ name: brand.appName, logo: brand.logoDataUrl }} modules={modules} specialties={specialties} todo={todo} unread={unread} projects={projects.map(({ id, code, name }) => ({ id, code, name }))} selectedProject={projects.some((p) => p.id === selected) ? selected : null}
      user={{ name: s.fullName, email: s.email, roles: s.roles, institution: institution.replace(/\s*\(fictional demo tenant\)/, ""), isDemo: s.isDemo }}>
      {children}
    </AppShell>
    </>
  );
}
