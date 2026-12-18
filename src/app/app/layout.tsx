import { TopShell } from "@/components/shell/top-shell";
import { requireSession, dbContext } from "@/lib/auth/session";
import { canAny, can } from "@/lib/auth/rbac";
import { withContext } from "@/lib/db/pool";
import { NAV } from "@/lib/nav";
import { getBranding } from "@/lib/branding/service";
import { brandingCss } from "@/lib/branding/config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  const { unread, institution } = await withContext(dbContext(s), async (c) => {
    const [n, i] = await Promise.all([
      c.query("select count(*)::int n from notifications where user_id = $1 and read_at is null", [s.userId]),
      c.query("select name from institutions where id = $1", [s.institutionId]),
    ]);
    return { unread: n.rows[0].n as number, institution: (i.rows[0]?.name as string) ?? "" };
  });
  const allowed = NAV.filter((m) => canAny(s.roles, m.anyOf)).map(({ key, label, href, icon, place }) => ({ key, label, href, icon, place }));
  const brand = await getBranding(s.institutionId);
  const extra = can(s.roles, "branding.manage") ? [{ key: "branding", label: "Branding", href: "/app/settings/branding", icon: "Palette" }] : [];
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: brandingCss(brand) }} />
      <TopShell brand={{ name: brand.appName, logo: brand.logoDataUrl }} top={allowed.filter((m) => m.place === "top")} menu={allowed.filter((m) => m.place === "menu")} extraMenu={extra} unread={unread}
        user={{ name: s.fullName, email: s.email, roles: s.roles, institution: institution.replace(/\s*\(fictional demo tenant\)/, ""), isDemo: s.isDemo }}>
        {children}
      </TopShell>
    </>
  );
}
