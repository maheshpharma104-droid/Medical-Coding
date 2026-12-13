import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { Badge, ErrorState, PageHeader, Panel, Stat } from "@/components/ui/page";
import { setProjectStatusAction } from "../actions";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectDetail({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ error?: string }> }) {
  const s = await requireAnyPermission(["projects.view"]);
  const { code } = await params;
  const { error } = await searchParams;
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) notFound();
  const data = await withContext(dbContext(s), async (c) => {
    const p = await c.query(`select * from projects where code = $1 order by institution_id nulls last limit 1`, [code]);
    if (!p.rowCount) return null;
    const docs = await c.query(`select id, doc_type, title, body_md, version from project_documents where project_id = $1 order by doc_type, title`, [p.rows[0].id]);
    const alloc = await c.query(`select count(*)::int n from case_allocations where project_id = $1`, [p.rows[0].id]);
    return { p: p.rows[0], docs: docs.rows, allocations: alloc.rows[0].n as number };
  });
  if (!data) notFound();
  const { p, docs } = data;
  const canManage = hasPermission(s, "projects.manage");
  const editable = canManage && (p.institution_id !== null || hasPermission(s, "platform.admin"));

  return (
    <div className="max-w-5xl space-y-4">
      <PageHeader title={p.name} badge={<Badge tone={p.status === "active" ? "success" : p.status === "draft" ? "warning" : "neutral"}>{p.status}</Badge>}
        description={`${p.code} · ${p.fictional_client} · ${p.specialty}`}
        actions={editable ? (
          <form action={setProjectStatusAction} className="flex gap-2">
            <input type="hidden" name="id" value={p.id} /><input type="hidden" name="code" value={p.code} />
            {p.status !== "active" && <button name="status" value="active" className="h-8 px-3 rounded-md border border-line text-xs hover:bg-subtle">Activate</button>}
            {p.status !== "archived" && <button name="status" value="archived" className="h-8 px-3 rounded-md border border-line text-xs hover:bg-subtle">Archive</button>}
          </form>
        ) : null} />
      {error === "read_only" && <ErrorState title="This is a platform template project." body="Institution administrators cannot change platform templates. Create an institution project instead." />}
      <Panel title="Targets">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-line">
          <Stat label="Quality target" value={p.quality_target_pct ? `${Number(p.quality_target_pct)}%` : "Not set"} />
          <Stat label="Productivity" value={p.productivity_target_per_day ? `${Number(p.productivity_target_per_day)}/day` : "Not set"} />
          <Stat label="Turnaround" value={p.tat_target_hours ? `${p.tat_target_hours} h` : "Not set"} />
          <Stat label="Accuracy method" value={String(p.accuracy_method).replace("_", "-")} hint={`Weights: ${JSON.stringify(p.error_weights)}`} />
        </div>
      </Panel>
      <div className="grid md:grid-cols-2 gap-4">
        <Panel title="Description"><p className="p-4 leading-relaxed">{p.description}</p></Panel>
        <Panel title="Scope of work"><p className="p-4 leading-relaxed">{p.scope_of_work}</p></Panel>
      </div>
      <Panel title={`Guidelines and SOPs (${docs.length})`}>
        {docs.length === 0 ? <p className="p-4 text-muted">No documents yet. An administrator adds SOPs before activation.</p> : (
          <div className="divide-y divide-line">
            {docs.map((d) => (
              <details key={d.id} className="group">
                <summary className="cursor-pointer px-4 py-2.5 flex items-center gap-2"><Badge tone="teal">{d.doc_type}</Badge><span className="font-medium">{d.title}</span><span className="ml-auto text-xs text-muted">v{d.version}</span></summary>
                <div className="px-4 pb-4 whitespace-pre-line leading-relaxed text-[13px]">{d.body_md}</div>
              </details>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Cases and reports">
        <p className="p-4 text-muted">Allocated cases in this project: <span className="tabular text-ink">{data.allocations}</span>. Sample records arrive in Phase 4, project assessments in Phase 7 and performance reports in Phase 6.</p>
      </Panel>
    </div>
  );
}
