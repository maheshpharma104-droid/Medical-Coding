import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Briefcase, CalendarCheck, Target, Gauge, ClipboardList, Info } from "lucide-react";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { internshipOverview, PHASES } from "@/lib/services/internship";
import { enrolAction, todaysChartsAction, logAction } from "./actions";

export const metadata: Metadata = { title: "Internship" };
const KIND: Record<string, string> = { hcc: "HCC", em: "E/M", surgery: "Surgery" };
const DONE = ["submitted", "under_audit", "resubmitted", "approved", "completed"];

export default async function InternshipPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = await requireAnyPermission(["internship.participate", "internship.manage"]);
  const sp = await searchParams;
  const d = await withContext(dbContext(s), (c) => internshipOverview(c, s.userId));
  const canJoin = hasPermission(s, "internship.participate");
  const e = d.enrollment;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Virtual internship</h1>
          <p className="text-muted mt-1 max-w-2xl">Work like a coder on a real team: daily chart targets, accuracy goals, attendance and a daily log, all on fictional charts.</p>
        </div>
      </div>
      <p className="rounded-2xl bg-coral-50 dark:bg-subtle px-4 py-3 text-sm flex gap-2"><Info size={18} className="text-highlight shrink-0" /><span><b>Simulated educational internship.</b> Not employment, not clinical or hospital experience, and not externally accredited.</span></p>
      {sp.error && <p role="alert" className="rounded-2xl border border-error/30 bg-error/5 px-4 py-3 text-sm">{sp.error}</p>}
      {sp.ok && <p role="status" className="rounded-2xl border border-mint/30 bg-mint-50 dark:bg-subtle px-4 py-3 text-sm">{sp.ok === "0" ? "You already have today's charts." : `${sp.ok} new chart${sp.ok === "1" ? "" : "s"} added to today's work.`}</p>}
      {sp.logged && <p role="status" className="rounded-2xl border border-mint/30 bg-mint-50 dark:bg-subtle px-4 py-3 text-sm">Today's log is saved and you are marked present.</p>}

      {!e && (
        <section>
          <h2 className="font-extrabold text-lg mb-3">Choose a programme</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {d.programs.map((p) => (
              <div key={p.id} className="rounded-3xl border border-line bg-panel shadow-card p-6 flex flex-col">
                <span className="h-12 w-12 rounded-2xl bg-iris text-white grid place-items-center"><Briefcase size={22} /></span>
                <p className="mt-3 text-3xl font-extrabold">{p.duration_days} days</p>
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm text-muted mt-1 flex-1">{p.description}</p>
                <ul className="mt-3 text-sm space-y-1"><li>• {p.min_cases} charts ({Math.ceil(p.min_cases / p.duration_days)} a day)</li><li>• {Number(p.min_accuracy_pct)}% accuracy target</li><li>• {Number(p.min_attendance_pct)}% attendance</li></ul>
                {canJoin ? <form action={enrolAction} className="mt-4"><input type="hidden" name="programId" value={p.id} /><button className="w-full h-11 rounded-full bg-iris text-white font-semibold hover:bg-iris-600">Start this internship</button></form>
                  : <p className="mt-4 text-xs text-muted">Trainers see interns' progress from Team.</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {e && (
        <>
          <section className="rounded-3xl bg-iris text-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[220px]">
                <p className="text-sm opacity-80">{e.program}{e.trainer ? ` · mentor ${e.trainer}` : ""}</p>
                <p className="text-3xl font-extrabold mt-1">Day {e.day} of {e.total}</p>
                <p className="mt-1 opacity-90">Phase: <b>{e.phase.label}</b>. {e.phase.what}</p>
              </div>
              <form action={todaysChartsAction} data-pv-today={e.target}><button className="h-12 px-6 rounded-full bg-white text-iris font-bold hover:bg-iris-50">Get today's charts</button></form>
            </div>
            <ol className="mt-6 grid grid-cols-6 gap-1.5" aria-label="Internship phases">
              {PHASES.map((p) => {
                const idx = PHASES.findIndex((x) => x.key === e.phase.key); const i = PHASES.indexOf(p);
                return <li key={p.key} className="text-center"><div className={`h-2 rounded-full ${i < idx ? "bg-white" : i === idx ? "bg-highlight" : "bg-white/25"}`} /><p className={`mt-1.5 text-[11px] ${i === idx ? "font-bold" : "opacity-80"}`}>{p.label}</p></li>;
              })}
            </ol>
            <Link href="/app/interview" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 px-4 h-10 text-sm font-semibold">Next stage after the internship: Interview preparation <ArrowRight size={15} /></Link>
          </section>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Target, label: "Today's target", value: `${e.today.filter((t) => DONE.includes(t.status)).length}/${e.target}`, hint: "charts coded today" },
              { icon: ClipboardList, label: "Charts coded", value: `${e.done}/${e.minCases}`, hint: "towards completion" },
              { icon: Gauge, label: "Accuracy", value: e.accuracy == null ? "–" : `${e.accuracy}%`, hint: `target ${e.minAccuracy}%`, bad: e.accuracy != null && e.accuracy < e.minAccuracy },
              { icon: CalendarCheck, label: "Attendance", value: `${e.present} day${e.present === 1 ? "" : "s"}`, hint: `target ${e.minAttendance}% of working days` },
            ].map((k) => (
              <div key={k.label} className="rounded-3xl border border-line bg-panel shadow-card p-5">
                <p className="text-sm text-muted flex items-center gap-2"><k.icon size={16} />{k.label}</p>
                <p className={`text-3xl font-extrabold mt-1 tabular ${"bad" in k && k.bad ? "text-error-ink" : ""}`}>{k.value}</p>
                <p className="text-xs text-muted mt-0.5">{k.hint}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5 items-start">
            <section className="rounded-3xl border border-line bg-panel shadow-card" data-pv-today-list>
              <h2 className="font-extrabold text-lg p-5 pb-3">Today's charts</h2>
              {e.today.length === 0 ? <p className="px-5 pb-6 text-muted">No charts yet today. Press <b>Get today's charts</b>.</p> : (
                <ul className="divide-y divide-line">
                  {e.today.map((t) => (
                    <li key={t.id} className="px-5 py-3 flex items-center gap-3">
                      <span className="text-[11px] font-bold rounded-full bg-subtle px-2 py-0.5">{KIND[t.project_kind] ?? t.project_kind}</span>
                      <span className="font-mono text-[13px]">{t.case_code}</span>
                      <span className="text-sm text-muted truncate flex-1">{t.encounter_type} · {t.difficulty}</span>
                      {DONE.includes(t.status) ? <span className="text-sm font-semibold text-mint dark:text-teal-bright">{t.score == null ? "Done" : `${Math.round(Number(t.score))}%`}</span>
                        : <Link href={`/app/worklist/${t.id}`} className="h-9 px-4 rounded-full bg-iris text-white text-sm font-semibold inline-flex items-center hover:bg-iris-600">Code</Link>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rounded-3xl border border-line bg-panel shadow-card p-5">
              <h2 className="font-extrabold text-lg">Daily log</h2>
              <p className="text-sm text-muted">What you coded, what was hard, what you learned. Saving marks you present today.</p>
              <form action={logAction} className="mt-3 space-y-2">
                <label htmlFor="summary" className="sr-only">Today's log</label>
                <textarea id="summary" name="summary" required minLength={10} maxLength={1500} rows={4} className="w-full rounded-2xl border border-line bg-bg p-3 text-sm" placeholder="Today I coded 3 HCC charts. I learned that hypertension with CKD uses I12.9…" />
                <button className="h-10 px-5 rounded-full bg-iris text-white font-semibold hover:bg-iris-600">{e.loggedToday ? "Update today's log" : "Save today's log"}</button>
              </form>
              <ul className="mt-5 space-y-3">
                {e.logs.map((l) => (
                  <li key={String(l.day)} className="rounded-2xl bg-subtle p-3 text-sm">
                    <p className="text-xs font-semibold text-muted">{new Date(l.day).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</p>
                    <p className="mt-1">{l.summary}</p>
                    {l.mentor_feedback && <p className="mt-2 border-l-2 border-highlight pl-2"><b>Mentor:</b> {l.mentor_feedback}</p>}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
