import Link from "next/link";
import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { listWorklist } from "@/lib/services/workspace";
import { Badge, EmptyState, PageHeader, Panel, Stat, type Tone } from "@/components/ui/page";
import { DataTable, TableToolbar, parseTableParams, type Column } from "@/components/ui/data-table";

export const metadata: Metadata = { title: "My Worklist" };

interface Row { id: string; status: string; priority: string; assigned_at: string; due_at: string | null; time_spent_sec: number; case_code: string; specialty: string; encounter_type: string; difficulty: string; project_code: string; project_name: string; assignee: string | null; score: string | null }
const STATUSES = ["assigned", "in_progress", "on_hold", "query_raised", "submitted", "under_audit", "rework_required", "resubmitted", "approved", "completed"];
const TONE: Record<string, Tone> = { in_progress: "info", on_hold: "warning", query_raised: "warning", rework_required: "error", submitted: "teal", resubmitted: "teal", under_audit: "teal", approved: "success", completed: "success" };
const SORT_KEYS = ["case", "project", "status", "priority", "due", "assigned", "difficulty"] as const;
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : "—");

export default async function Worklist({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireAnyPermission(["worklist.own", "worklist.view_team"]);
  const team = !hasPermission(s, "worklist.own") || (hasPermission(s, "worklist.view_team") && (await searchParams).view === "team");
  const p = parseTableParams(await searchParams, { sortable: [...SORT_KEYS], defaultSort: "due", filterKeys: ["status", "view"] });
  const all = (await withContext(dbContext(s), (c) => listWorklist(c, dbContext(s), { team }))) as Row[];
  let rows = all.filter((r) => (!p.filters.status || r.status === p.filters.status) && (!p.q || `${r.case_code} ${r.project_name} ${r.specialty} ${r.encounter_type}`.toLowerCase().includes(p.q.toLowerCase())));
  const val = (r: Row) => ({ case: r.case_code, project: r.project_code, status: r.status, priority: ["urgent", "high", "normal", "low"].indexOf(r.priority), due: r.due_at ?? "", assigned: r.assigned_at, difficulty: ["beginner", "intermediate", "advanced"].indexOf(r.difficulty) })[p.sort as typeof SORT_KEYS[number]];
  rows = [...rows].sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * (p.dir === "asc" ? 1 : -1));
  const total = rows.length;
  const page = rows.slice((p.page - 1) * p.pageSize, p.page * p.pageSize);
  const count = (st: string[]) => all.filter((r) => st.includes(r.status)).length;
  const scores = all.map((r) => r.score).filter((x): x is string => x !== null).map(Number);

  const cols: Column<Row>[] = [
    { key: "case", label: "Case ID", sortable: true, className: "font-mono text-xs whitespace-nowrap", render: (r) => <Link href={`/app/worklist/${r.id}`} className="text-accent hover:underline">{r.case_code}</Link> },
    { key: "project", label: "Project", sortable: true, render: (r) => <span className="text-xs">{r.project_name}</span> },
    { key: "specialty", label: "Specialty", render: (r) => <span className="text-xs">{r.specialty}</span> },
    { key: "encounter", label: "Encounter", render: (r) => <span className="text-xs">{r.encounter_type}</span> },
    { key: "assigned", label: "Assigned", sortable: true, className: "tabular text-xs whitespace-nowrap", render: (r) => fmt(r.assigned_at) },
    ...(team ? [{ key: "coder", label: "Coder", render: (r: Row) => <span className="text-xs">{r.assignee}</span> }] : []),
    { key: "priority", label: "Priority", sortable: true, render: (r) => <Badge tone={r.priority === "high" || r.priority === "urgent" ? "warning" : "neutral"}>{r.priority}</Badge> },
    { key: "difficulty", label: "Difficulty", sortable: true, render: (r) => <span className="text-xs">{r.difficulty}</span> },
    { key: "due", label: "Due", sortable: true, className: "tabular text-xs whitespace-nowrap", render: (r) => fmt(r.due_at) },
    { key: "time", label: "Time", className: "tabular text-xs", render: (r) => `${Math.round(r.time_spent_sec / 60)} min` },
    { key: "status", label: "Status", sortable: true, render: (r) => <Badge tone={TONE[r.status] ?? "neutral"}>{r.status.replace(/_/g, " ")}</Badge> },
    { key: "score", label: "Score", className: "tabular text-xs", render: (r) => (r.score ? `${Number(r.score)}%` : "—") },
    { key: "actions", label: "", render: (r) => <Link href={`/app/worklist/${r.id}`} className="text-xs font-medium rounded border border-line px-2 py-1 hover:bg-subtle whitespace-nowrap">{["assigned", "in_progress", "rework_required"].includes(r.status) && !team ? "Code" : "View"}</Link> },
  ];

  return (
    <div className="max-w-7xl space-y-4">
      <PageHeader title={team ? "Team worklist" : "My Worklist"} description="Fictional cases assigned for coding. Open a case to code it in the three-panel workspace."
        actions={hasPermission(s, "worklist.view_team") && hasPermission(s, "worklist.own") ? <Link href={team ? "/app/worklist" : "/app/worklist?view=team"} className="h-8 px-3 grid place-items-center rounded-md border border-line text-xs hover:bg-subtle">{team ? "Show my cases" : "Show team"}</Link> : null} />
      <Panel>
        <div className="grid grid-cols-2 md:grid-cols-5 divide-x divide-line">
          <Stat label="To do" value={count(["assigned", "in_progress", "rework_required"])} />
          <Stat label="On hold / query" value={count(["on_hold", "query_raised"])} />
          <Stat label="Submitted" value={count(["submitted", "resubmitted", "under_audit"])} />
          <Stat label="Completed" value={count(["approved", "completed"])} />
          <Stat label="Avg preliminary score" value={scores.length ? `${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)}%` : "—"} hint={`${scores.length} submitted`} />
        </div>
      </Panel>
      <Panel>
        <TableToolbar base="/app/worklist" params={p} filters={[{ key: "status", label: "Status", options: STATUSES.map((v) => ({ value: v, label: v.replace(/_/g, " ") })) }]} />
        <DataTable base="/app/worklist" caption="Worklist" columns={cols} rows={page} total={total} params={p} rowKey={(r) => r.id}
          empty={<EmptyState title="No cases match." body={all.length ? "Try clearing the filters." : "No cases are assigned to you yet. A team lead or trainer assigns cases."} />} />
      </Panel>
    </div>
  );
}
