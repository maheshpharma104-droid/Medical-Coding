import Link from "next/link";
import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui/page";
import { DataTable, TableToolbar, parseTableParams, type Column } from "@/components/ui/data-table";
import { PROJECT_KINDS } from "@/lib/services/projects";
import { NewProjectForm } from "./new-project-form";

export const metadata: Metadata = { title: "Projects" };

interface Row { id: string; code: string; name: string; fictional_client: string; specialty: string; kind: string; status: string; quality_target_pct: string | null; productivity_target_per_day: string | null; tat_target_hours: number | null; scope: string; docs: number }

const SORTS: Record<string, string> = { code: "code", name: "name", specialty: "specialty", status: "status", quality: "quality_target_pct" };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireAnyPermission(["projects.view"]);
  const p = parseTableParams(await searchParams, { sortable: Object.keys(SORTS), defaultSort: "code", filterKeys: ["status", "kind"] });
  const where: string[] = []; const args: unknown[] = [];
  if (p.q) { args.push(`%${p.q.replace(/[\\%_]/g, (c) => "\\" + c)}%`); where.push(`(code ilike $${args.length} or name ilike $${args.length} or fictional_client ilike $${args.length} or specialty ilike $${args.length})`); }
  if (p.filters.status) { args.push(p.filters.status); where.push(`status = $${args.length}`); }
  if (p.filters.kind) { args.push(p.filters.kind); where.push(`kind = $${args.length}`); }
  const w = where.length ? `where ${where.join(" and ")}` : "";
  const { rows, total } = await withContext(dbContext(s), async (c) => {
    const t = await c.query(`select count(*)::int n from projects ${w}`, args);
    const r = await c.query(
      `select p.*, case when institution_id is null then 'Platform template' else 'Institution' end as scope,
         (select count(*)::int from project_documents d where d.project_id = p.id) docs
       from projects p ${w} order by ${SORTS[p.sort]} ${p.dir} nulls last, code limit ${p.pageSize} offset ${(p.page - 1) * p.pageSize}`, args);
    return { rows: r.rows as Row[], total: t.rows[0].n as number };
  });

  const cols: Column<Row>[] = [
    { key: "code", label: "Project ID", sortable: true, className: "font-mono text-xs whitespace-nowrap", render: (r) => <Link href={`/app/projects/${r.code}`} className="text-accent hover:underline">{r.code}</Link> },
    { key: "name", label: "Project", sortable: true, render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-muted">{r.fictional_client}</p></div> },
    { key: "specialty", label: "Specialty", sortable: true, render: (r) => r.specialty },
    { key: "status", label: "Status", sortable: true, render: (r) => <Badge tone={r.status === "active" ? "success" : r.status === "draft" ? "warning" : "neutral"}>{r.status}</Badge> },
    { key: "quality", label: "Targets", sortable: true, className: "tabular whitespace-nowrap", render: (r) => r.quality_target_pct ? <span className="text-xs">{Number(r.quality_target_pct)}% quality · {Number(r.productivity_target_per_day)}/day · {r.tat_target_hours}h TAT</span> : <span className="text-xs text-muted">Not configured</span> },
    { key: "scope", label: "Owner", render: (r) => <span className="text-xs text-muted">{r.scope}</span> },
    { key: "docs", label: "SOPs", className: "tabular", render: (r) => r.docs },
  ];

  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader title="Projects" description="Specialty coding projects for fictional clients. Case allocation, assessments and performance reports attach to projects in later phases." />
      <Panel>
        <TableToolbar base="/app/projects" params={p} filters={[
          { key: "status", label: "Status", options: ["active", "draft", "archived"].map((v) => ({ value: v, label: v })) },
          { key: "kind", label: "Type", options: PROJECT_KINDS.map((v) => ({ value: v, label: v })) },
        ]} />
        <DataTable base="/app/projects" caption="Projects" columns={cols} rows={rows} total={total} params={p} rowKey={(r) => r.id}
          empty={<EmptyState title="No projects match these filters." />} />
      </Panel>
      {hasPermission(s, "projects.manage") && <Panel title="Create institution project"><NewProjectForm /></Panel>}
    </div>
  );
}
