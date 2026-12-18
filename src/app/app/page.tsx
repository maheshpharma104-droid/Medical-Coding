import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap, FileText, Briefcase, Users, Play, Shuffle } from "lucide-react";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { learningPath } from "@/lib/services/learning";
import { practiceStats, PRACTICE_KINDS } from "@/lib/services/practice";
import { internshipOverview } from "@/lib/services/internship";
import { startPracticeAction } from "./practice/actions";

export const metadata: Metadata = { title: "Home" };
const OPEN = ["assigned", "in_progress", "on_hold", "query_raised", "rework_required"];
const STATUS: Record<string, string> = { assigned: "To do", in_progress: "In progress", on_hold: "On hold", query_raised: "Query raised", rework_required: "Rework" };

export default async function Home() {
  const s = await requireAnyPermission(["dashboard.view"]);
  const can = (p: Parameters<typeof hasPermission>[1]) => hasPermission(s, p);
  const d = await withContext(dbContext(s), async (c) => {
    const [path, stats, intern, mine, team] = await Promise.all([
      can("learning.view") ? learningPath(c, s.userId) : Promise.resolve(null),
      can("worklist.own") ? practiceStats(c, s.userId) : Promise.resolve(null),
      can("internship.participate") ? internshipOverview(c, s.userId) : Promise.resolve(null),
      c.query(`select a.id, a.status, a.due_at, m.case_code, m.project_kind, m.encounter_type, u.full_name assigned_by, (a.assigned_by = a.assigned_to) self
               from case_allocations a join medical_cases m on m.id = a.case_id left join users u on u.id = a.assigned_by
               where a.assigned_to = $1 and a.status = any($2) order by (a.assigned_by = a.assigned_to), a.due_at nulls last, a.assigned_at desc limit 6`, [s.userId, OPEN]),
      can("worklist.view_team") ? c.query(`select count(*) filter (where status = any($1))::int open, count(*) filter (where status in ('submitted','under_audit','resubmitted'))::int review, count(distinct assigned_to)::int people from case_allocations`, [OPEN]) : Promise.resolve(null),
    ]);
    return { path, stats, intern, mine: mine.rows, team: team?.rows[0] ?? null };
  });
  const first = s.fullName.replace(/\s*\(.*?\)/, "").split(" ")[0];
  const lessons = d.path?.flatMap((u) => u.lessons.map((l) => ({ u, l }))) ?? [];
  const next = lessons.find((x) => !x.l.done);
  const doneLessons = lessons.filter((x) => x.l.done).length;
  const totalCoded = d.stats ? Object.values(d.stats).reduce((a, k) => a + k.done, 0) : 0;
  const e = d.intern?.enrollment;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Welcome back, {first}</h1>
        <p className="text-muted mt-1">{e ? `Internship day ${e.day} of ${e.total}: ${e.phase.label.toLowerCase()} phase.` : "Here is what to do next."}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {d.path && (
          <section className="rounded-3xl bg-iris text-white p-6 flex flex-col relative overflow-hidden">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/10" aria-hidden />
            <p className="text-sm font-semibold opacity-80 flex items-center gap-2"><GraduationCap size={16} />Learn</p>
            <p className="text-xl font-extrabold mt-2">{next ? next.l.title : "All lessons complete"}</p>
            <p className="text-sm opacity-85 mt-1">{next ? `${next.u.title} · ${next.l.minutes} min` : "Revisit any lesson or explore the body map."}</p>
            <div className="mt-4 h-2 rounded-full bg-white/20"><div className="h-full rounded-full bg-highlight" style={{ width: `${(doneLessons / Math.max(1, lessons.length)) * 100}%` }} /></div>
            <p className="text-xs opacity-80 mt-1.5 tabular">{doneLessons} of {lessons.length} lessons</p>
            <Link href={next ? `/app/learn/${next.u.key}/${next.l.slug}` : "/app/learn"} className="mt-auto pt-5"><span className="h-11 px-5 rounded-full bg-white text-iris font-bold inline-flex items-center gap-2"><Play size={15} fill="currentColor" />{doneLessons ? "Continue" : "Start learning"}</span></Link>
          </section>
        )}
        {d.stats && (
          <section className="rounded-3xl border border-line bg-panel shadow-card p-6 flex flex-col">
            <p className="text-sm font-semibold text-muted flex items-center gap-2"><FileText size={16} />Practice</p>
            <p className="text-xl font-extrabold mt-2">{totalCoded ? `${totalCoded} chart${totalCoded === 1 ? "" : "s"} coded` : "Code your first chart"}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {PRACTICE_KINDS.map((k) => (
                <Link key={k.key} href={`/app/practice?kind=${k.key}`} className="rounded-2xl bg-subtle p-3 hover:bg-iris-50 dark:hover:bg-panel">
                  <span className="block h-1.5 w-6 rounded-full mb-2" style={{ background: k.color }} />
                  <span className="block text-sm font-bold">{k.short}</span>
                  <span className="block text-xs text-muted tabular">{d.stats![k.key].library.toLocaleString()} charts</span>
                </Link>
              ))}
            </div>
            <form action={startPracticeAction} className="mt-auto pt-5" data-case-code="random" data-kind="hcc"><input type="hidden" name="caseId" value="random" /><input type="hidden" name="kind" value="hcc" /><input type="hidden" name="level" value="all" />
              <button className="h-11 px-5 rounded-full bg-iris text-white font-bold inline-flex items-center gap-2 hover:bg-iris-600"><Shuffle size={15} />Random HCC chart</button></form>
          </section>
        )}
        {d.intern && (
          <section className="rounded-3xl border border-line bg-panel shadow-card p-6 flex flex-col">
            <p className="text-sm font-semibold text-muted flex items-center gap-2"><Briefcase size={16} />Internship (simulated)</p>
            {e ? <>
              <p className="text-xl font-extrabold mt-2">Day {e.day} · {e.phase.label}</p>
              <p className="text-sm text-muted mt-1">Today: {e.today.filter((t) => !OPEN.includes(t.status)).length} of {e.target} charts · accuracy {e.accuracy == null ? "–" : `${e.accuracy}%`} (target {e.minAccuracy}%)</p>
            </> : <>
              <p className="text-xl font-extrabold mt-2">Start a 30, 60 or 90-day internship</p>
              <p className="text-sm text-muted mt-1">Daily chart targets, an accuracy goal, attendance and a daily log.</p>
            </>}
            <Link href="/app/internship" className="mt-auto pt-5"><span className="h-11 px-5 rounded-full border border-line font-bold inline-flex items-center gap-2 hover:bg-subtle">{e ? "Open internship" : "See programmes"}<ArrowRight size={15} /></span></Link>
          </section>
        )}
        {d.team && (
          <section className="rounded-3xl border border-line bg-panel shadow-card p-6 flex flex-col">
            <p className="text-sm font-semibold text-muted flex items-center gap-2"><Users size={16} />Team</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[["Open charts", d.team.open], ["To review", d.team.review], ["People", d.team.people]].map(([l, v]) => <div key={String(l)} className="rounded-2xl bg-subtle p-3"><p className="text-2xl font-extrabold tabular">{v}</p><p className="text-xs text-muted">{l}</p></div>)}
            </div>
            {can("worklist.allocate") && <Link href="/app/assign" className="mt-auto pt-5"><span className="h-11 px-5 rounded-full bg-iris text-white font-bold inline-flex items-center gap-2">Assign charts<ArrowRight size={15} /></span></Link>}
          </section>
        )}
      </div>

      {d.mine.length > 0 && (
        <section className="rounded-3xl border border-line bg-panel shadow-card">
          <h2 className="font-extrabold text-lg px-5 pt-5 pb-2">Charts waiting for you</h2>
          <ul className="divide-y divide-line">
            {d.mine.map((m) => (
              <li key={m.id} className="px-5 py-3 flex items-center gap-3">
                <span className="text-[11px] font-bold rounded-full bg-subtle px-2 py-0.5 uppercase">{m.project_kind === "em" ? "E/M" : m.project_kind}</span>
                <span className="font-mono text-[13px]">{m.case_code}</span>
                <span className="text-sm text-muted truncate flex-1">{m.encounter_type}{m.self ? " · your practice" : m.assigned_by ? ` · from ${m.assigned_by}` : ""}</span>
                <span className="text-xs text-muted hidden sm:block">{STATUS[m.status]}</span>
                <Link href={`/app/worklist/${m.id}`} className="h-9 px-4 rounded-full bg-iris text-white text-sm font-semibold inline-flex items-center hover:bg-iris-600">Code</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
