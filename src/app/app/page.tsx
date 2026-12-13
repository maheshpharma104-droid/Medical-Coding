import Link from "next/link";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { canAny } from "@/lib/auth/rbac";
import { withContext } from "@/lib/db/pool";
import { NAV } from "@/lib/nav";
import { Badge, EmptyState, PageHeader, Panel, Stat } from "@/components/ui/page";

export const metadata: Metadata = { title: "Overview" };

const STATUS_ORDER = ["assigned", "in_progress", "on_hold", "query_raised", "submitted", "under_audit", "rework_required", "resubmitted", "approved", "completed"];

export default async function Overview() {
  const s = await requireAnyPermission(["dashboard.view"]);
  const projectId = (await cookies()).get("mcq_project")?.value ?? null;
  const team = hasPermission(s, "worklist.view_team");
  const data = await withContext(dbContext(s), async (c) => {
    const pFilter = projectId ? "and a.project_id = $2" : "";
    const args = projectId ? [s.userId, projectId] : [s.userId];
    const [mine, teamRows, courses, projects, releases, unread, project] = await Promise.all([
      c.query(`select status, count(*)::int n from case_allocations a where assigned_to = $1 ${pFilter} group by status`, args),
      team ? c.query(`select status, count(*)::int n from case_allocations a where true ${projectId ? "and a.project_id = $1" : ""} group by status`, projectId ? [projectId] : []) : Promise.resolve({ rows: [] }),
      c.query(`select count(*) filter (where status = 'published')::int published, count(*)::int total from courses`),
      c.query(`select count(*) filter (where status = 'active')::int active, count(*) filter (where status = 'draft')::int draft from projects`),
      c.query(`select count(*) filter (where validation_status = 'validated')::int validated, count(*)::int total, coalesce(sum(record_count),0)::int records from code_set_releases`),
      c.query(`select count(*)::int n from notifications where user_id = $1 and read_at is null`, [s.userId]),
      projectId ? c.query(`select code, name, fictional_client from projects where id = $1`, [projectId]) : Promise.resolve({ rows: [] }),
    ]);
    return { mine: mine.rows, team: teamRows.rows, courses: courses.rows[0], projects: projects.rows[0], releases: releases.rows[0], unread: unread.rows[0].n, project: project.rows[0] };
  });
  const sum = (rows: { n: number }[]) => rows.reduce((a, r) => a + r.n, 0);
  const by = (rows: { status: string; n: number }[], st: string) => rows.find((r) => r.status === st)?.n ?? 0;
  const myTotal = sum(data.mine);

  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader title={`Welcome, ${s.fullName.replace(/\s*\(demo\)/, "")}`}
        description={data.project ? `Filtered to ${data.project.code} · ${data.project.name} (${data.project.fictional_client}).` : "All figures below are counted live from the database. Nothing on this page is a sample number."} />

      <Panel title="My work">
        <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-line">
          <Stat label="Assigned to me" value={myTotal} />
          <Stat label="In progress" value={by(data.mine, "in_progress")} />
          <Stat label="Under audit" value={by(data.mine, "under_audit") + by(data.mine, "submitted")} />
          <Stat label="Rework" value={by(data.mine, "rework_required")} />
          <Stat label="Completed" value={by(data.mine, "completed") + by(data.mine, "approved")} />
        </div>
        {myTotal === 0 && <div className="border-t border-line"><EmptyState title="No cases are assigned to you yet." body="Case allocation and the production worklist are delivered in Phase 5, after the case library (Phase 4)." /></div>}
      </Panel>

      {team && (
        <Panel title="Team work queue">
          {sum(data.team) === 0 ? <EmptyState title="The team queue is empty." body="No allocations exist in this institution yet." /> : (
            <div className="flex flex-wrap gap-2 p-4">{STATUS_ORDER.map((st) => <Badge key={st}>{st.replace(/_/g, " ")}: {by(data.team, st)}</Badge>)}</div>
          )}
        </Panel>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        <Panel title="Learning">
          <Stat label="Published courses" value={`${data.courses.published} / ${data.courses.total}`} hint="Course tracks are registered; lesson content is authored in Phase 2." />
        </Panel>
        <Panel title="Projects">
          <Stat label="Active projects" value={data.projects.active} hint={`${data.projects.draft} expansion projects in draft.`} />
          <div className="px-4 pb-3"><Link href="/app/projects" className="text-xs underline">Open projects</Link></div>
        </Panel>
        <Panel title="Reference data">
          <Stat label="Validated releases" value={`${data.releases.validated} / ${data.releases.total}`} hint={`${data.releases.records.toLocaleString()} code records imported. Official code-set import is Phase 3.`} />
          <div className="px-4 pb-3"><Link href="/app/guidelines" className="text-xs underline">View registry</Link></div>
        </Panel>
      </div>

      <Panel title="Module availability">
        <table className="w-full text-[13px]">
          <caption className="sr-only">Module availability by delivery phase</caption>
          <thead><tr className="text-left text-xs text-muted border-b border-line"><th className="px-4 h-8 font-medium">Module</th><th className="px-4 font-medium">Status</th><th className="px-4 font-medium">Phase</th><th className="px-4 font-medium">Scope</th></tr></thead>
          <tbody>
            {NAV.filter((m) => canAny(s.roles, m.anyOf)).map((m) => (
              <tr key={m.key} className="border-b border-line last:border-0">
                <td className="px-4 py-2"><Link href={m.href} className="hover:underline">{m.label}</Link></td>
                <td className="px-4"><Badge tone={m.status === "available" ? "success" : m.status === "partial" ? "info" : "neutral"}>{m.status === "partial" ? "Foundation" : m.status === "available" ? "Available" : "Planned"}</Badge></td>
                <td className="px-4 tabular">{m.phase}</td>
                <td className="px-4 py-2 text-muted">{m.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="text-xs text-muted">Unread notifications: <span className="tabular">{data.unread}</span>. MedCodeIQ has not had a formal HIPAA compliance assessment and stores fictional data only.</p>
    </div>
  );
}
