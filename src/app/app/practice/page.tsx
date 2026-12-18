import type { Metadata } from "next";
import Link from "next/link";
import { Shuffle, Lock, CheckCircle2, Clock } from "lucide-react";
import { requirePermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { PRACTICE_KINDS, practiceList, practiceStats } from "@/lib/services/practice";
import { startPracticeAction } from "./actions";

export const metadata: Metadata = { title: "Practice" };

const LEVEL_STYLE: Record<string, string> = { beginner: "bg-mint-50 text-mint dark:bg-subtle dark:text-teal-bright", intermediate: "bg-iris-50 text-iris dark:bg-subtle dark:text-ink", advanced: "bg-coral-50 text-[#B4401F] dark:bg-subtle dark:text-highlight" };
const DONE = ["submitted", "under_audit", "resubmitted", "approved", "completed"];

export default async function PracticePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = await requirePermission("worklist.own");
  const sp = await searchParams;
  const advanced = hasPermission(s, "cases.view_advanced");
  const [stats, list] = await withContext(dbContext(s), (c) => Promise.all([practiceStats(c, s.userId), practiceList(c, s.userId, sp, advanced)]));
  const f = list.filter;
  const kind = PRACTICE_KINDS.find((k) => k.key === f.kind)!;
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  const qs = (o: Record<string, string | number>) => "?" + new URLSearchParams({ kind: f.kind, level: f.level, show: f.show, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) }).toString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Practice</h1>
        <p className="text-muted mt-1 max-w-2xl">Pick a specialty and code real-style fictional charts in the coding tool. You get your score and the reasons the moment you submit.</p>
      </div>
      {sp.error && <p role="alert" className="rounded-2xl border border-error/30 bg-error/5 px-4 py-3 text-sm">{sp.error}</p>}

      <div className="grid md:grid-cols-3 gap-4">
        {PRACTICE_KINDS.map((k) => {
          const st = stats[k.key]; const on = k.key === f.kind;
          return (
            <Link key={k.key} href={`?kind=${k.key}`} aria-current={on ? "page" : undefined}
              className={`rounded-3xl p-5 border-2 transition-transform hover:-translate-y-0.5 ${on ? "bg-panel shadow-pop" : "bg-panel/60 border-transparent hover:bg-panel"}`} style={on ? { borderColor: k.color } : undefined}>
              <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: k.color }} /><span className="font-extrabold text-lg">{k.label}</span></div>
              <p className="text-sm text-muted mt-1 min-h-[40px]">{k.blurb}</p>
              <div className="mt-3 flex gap-4 text-sm tabular">
                <span><b className="text-lg">{st.library.toLocaleString()}</b> <span className="text-muted">charts</span></span>
                <span><b className="text-lg">{st.done}</b> <span className="text-muted">done</span></span>
                <span><b className="text-lg">{st.avg == null ? "–" : `${st.avg}%`}</b> <span className="text-muted">avg</span></span>
              </div>
            </Link>
          );
        })}
      </div>

      <section className="rounded-3xl border border-line bg-panel shadow-card">
        <div className="flex flex-wrap items-center gap-3 p-4 border-b border-line">
          <h2 className="font-extrabold text-lg mr-2">{kind.label} charts</h2>
          <nav aria-label="Level" className="inline-flex rounded-full bg-subtle p-1 text-sm">
            {(["all", "beginner", "intermediate", "advanced"] as const).map((lv) => {
              const locked = !advanced && lv !== "beginner" && lv !== "all";
              return locked ? <span key={lv} className="h-8 px-3 inline-flex items-center gap-1 text-muted/60 capitalize" title="Unlocked for coder and intern accounts"><Lock size={12} />{lv}</span>
                : <Link key={lv} href={qs({ level: lv, page: 1 })} className={`h-8 px-3 rounded-full inline-flex items-center capitalize font-medium ${f.level === lv ? "bg-panel shadow-card" : "text-muted"}`}>{lv}</Link>;
            })}
          </nav>
          <nav aria-label="Show" className="inline-flex rounded-full bg-subtle p-1 text-sm">
            {([["all", "All"], ["new", "Not tried"], ["mine", "Mine"]] as const).map(([v, l]) => <Link key={v} href={qs({ show: v, page: 1 })} className={`h-8 px-3 rounded-full inline-flex items-center font-medium ${f.show === v ? "bg-panel shadow-card" : "text-muted"}`}>{l}</Link>)}
          </nav>
          <form action={startPracticeAction} className="ml-auto" data-case-code="random" data-kind={f.kind}>
            <input type="hidden" name="caseId" value="random" /><input type="hidden" name="kind" value={f.kind} /><input type="hidden" name="level" value={f.level} />
            <button className="h-10 px-5 rounded-full bg-iris text-white font-semibold inline-flex items-center gap-2 hover:bg-iris-600"><Shuffle size={16} />Give me a new chart</button>
          </form>
        </div>
        {list.advancedLocked && <p className="px-4 pt-3 text-xs text-muted">Student accounts start with beginner charts. Intermediate and advanced charts open for coder and intern accounts, or when a trainer assigns them.</p>}
        <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 p-4">
          {list.rows.map((r) => {
            const done = DONE.includes(r.status); const open = r.alloc_id && !done;
            return (
              <li key={r.id} className="rounded-2xl border border-line p-4 flex flex-col gap-2 hover:border-iris/40">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[13px] font-semibold">{r.case_code}</span>
                  <span className={`text-[11px] font-semibold rounded-full px-2 py-0.5 capitalize ${LEVEL_STYLE[r.difficulty]}`}>{r.difficulty}</span>
                  {done && <span className="ml-auto text-xs inline-flex items-center gap-1 text-mint dark:text-teal-bright font-semibold"><CheckCircle2 size={14} />{r.score == null ? "Submitted" : `${Math.round(Number(r.score))}%`}</span>}
                  {open && <span className="ml-auto text-xs inline-flex items-center gap-1 text-iris dark:text-teal-bright font-semibold"><Clock size={14} />In progress</span>}
                </div>
                <p className="text-sm font-medium">{r.encounter_type}</p>
                <p className="text-xs text-muted">{r.specialty} · {r.patient_age}-year-old {r.patient_sex === "F" ? "woman" : "man"}{r.has_query_opportunity ? " · query opportunity" : ""}</p>
                <form action={startPracticeAction} className="mt-auto pt-1" data-case-code={r.case_code}>
                  <input type="hidden" name="caseId" value={r.id} /><input type="hidden" name="kind" value={f.kind} />
                  <button className={`w-full h-9 rounded-full text-sm font-semibold ${done ? "border border-line hover:bg-subtle" : "bg-iris text-white hover:bg-iris-600"}`}>{done ? "Review" : open ? "Continue" : "Code this chart"}</button>
                </form>
              </li>
            );
          })}
        </ul>
        {list.rows.length === 0 && <p className="p-8 text-center text-muted">No charts match these filters.</p>}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-line text-sm">
          <span className="text-muted tabular">{list.total.toLocaleString()} charts · page {f.page} of {pages}</span>
          <span className="flex gap-2">
            {f.page > 1 && <Link href={qs({ page: f.page - 1 })} className="h-9 px-4 rounded-full border border-line inline-flex items-center hover:bg-subtle">Previous</Link>}
            {f.page < pages && <Link href={qs({ page: f.page + 1 })} className="h-9 px-4 rounded-full border border-line inline-flex items-center hover:bg-subtle">Next</Link>}
          </span>
        </div>
      </section>
    </div>
  );
}
