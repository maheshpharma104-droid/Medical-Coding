import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { ROLES, ROLE_PERMISSIONS, PERMISSIONS, type RoleKey, type Permission } from "@/lib/auth/rbac";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui/page";
import { DataTable, TableToolbar, parseTableParams, type Column } from "@/components/ui/data-table";
import { roleLabel } from "@/lib/roles";

export const metadata: Metadata = { title: "Administration" };

interface UserRow { id: string; full_name: string; email: string; status: string; institution: string; roles: string[]; last_login_at: string | null; is_demo: boolean }
const SORTS: Record<string, string> = { name: "u.full_name", email: "u.email", status: "u.status", login: "u.last_login_at", institution: "i.name" };

export default async function Admin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireAnyPermission(["users.manage", "platform.admin", "audit_log.view"]);
  const p = parseTableParams(await searchParams, { sortable: Object.keys(SORTS), defaultSort: "name", filterKeys: ["role"] });
  const platform = hasPermission(s, "platform.admin");
  const where: string[] = []; const args: unknown[] = [];
  if (p.q) { args.push(`%${p.q.replace(/[\\%_]/g, (c) => "\\" + c)}%`); where.push(`(u.full_name ilike $${args.length} or u.email ilike $${args.length})`); }
  if (p.filters.role) { args.push(p.filters.role); where.push(`exists (select 1 from user_roles r where r.user_id = u.id and r.role_key = $${args.length})`); }
  const w = where.length ? `where ${where.join(" and ")}` : "";
  const data = await withContext(dbContext(s), async (c) => {
    const canUsers = hasPermission(s, "users.manage") || platform;
    const total = canUsers ? (await c.query(`select count(*)::int n from users u ${w}`, args)).rows[0].n : 0;
    const users = canUsers ? (await c.query(
      `select u.id, u.full_name, u.email, u.status, u.last_login_at, u.is_demo, i.name institution,
         array(select role_key from user_roles r where r.user_id = u.id order by role_key) roles
       from users u join institutions i on i.id = u.institution_id ${w}
       order by ${SORTS[p.sort]} ${p.dir} nulls last limit ${p.pageSize} offset ${(p.page - 1) * p.pageSize}`, args)).rows : [];
    const audit = hasPermission(s, "audit_log.view") ? (await c.query(
      `select a.id, a.action, a.entity_type, a.entity_id, a.created_at, u.full_name actor from audit_trail a left join users u on u.id = a.actor_id order by a.id desc limit 25`)).rows : [];
    const tenants = platform ? (await c.query(`select name, kind, status, (select count(*)::int from users u where u.institution_id = i.id) users from institutions i order by name`)).rows : [];
    return { users: users as UserRow[], total: total as number, audit, tenants };
  });

  const cols: Column<UserRow>[] = [
    { key: "name", label: "Name", sortable: true, render: (r) => <span className="font-medium">{r.full_name}{r.is_demo && <> <Badge tone="warning">demo</Badge></>}</span> },
    { key: "email", label: "Email", sortable: true, className: "text-xs", render: (r) => r.email },
    { key: "roles", label: "Roles", render: (r) => <div className="flex flex-wrap gap-1">{r.roles.map((x) => <Badge key={x}>{roleLabel(x)}</Badge>)}</div> },
    ...(platform ? [{ key: "institution", label: "Institution", sortable: true, className: "text-xs", render: (r: UserRow) => r.institution }] : []),
    { key: "status", label: "Status", sortable: true, render: (r) => <Badge tone={r.status === "active" ? "success" : "warning"}>{r.status}</Badge> },
    { key: "login", label: "Last sign-in", sortable: true, className: "text-xs tabular whitespace-nowrap", render: (r) => r.last_login_at ? new Date(r.last_login_at).toISOString().replace("T", " ").slice(0, 16) + " UTC" : "Never" },
  ];
  const roleKeys = Object.keys(ROLES) as RoleKey[];

  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader title="Administration" badge={<Badge tone="info">Foundation</Badge>}
        description={platform ? "Platform view: all tenants are visible because you are a super administrator." : "Institution view: row-level security limits every query below to your institution."} />
      {(hasPermission(s, "users.manage") || platform) && (
        <Panel title="Users">
          <TableToolbar base="/app/admin" params={p} filters={[{ key: "role", label: "Role", options: roleKeys.map((k) => ({ value: k, label: ROLES[k].name })) }]} />
          <DataTable base="/app/admin" caption="Users" columns={cols} rows={data.users} total={data.total} params={p} rowKey={(r) => r.id} empty={<EmptyState title="No users match." />} />
          <p className="px-3 py-2 border-t border-line text-xs text-muted">Inviting users, role changes and batch management arrive in Phase 2.</p>
        </Panel>
      )}
      {platform && (
        <Panel title="Tenants">
          <ul className="divide-y divide-line">{data.tenants.map((t) => <li key={t.name} className="px-4 py-2 flex gap-2 items-center"><span className="flex-1">{t.name}</span><Badge>{t.kind}</Badge><span className="text-xs text-muted tabular">{t.users} users</span></li>)}</ul>
        </Panel>
      )}
      <Panel title="Role permission matrix">
        <div className="overflow-x-auto"><table className="w-full text-xs">
          <caption className="sr-only">Permissions granted to each role</caption>
          <thead><tr className="border-b border-line bg-subtle/60"><th scope="col" className="text-left px-3 h-9 font-medium text-muted">Permission</th>{roleKeys.map((r) => <th scope="col" key={r} className="px-2 font-medium text-muted whitespace-nowrap">{ROLES[r].name}</th>)}</tr></thead>
          <tbody>{(Object.keys(PERMISSIONS) as Permission[]).map((perm) => (
            <tr key={perm} className="border-b border-line last:border-0">
              <th scope="row" className="text-left px-3 py-1.5 font-normal"><span className="font-mono">{perm}</span><span className="block text-muted">{PERMISSIONS[perm]}</span></th>
              {roleKeys.map((r) => <td key={r} className="text-center">{ROLE_PERMISSIONS[r].includes(perm) ? <span className="text-success-ink" aria-label="granted">●</span> : <span className="text-line" aria-label="not granted">·</span>}</td>)}
            </tr>
          ))}</tbody>
        </table></div>
      </Panel>
      {hasPermission(s, "audit_log.view") && (
        <Panel title="Audit trail (latest 25)">
          {data.audit.length === 0 ? <EmptyState title="No audit events yet." /> : (
            <table className="w-full text-xs"><caption className="sr-only">Audit trail</caption><tbody>{data.audit.map((a) => (
              <tr key={a.id} className="border-b border-line last:border-0"><td className="px-3 py-1.5 tabular whitespace-nowrap text-muted">{new Date(a.created_at).toISOString().replace("T", " ").slice(0, 19)}</td><td className="px-3 font-mono">{a.action}</td><td className="px-3">{a.actor ?? "system"}</td><td className="px-3 text-muted">{a.entity_type} {a.entity_id?.slice(0, 8)}</td></tr>
            ))}</tbody></table>
          )}
        </Panel>
      )}
    </div>
  );
}
