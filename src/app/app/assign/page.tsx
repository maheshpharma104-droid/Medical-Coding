import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { assignmentData } from "@/lib/services/charts";
import { findSpecialty } from "@/lib/specialties";
import { roleLabel } from "@/lib/roles";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui/page";
import { AssignBox } from "./box";

export const metadata: Metadata = { title: "Assign charts" };

export default async function AssignPage({ searchParams }: { searchParams: Promise<{ project?: string }> }) {
  const s = await requirePermission("worklist.allocate");
  const want = (await searchParams).project ?? null;
  const d = await withContext(dbContext(s), (c) => assignmentData(c, dbContext(s), want));
  return (
    <div className="max-w-6xl space-y-5">
      <PageHeader title="Assign charts" description="Choose a specialty, tick the charts, tick the people (or a whole batch), set a due date and assign. Each person is notified and the charts appear on their Home page under Charts waiting for you." />
      {!d.project ? <Panel><EmptyState title="No active projects" body="Activate a project first under Projects." /></Panel> : (
        <div data-pv-assign className="space-y-5">
          <nav aria-label="Specialty" className="flex flex-wrap gap-2">
            {d.projects.map((p) => (
              <Link key={p.code} href={`?project=${p.code}`} aria-current={p.code === d.project!.code ? "page" : undefined}
                className={`h-9 px-3.5 inline-flex items-center rounded-lg border text-[13.5px] ${p.code === d.project!.code ? "border-iris bg-iris text-white" : "border-line bg-panel hover:bg-subtle"}`}>
                {findSpecialty(p.kind)?.label ?? p.name}
              </Link>
            ))}
          </nav>
          <AssignBox key={d.project.code} projectCode={d.project.code}
            charts={d.charts.map((c) => ({ id: c.id, code: c.case_code, type: c.encounter_type, level: c.difficulty, patient: c.patient_name, open: c.open_count }))}
            learners={d.learners.map((u) => ({ id: u.id, name: u.full_name, email: u.email, roles: (u.roles as string[]).map(roleLabel).join(", "), open: u.open_count, advanced: u.advanced }))}
            batches={d.batches.map((b) => ({ id: b.id, name: b.name, members: b.members }))} />
        </div>
      )}
      <Panel title="Recent assignments">
        {d.recent.length === 0 ? <EmptyState title="Nothing assigned yet" /> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr className="border-b border-line">
              <th className="px-4 py-2 font-medium">Chart</th><th className="px-4 py-2 font-medium">Project</th><th className="px-4 py-2 font-medium">Assigned to</th><th className="px-4 py-2 font-medium">By</th><th className="px-4 py-2 font-medium">Status</th><th className="px-4 py-2 font-medium">Due</th>
            </tr></thead>
            <tbody className="divide-y divide-line">
              {d.recent.map((r) => (
                <tr key={r.id}><td className="px-4 py-2 font-mono text-[13px]">{r.case_code}</td><td className="px-4 py-2">{r.project_code}</td><td className="px-4 py-2">{r.assignee ?? "–"}</td>
                  <td className="px-4 py-2 text-muted">{r.assigned_by ?? "–"}</td><td className="px-4 py-2"><Badge>{String(r.status).replace("_", " ")}</Badge></td>
                  <td className="px-4 py-2 tabular text-muted">{r.due_at ? new Date(r.due_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "–"}</td></tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Panel>
    </div>
  );
}
