import Link from "next/link";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { canAny } from "@/lib/auth/rbac";
import { withContext } from "@/lib/db/pool";
import { NAV } from "@/lib/nav";
import { Badge, EmptyState, PageHeader, Panel, Stat } from "@/components/ui/page";
import { specialtyOverview } from "@/lib/services/specialties";

export const metadata: Metadata = { title: "Overview" };

const STATUS_ORDER = ["assigned", "in_progress", "on_hold", "query_raised", "submitted", "under_audit", "rework_required", "resubmitted", "approved", "completed"];

export default async function Overview() {
  const s = await requireAnyPermission(["dashboard.view"]);
  const projectId = (await cookies()).get("mcq_project")?.value ?? null;
  const team = hasPermission(s, "worklist.view_team");
  const data = await withContext(dbContext(s), async (c) => {
    const pFilter = projectId ? "and a.project_id = $2" : "";
    const args = projectId ? [s.userId, projectId] : [s.userId];
    const [mine, teamRows, courses, projects, releases, unread, project, next] = await Promise.all([
      c.query(`select status, count(*)::int n from case_allocations a where assigned_to = $1 ${pFilter} group by status`, args),
      team ? c.query(`select status, count(*)::int n from case_allocations a where true ${projectId ? "and a.project_id = $1" : ""} group by status`, projectId ? [projectId] : []) : Promise.resolve({ rows: [] }),
      c.query(`select count(*) filter (where status = 'published')::int published, count(*)::int total from courses`),
      c.query(`select count(*) filter (where status = 'active')::int active, count(*) filter (where status = 'draft')::int draft from projects`),
      c.query(`select count(*) filter (where validation_status = 'validated')::int validated, count(*)::int total, coalesce(sum(record_count),0)::int records from code_set_releases`),
      c.query(`select count(*)::int n from notifications where user_id = $1 and read_at is null`, [s.userId]),
      projectId ? c.query(`select code, name, fictional_client from projects where id = $1`, [projectId]) : Promise.resolve({ rows: [] }),
      c.query(`select a.id, m.case_code, m.encounter_type, p.name project from case_allocations a join medical_cases m on m.id = a.case_id join projects p on p.id = a.project_id
        where a.assigned_to = $1 ${pFilter} and a.status in ('rework_required','in_progress','assigned')
        order by case a.status when 'rework_required' then 0 when 'in_progress' then 1 else 2 end, a.due_at nulls last, m.case_code limit 1`, args),
    ]);
    const specialties = (await specialtyOverview(c, s.userId)).filter((x) => x.active);
    return { specialties, mine: mine.rows, team: teamRows.rows, courses: courses.rows[0], projects: projects.rows[0], releases: releases.rows[0], unread: unread.rows[0].n, project: project.rows[0], next: next.rows[0] as { id: string; case_code: string; encounter_type: string; project: string } | undefined };
  });
  const sum = (rows: { n: number }[]) => rows.reduce((a, r) => a + r.n, 0);
  const by = (rows: { status: string; n: number }[], st: string) => rows.find((r) => r.status === st)?.n ?? 0;
  const myTotal = sum(data.mine);
  const toDo = by(data.mine, "assigned") + by(data.mine, "in_progress") + by(data.mine, "rework_required");
  const canCode = hasPermission(s, "worklist.own");

  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader title={`Welcome, ${s.fullName.replace(/\s*\(demo\)/, "")}`}
        description={data.project ? `Filtered to ${data.project.code} · ${data.project.name} (${data.project.fictional_client}).` : "Every number on this page is counted live from your records."} />

      <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-4">
        {canCode ? (
          <section className="relative overflow-hidden rounded-xl border border-line bg-panel shadow-card p-6" aria-label="Start coding">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-iris/10 blur-2xl" aria-hidden />
            <p className="text-[12px] font-medium text-accent">Next up</p>
            <h2 className="text-lg font-semibold tracking-tight mt-1">{toDo ? `${toDo} chart${toDo === 1 ? "" : "s"} waiting for you` : "No charts waiting for you"}</h2>
            <p className="text-muted mt-1">{data.next ? `${data.next.case_code} · ${data.next.encounter_type} · ${data.next.project}` : "When a team lead assigns charts, they appear here."}</p>
            <ol className="mt-4 grid sm:grid-cols-3 gap-2 text-[13px]">
              {["Read the doctor's note", "Add codes: search or accept AI suggestions", "Validate, submit, see your score"].map((t, i) => (
                <li key={t} className="flex items-start gap-2 rounded-lg bg-subtle/70 px-3 py-2"><span className="h-5 w-5 shrink-0 rounded-full bg-panel ring-1 ring-line grid place-items-center text-[11px] font-semibold">{i + 1}</span>{t}</li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap gap-2">
              {data.next && <Link href={`/app/worklist/${data.next.id}`} className="h-10 px-5 inline-flex items-center justify-center rounded-lg bg-iris text-white font-medium shadow-card hover:bg-iris-600">Start coding</Link>}
              <Link href="/app/worklist" className="h-10 px-4 inline-flex items-center justify-center rounded-lg border border-line bg-panel hover:bg-subtle">See all my charts</Link>
            </div>
          </section>
        ) : <div />}
        <Link href="/app/encoder" className="group rounded-xl border border-line bg-panel shadow-card p-6 flex flex-col hover:border-iris/50">
          <p className="text-[12px] font-medium text-accent">Code lookup</p>
          <h2 className="text-lg font-semibold tracking-tight mt-1">Find any code fast</h2>
          <p className="text-muted mt-1">Search by words, abbreviations or code. See notes, hierarchy and child codes.</p>
          <span className="mt-auto pt-5"><span className="flex items-center gap-2 h-10 rounded-lg border border-line bg-bg px-3 text-muted group-hover:border-iris/50"><span className="font-mono text-[12px] text-ink">E11.22</span><span className="text-[13px]">type 2 diabetes, kidney…</span><span className="ml-auto text-[11px] border border-line rounded px-1">g e</span></span></span>
        </Link>
      </div>

      {canAny(s.roles, ["learning.view", "worklist.own", "projects.view"]) && data.specialties.length > 0 && (
        <Panel title="Specialties" actions={<Link href="/app/specialties" className="text-xs underline text-muted hover:text-ink">All specialties</Link>}>
          <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-line">
            {data.specialties.map((x) => (
              <Link key={x.key} href={`/app/specialties/${x.key}`} className="px-4 py-3 hover:bg-subtle group">
                <p className="font-medium flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-highlight" aria-hidden />{x.label}</p>
                <p className="text-xs text-muted mt-1 tabular">{x.todo} to do · {x.done} done{x.avgScore != null ? ` · avg ${x.avgScore}%` : ""}</p>
                <p className="text-[11px] text-muted mt-1.5">Learn · Practice charts · Test · My scores</p>
              </Link>
            ))}
          </div>
        </Panel>
      )}

      <Panel title="My work">
        <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-line">
          <Stat label="Assigned to me" value={myTotal} />
          <Stat label="In progress" value={by(data.mine, "in_progress")} />
          <Stat label="Under audit" value={by(data.mine, "under_audit") + by(data.mine, "submitted")} />
          <Stat label="Rework" value={by(data.mine, "rework_required")} />
          <Stat label="Completed" value={by(data.mine, "completed") + by(data.mine, "approved")} />
        </div>
        {myTotal === 0 && <div className="border-t border-line"><EmptyState title="No cases are assigned to you yet." body="A trainer or team leader assigns fictional practice charts from the Assign charts page." /></div>}
      </Panel>

      {team && (
        <Panel title="Team work queue" actions={hasPermission(s, "worklist.allocate") ? <Link href="/app/assign" className="h-7 px-3 inline-flex items-center rounded-md bg-iris text-white text-xs font-medium hover:bg-iris-600">Assign charts</Link> : undefined}>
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

      <details className="group rounded-xl border border-line bg-panel shadow-card">
        <summary className="list-none cursor-pointer flex items-center justify-between h-11 px-4 text-[13px] font-semibold">What is built so far <span className="text-muted font-normal text-[12px] group-open:hidden">Show</span><span className="text-muted font-normal text-[12px] hidden group-open:inline">Hide</span></summary>
        <div className="border-t border-line">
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
        </div>
      </details>
      <p className="text-xs text-muted">Unread notifications: <span className="tabular">{data.unread}</span>. This platform has not had a formal HIPAA compliance assessment and stores fictional data only.</p>
    </div>
  );
}
