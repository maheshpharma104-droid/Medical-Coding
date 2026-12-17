import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ClipboardCheck, FileText, LineChart } from "lucide-react";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { specialtyDetail } from "@/lib/services/specialties";
import { findSpecialty } from "@/lib/specialties";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui/page";

const TABS = [
  { key: "learn", label: "Learn", icon: BookOpen },
  { key: "practice", label: "Practice charts", icon: FileText },
  { key: "test", label: "Test", icon: ClipboardCheck },
  { key: "scores", label: "My scores", icon: LineChart },
] as const;
type Tab = (typeof TABS)[number]["key"];
const OPEN_STATES = ["assigned", "in_progress", "on_hold", "query_raised", "rework_required"];

const STATUS: Record<string, string> = { assigned: "To do", in_progress: "In progress", on_hold: "On hold", query_raised: "Query raised", rework_required: "Rework", submitted: "Submitted", under_audit: "Under audit", resubmitted: "Resubmitted", approved: "Approved", completed: "Completed" };

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  return { title: findSpecialty((await params).key)?.label ?? "Specialty" };
}

export default async function SpecialtyPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ tab?: string }> }) {
  const s = await requireAnyPermission(["learning.view", "worklist.own", "projects.view"]);
  const { key } = await params;
  const raw = (await searchParams).tab;
  const tab: Tab = TABS.some((t) => t.key === raw) ? (raw as Tab) : "practice";
  const d = await withContext(dbContext(s), (c) => specialtyDetail(c, key, s.userId));
  if (!d) notFound();
  const canAssign = hasPermission(s, "worklist.allocate");
  const active = d.project?.status === "active";
  const todo = d.mine.filter((m) => OPEN_STATES.includes(m.status)).length;
  const avg = d.scores.length ? Math.round(d.scores.reduce((a, r) => a + Number(r.pct), 0) / d.scores.length) : null;

  return (
    <div className="max-w-6xl">
      <PageHeader title={d.specialty.label} badge={active ? <Badge tone="success">open</Badge> : <Badge tone="warning">being prepared</Badge>}
        description={d.specialty.blurb}
        actions={<>
          {canAssign && active && <Link href={`/app/assign?project=${d.project!.code}`} className="h-9 px-4 inline-flex items-center rounded-lg bg-iris text-white font-medium hover:bg-iris-600">Assign charts</Link>}
          {d.project && <Link href={`/app/projects/${d.project.code}`} className="h-9 px-3 inline-flex items-center rounded-lg border border-line bg-panel hover:bg-subtle">SOP and targets</Link>}
        </>} />

      <nav aria-label="Specialty sections" className="flex gap-1 border-b border-line mb-4 overflow-x-auto">
        {TABS.map((t) => {
          const on = t.key === tab;
          const count = t.key === "practice" ? todo : t.key === "learn" ? d.courses.length : t.key === "test" ? d.tests.length : d.scores.length;
          return (
            <Link key={t.key} href={`/app/specialties/${key}?tab=${t.key}`} scroll={false} aria-current={on ? "page" : undefined}
              className={`relative h-10 px-3 inline-flex items-center gap-2 whitespace-nowrap text-[13.5px] ${on ? "text-ink font-medium" : "text-muted hover:text-ink"}`}>
              <t.icon size={15} aria-hidden />{t.label}<span className="text-[11px] tabular rounded-full bg-subtle px-1.5">{count}</span>
              {on && <span className="absolute inset-x-2 -bottom-px h-0.5 bg-highlight rounded" aria-hidden />}
            </Link>
          );
        })}
      </nav>

      {tab === "learn" && (
        <Panel title="Courses for this specialty">
          {d.courses.length === 0 ? <EmptyState title="No courses linked yet" /> : (
            <ul className="divide-y divide-line">
              {d.courses.map((c) => (
                <li key={c.slug} className="px-4 py-3 flex items-start gap-3">
                  <div className="flex-1">
                    <p className="font-medium">{c.title} <span className="text-xs text-muted font-normal">· {c.level}</span></p>
                    <p className="text-xs text-muted mt-0.5">{c.summary}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge tone={c.lessons > 0 ? "success" : "warning"}>{c.lessons > 0 ? `${c.lessons} lessons` : "lessons being written"}</Badge>
                    <p className="mt-1"><Link className="text-xs underline text-muted hover:text-ink" href={`/app/learning#${c.slug}`}>Open in Learning</Link></p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="px-4 py-2.5 border-t border-line text-xs text-muted">Lesson pages, quizzes and progress tracking are built in Phase 2. Until then each course shows how many lessons are published (currently none).</p>
        </Panel>
      )}

      {tab === "practice" && (
        <Panel title="My charts in this specialty" actions={<span className="text-xs text-muted">{d.chartPool} fictional charts in the library</span>}>
          {d.mine.length === 0 ? (
            <EmptyState title={active ? "No charts assigned to you yet" : "Practice charts are being prepared"}
              body={active ? "A trainer or team leader assigns charts from the Assign charts page. They then appear here and in My charts." : "Charts for this specialty arrive with the synthetic chart library in Phase 3."}
              action={canAssign && active ? <Link href={`/app/assign?project=${d.project!.code}`} className="underline">Assign charts now</Link> : undefined} />
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted"><tr className="border-b border-line">
                <th className="px-4 py-2 font-medium">Chart</th><th className="px-4 py-2 font-medium">Type</th><th className="px-4 py-2 font-medium">Level</th>
                <th className="px-4 py-2 font-medium">Status</th><th className="px-4 py-2 font-medium">Due</th><th className="px-4 py-2 font-medium">Assigned by</th><th className="px-4 py-2 font-medium text-right">Score</th><th className="px-4 py-2" />
              </tr></thead>
              <tbody className="divide-y divide-line">
                {d.mine.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2 font-mono text-[13px]">{m.case_code}</td>
                    <td className="px-4 py-2">{m.encounter_type}</td>
                    <td className="px-4 py-2">{m.difficulty}</td>
                    <td className="px-4 py-2"><Badge tone={m.status === "rework_required" ? "error" : m.status === "assigned" ? "neutral" : "teal"}>{STATUS[m.status] ?? m.status}</Badge></td>
                    <td className={`px-4 py-2 tabular ${m.due_at && new Date(m.due_at) < new Date() && OPEN_STATES.includes(m.status) ? "text-error-ink font-medium" : "text-muted"}`}>{m.due_at ? new Date(m.due_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "–"}{m.due_at && new Date(m.due_at) < new Date() && OPEN_STATES.includes(m.status) ? " · overdue" : ""}</td>
                    <td className="px-4 py-2 text-muted">{m.assigned_by ?? "–"}</td>
                    <td className="px-4 py-2 text-right tabular">{m.score == null ? "–" : `${Math.round(Number(m.score))}%`}</td>
                    <td className="px-4 py-2 text-right"><Link href={`/app/worklist/${m.id}`} className="h-8 px-3 inline-flex items-center rounded-md bg-iris text-white text-[13px] font-medium hover:bg-iris-600">{["submitted", "under_audit", "approved", "completed", "resubmitted"].includes(m.status) ? "View" : "Code"}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      )}

      {tab === "test" && (
        <Panel title="Specialty tests">
          {d.tests.length === 0 ? (
            <EmptyState title="No test for this specialty yet" body="Timed specialty tests with question banks, attempt limits and explanations are built in Phase 2. Nothing here is simulated." />
          ) : (
            <ul className="divide-y divide-line">{d.tests.map((t) => <li key={t.title} className="px-4 py-2.5 flex"><span className="flex-1">{t.title}</span><Badge>{t.status}</Badge></li>)}</ul>
          )}
        </Panel>
      )}

      {tab === "scores" && (
        <Panel title="My submitted charts" actions={avg != null ? <span className="text-xs text-muted">Average <b className="text-ink tabular">{avg}%</b> over {d.scores.length}</span> : undefined}>
          {d.scores.length === 0 ? <EmptyState title="No scores yet" body="Submit a practice chart and its preliminary accuracy appears here. Final scores come from a quality audit (Phase 4)." /> : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted"><tr className="border-b border-line"><th className="px-4 py-2 font-medium">Chart</th><th className="px-4 py-2 font-medium">Attempt</th><th className="px-4 py-2 font-medium">Submitted</th><th className="px-4 py-2 font-medium text-right">Preliminary accuracy</th></tr></thead>
              <tbody className="divide-y divide-line">
                {d.scores.map((r, i) => (
                  <tr key={i}><td className="px-4 py-2 font-mono text-[13px]">{r.case_code}</td><td className="px-4 py-2 tabular">{r.attempt_no}</td>
                    <td className="px-4 py-2 text-muted tabular">{r.submitted_at ? new Date(r.submitted_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–"}</td>
                    <td className="px-4 py-2 text-right tabular font-medium">{Math.round(Number(r.pct))}%</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      )}
    </div>
  );
}
