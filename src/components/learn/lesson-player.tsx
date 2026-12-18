"use client";
import { useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, Lightbulb, Trophy } from "lucide-react";
import type { Card } from "@/content/lessons";
import { SYSTEMS } from "@/content/anatomy";
import { SYSTEM_DIAGRAMS } from "./diagrams";
import { ChartWalkthrough } from "./chart-walkthrough";

interface CheckQ { id: string; prompt: string; choices: string[] }
export interface Result { checkId: string; chosen: number; correct: number; isCorrect: boolean; explanation: string }

/** Inline markdown: **bold**, *italic*, one paragraph per line. */
function Rich({ text }: { text: string }) {
  return <>{text.split("\n").map((line, i) => (
    <p key={i} className="mt-2 first:mt-0" dangerouslySetInnerHTML={{ __html: line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>") }} />
  ))}</>;
}

function Visual({ name }: { name: string }) {
  const [active, setActive] = useState<string | null>(null);
  const D = SYSTEM_DIAGRAMS[name];
  if (D) {
    const sys = SYSTEMS.find((s) => s.key === name)!;
    const numbers = Object.fromEntries(sys.parts.map((p, i) => [p.id, i + 1]));
    const part = sys.parts.find((p) => p.id === active);
    return (
      <div className="grid sm:grid-cols-[1fr_220px] gap-4 items-center">
        <div className="max-w-md mx-auto w-full"><D active={active} onPick={setActive} numbers={numbers} /></div>
        <div className="rounded-2xl bg-subtle p-4 text-sm min-h-[120px]" aria-live="polite">
          {part ? <><p className="font-bold">{part.name}</p><p className="mt-1">{part.what}</p></> : <p className="text-muted">Tap a number on the diagram.</p>}
        </div>
      </div>
    );
  }
  if (name === "code-structure") {
    const seg = [["E11", "Category", "Type 2 diabetes", "bg-iris text-white"], [".2", "Subcategory", "with kidney complications", "bg-iris-50 text-iris dark:bg-subtle dark:text-ink"], ["2", "Full detail", "with diabetic CKD", "bg-highlight text-white"]];
    return (
      <div className="flex flex-wrap items-stretch justify-center gap-2">
        {seg.map(([c, t, d, cls]) => <div key={t} className={`rounded-2xl px-5 py-4 text-center ${cls}`}><p className="font-mono text-3xl font-extrabold">{c}</p><p className="text-xs font-semibold mt-1 uppercase tracking-wide">{t}</p><p className="text-xs mt-0.5 opacity-90">{d}</p></div>)}
      </div>
    );
  }
  if (name === "meat") {
    const items = [["M", "Monitor", "symptoms, progress"], ["E", "Evaluate", "tests, exam"], ["A", "Assess", "status, discussion"], ["T", "Treat", "drugs, referral"]];
    return <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{items.map(([l, w, d], i) => <div key={l} className="rounded-2xl p-4 text-center text-white" style={{ background: ["#2348C7", "#0B7A5A", "#8E4EC6", "#E0663F"][i] }}><p className="text-4xl font-extrabold">{l}</p><p className="font-semibold">{w}</p><p className="text-xs opacity-90">{d}</p></div>)}</div>;
  }
  if (name === "mdm") {
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="grid grid-cols-3 gap-2 w-full max-w-lg">{["Problems", "Data", "Risk"].map((x, i) => <div key={x} className="rounded-2xl p-4 text-center text-white font-bold" style={{ background: ["#2348C7", "#0B7A5A", "#E0663F"][i] }}>{x}</div>)}</div>
        <div className="rounded-full bg-highlight text-white px-5 py-2 font-bold">2 of 3 decide the level</div>
      </div>
    );
  }
  return null;
}

export type GradeFn = (input: { lessonId: string; answers: Record<string, number> }) => Promise<{ ok: true; data: Result[] } | { ok: false; error: string }>;

export function LessonPlayer({ title, unitTitle, unitColor, cards, checks, lessonId, next, done, bestScore, grade, practiceHref = "/app/practice" }: {
  title: string; unitTitle: string; unitColor: string; cards: Card[]; checks: CheckQ[]; lessonId: string;
  next: { href: string; title: string } | null; done: boolean; bestScore: number | null;
  grade: GradeFn; practiceHref?: string;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const total = cards.length + 1;
  const onQuiz = step >= cards.length;
  const card = cards[step];
  const score = results ? Math.round((100 * results.filter((r) => r.isCorrect).length) / Math.max(1, results.length)) : null;

  const submit = () => start(async () => {
    setError(null);
    const r = await grade({ lessonId, answers });
    if (r.ok) setResults(r.data); else setError(r.error);
  });

  return (
    <div className={`mx-auto ${cards.some((c) => c.chart) ? "max-w-5xl" : "max-w-3xl"}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-2.5 rounded-full bg-subtle overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={step + 1} aria-label="Lesson progress">
          <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${((step + (results ? 1 : 0)) / total) * 100}%`, background: unitColor }} />
        </div>
        <span className="text-xs text-muted tabular">{Math.min(step + 1, total)}/{total}</span>
      </div>
      <p className="text-sm font-semibold" style={{ color: unitColor }}>{unitTitle}</p>
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
      {done && bestScore != null && <p className="text-sm text-muted mt-1">Completed before · best quiz score {Math.round(bestScore)}%</p>}

      {!onQuiz && card && (
        <article className="mt-5 rounded-3xl border border-line bg-panel shadow-card p-6 sm:p-8 pop" key={step}>
          <h2 className="text-xl font-bold">{card.title}</h2>
          <div className="mt-3 text-[16px] leading-relaxed"><Rich text={card.body} /></div>
          {card.diagram && <div className="mt-5"><Visual name={card.diagram} /></div>}
          {card.chart && <div className="mt-5"><ChartWalkthrough chart={card.chart} /></div>}
          {card.tip && <p className="mt-5 rounded-2xl bg-coral-50 dark:bg-subtle px-4 py-3 text-sm flex gap-2"><Lightbulb size={18} className="text-highlight shrink-0" />{card.tip}</p>}
        </article>
      )}

      {onQuiz && (
        <section className="mt-5 space-y-4 pop" aria-label="Quiz">
          {checks.length === 0 && <p className="text-muted">No questions for this lesson.</p>}
          {checks.map((q, qi) => {
            const res = results?.find((r) => r.checkId === q.id);
            return (
              <fieldset key={q.id} className="rounded-3xl border border-line bg-panel shadow-card p-5">
                <legend className="sr-only">Question {qi + 1}</legend>
                <p className="font-semibold text-[16px]">{qi + 1}. {q.prompt}</p>
                <div className="mt-3 grid gap-2">
                  {q.choices.map((ch, ci) => {
                    const chosen = answers[q.id] === ci;
                    const state = res ? (ci === res.correct ? "right" : chosen ? "wrong" : "idle") : chosen ? "chosen" : "idle";
                    return (
                      <label key={ci} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 cursor-pointer ${state === "right" ? "border-mint bg-mint-50 dark:bg-subtle" : state === "wrong" ? "border-error/50 bg-error/5" : state === "chosen" ? "border-iris bg-iris-50 dark:bg-subtle" : "border-line hover:bg-subtle"}`}>
                        <input type="radio" name={q.id} className="accent-[var(--color-iris)]" disabled={!!results} checked={chosen} onChange={() => setAnswers((a) => ({ ...a, [q.id]: ci }))} />
                        <span className="flex-1">{ch}</span>
                        {state === "right" && <CheckCircle2 size={18} className="text-mint" />}{state === "wrong" && <XCircle size={18} className="text-error-ink" />}
                      </label>
                    );
                  })}
                </div>
                {res && <p className="mt-3 text-sm text-muted"><b className="text-ink">Why:</b> {res.explanation}</p>}
              </fieldset>
            );
          })}
          {results && (
            <div className="rounded-3xl bg-iris text-white p-6 flex flex-wrap items-center gap-4 pop">
              <Trophy size={36} className="text-highlight" />
              <div className="flex-1"><p className="text-sm opacity-80">Quiz score</p><p className="text-3xl font-extrabold">{score}%</p><p className="text-sm opacity-90">{score === 100 ? "Excellent. Lesson complete." : "Lesson complete. Read the explanations, then try a practice chart."}</p></div>
              {next ? <a href={next.href} className="h-11 px-5 rounded-full bg-white text-iris font-bold inline-flex items-center gap-2">Next: {next.title}<ArrowRight size={16} /></a>
                : <a href={practiceHref} className="h-11 px-5 rounded-full bg-white text-iris font-bold inline-flex items-center gap-2">Practise on charts<ArrowRight size={16} /></a>}
            </div>
          )}
          {error && <p role="alert" className="text-error-ink text-sm">{error}</p>}
        </section>
      )}

      <div className="mt-6 flex items-center gap-3">
        <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="h-11 px-5 rounded-full border border-line bg-panel font-semibold inline-flex items-center gap-2 disabled:opacity-40"><ArrowLeft size={16} />Back</button>
        <div className="flex-1" />
        {!onQuiz && <button onClick={() => setStep((s) => s + 1)} className="h-11 px-6 rounded-full bg-iris text-white font-semibold inline-flex items-center gap-2 hover:bg-iris-600">{step === cards.length - 1 ? "Start quiz" : "Continue"}<ArrowRight size={16} /></button>}
        {onQuiz && !results && <button onClick={submit} disabled={pending || Object.keys(answers).length < checks.length} className="h-11 px-6 rounded-full bg-iris text-white font-semibold disabled:opacity-50">{pending ? "Checking…" : `Check answers (${Object.keys(answers).length}/${checks.length})`}</button>}
      </div>
    </div>
  );
}
