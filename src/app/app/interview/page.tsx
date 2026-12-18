import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Circle, FileText, Info } from "lucide-react";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { learningPath, learningSummary } from "@/lib/services/learning";
import { practiceStats } from "@/lib/services/practice";
import { internshipOverview } from "@/lib/services/internship";
import { INTERVIEW_SETS, RESUME_TIPS } from "@/content/interview";
import { QuestionBank } from "@/components/learn/question-bank";

export const metadata: Metadata = { title: "Interview preparation" };

export default async function InterviewPage() {
  const s = await requireAnyPermission(["learning.view", "learning.author"]);
  const d = await withContext(dbContext(s), async (c) => ({
    tests: (await learningPath(c, s.userId, "interview"))[0],
    learn: await learningSummary(c, s.userId),
    practice: await practiceStats(c, s.userId),
    intern: await internshipOverview(c, s.userId),
  }));
  const coded = d.practice.hcc.done + d.practice.em.done + d.practice.surgery.done;
  const avgs = [d.practice.hcc.avg, d.practice.em.avg, d.practice.surgery.avg].filter((x): x is number => x != null);
  const accuracy = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null;
  const e = d.intern.enrollment;
  const testsPassed = d.tests?.lessons.filter((l) => (l.score ?? 0) >= 80).length ?? 0;
  const ready = [
    { ok: d.learn.total > 0 && d.learn.done / d.learn.total >= 0.8, label: "Finish most of Learn", detail: `${d.learn.done} of ${d.learn.total} lessons done (goal 80%)`, href: "/app/learn" },
    { ok: coded >= 50, label: "Code at least 50 practice charts", detail: `${coded} coded so far`, href: "/app/practice" },
    { ok: accuracy != null && accuracy >= 90, label: "Average accuracy of 90% or more", detail: accuracy == null ? "No submitted charts yet" : `Your average: ${accuracy}%`, href: "/app/practice" },
    { ok: !!e && (e.phase.key === "final_evaluation"), label: "Reach the final stage of the internship", detail: e ? `Day ${e.day} of ${e.total}: ${e.phase.label}` : "Not started", href: "/app/internship" },
    { ok: !!d.tests && testsPassed === d.tests.lessons.length, label: "Score 80% or more on every mock test", detail: `${testsPassed} of ${d.tests?.lessons.length ?? 0} passed`, href: "#mock" },
  ];
  return (
    <div className="space-y-6">
      <section className="rounded-[28px] bg-[#8E4EC6] text-white p-6 sm:p-8">
        <p className="text-sm opacity-85">After the internship</p>
        <h1 className="text-3xl font-extrabold tracking-tight mt-1">Interview preparation</h1>
        <p className="mt-2 opacity-90 max-w-2xl">Get ready for medical coding job interviews: check your readiness, take mock technical tests, and practise answering common questions out loud.</p>
        <p className="mt-4 inline-flex items-start gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-sm max-w-2xl"><Info size={16} className="shrink-0 mt-0.5" />Practice only. This platform does not offer job placement, and finishing these steps does not guarantee a job or count as a professional certification.</p>
      </section>

      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-5 items-start">
        <section className="rounded-3xl border border-line bg-panel shadow-card p-5">
          <h2 className="font-extrabold text-lg">1. Your readiness</h2>
          <p className="text-sm text-muted">Built from your own progress on this platform.</p>
          <ul className="mt-3 space-y-2">
            {ready.map((r) => (
              <li key={r.label}><Link href={r.href} className="flex items-center gap-3 rounded-2xl p-3 hover:bg-subtle">
                <span className={`h-8 w-8 shrink-0 rounded-full grid place-items-center ${r.ok ? "bg-mint text-white" : "border-2 border-line text-muted"}`}>{r.ok ? <Check size={16} /> : <Circle size={10} />}</span>
                <span className="flex-1 min-w-0"><span className="block font-semibold">{r.label}</span><span className="block text-xs text-muted">{r.detail}</span></span>
                <ArrowRight size={15} className="text-muted" />
              </Link></li>
            ))}
          </ul>
        </section>
        <section id="mock" className="rounded-3xl border border-line bg-panel shadow-card p-5">
          <h2 className="font-extrabold text-lg">2. Mock technical tests</h2>
          <p className="text-sm text-muted">8 questions each, the kind coding employers ask. Answers are checked on the server; your best score is kept.</p>
          <ol className="mt-3 space-y-2">
            {d.tests?.lessons.map((l, i) => (
              <li key={l.slug}><Link href={`/app/learn/interview/${l.slug}`} className="flex items-center gap-3 rounded-2xl border border-line p-4 hover:border-[#8E4EC6]/50">
                <span className={`h-10 w-10 shrink-0 rounded-full grid place-items-center font-bold ${l.done ? "bg-[#8E4EC6] text-white" : "border-2 border-[#8E4EC6] text-[#8E4EC6]"}`}>{l.done ? <Check size={18} /> : i + 1}</span>
                <span className="flex-1 min-w-0"><span className="block font-semibold">{l.title}</span><span className="block text-xs text-muted">{l.score != null ? `Best score ${Math.round(l.score)}%` : "Not taken yet"} · about {l.minutes} min</span></span>
                <span className="h-9 px-4 rounded-full bg-[#8E4EC6] text-white text-sm font-semibold inline-flex items-center">{l.done ? "Retake" : "Start"}</span>
              </Link></li>
            ))}
          </ol>
        </section>
      </div>

      <section className="rounded-3xl border border-line bg-panel shadow-card p-5">
        <h2 className="font-extrabold text-lg">3. Practise common questions</h2>
        <p className="text-sm text-muted mb-4">Press <b>Answer out loud</b>, speak for up to a minute, then compare with the points a strong answer covers.</p>
        <div data-pv-qbank><QuestionBank sets={INTERVIEW_SETS} /></div>
      </section>

      <section className="rounded-3xl border border-line bg-panel shadow-card p-5">
        <h2 className="font-extrabold text-lg flex items-center gap-2"><FileText size={18} />4. Your CV, honestly written</h2>
        <ul className="mt-2 space-y-1.5 text-sm list-disc pl-5">{RESUME_TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>
    </div>
  );
}
