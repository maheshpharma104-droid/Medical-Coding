"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, XCircle, Target, BookOpen, RotateCcw } from "lucide-react";
import type { BodySystem } from "@/content/anatomy";
import { SYSTEM_DIAGRAMS } from "./diagrams";

/** Interactive body-system explorer: tap a part to learn it, or switch to "Find the part" quiz mode. */
export function SystemExplorer({ system }: { system: BodySystem }) {
  const Diagram = SYSTEM_DIAGRAMS[system.key];
  const numbers = useMemo(() => Object.fromEntries(system.parts.map((p, i) => [p.id, i + 1])), [system]);
  const [active, setActive] = useState<string | null>(system.parts[0].id);
  const [mode, setMode] = useState<"learn" | "quiz">("learn");
  const [order, setOrder] = useState<string[]>([]);
  const [qi, setQi] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; picked: string } | null>(null);
  const [score, setScore] = useState(0);

  const startQuiz = () => {
    const ids = system.parts.map((p) => p.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    setOrder(ids); setQi(0); setScore(0); setFeedback(null); setActive(null); setMode("quiz");
  };
  const target = mode === "quiz" ? system.parts.find((p) => p.id === order[qi]) : null;
  const finished = mode === "quiz" && qi >= order.length;

  const pick = (id: string) => {
    if (mode === "learn") { setActive(id); return; }
    if (!target || feedback) return;
    const ok = id === target.id;
    setFeedback({ ok, picked: id }); setActive(target.id);
    if (ok) setScore((s) => s + 1);
  };
  const nextQ = () => { setFeedback(null); setActive(null); setQi((i) => i + 1); };
  const part = system.parts.find((p) => p.id === active);

  return (
    <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-5 items-start">
      <section className="rounded-3xl border border-line bg-panel shadow-card p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-3">
          <div role="tablist" aria-label="Mode" className="inline-flex rounded-full bg-subtle p-1">
            <button role="tab" aria-selected={mode === "learn"} onClick={() => { setMode("learn"); setActive(system.parts[0].id); setFeedback(null); }} className={`h-9 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 ${mode === "learn" ? "bg-panel shadow-card" : "text-muted"}`}><BookOpen size={15} />Explore</button>
            <button role="tab" aria-selected={mode === "quiz"} onClick={startQuiz} className={`h-9 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 ${mode === "quiz" ? "bg-panel shadow-card" : "text-muted"}`}><Target size={15} />Find the part</button>
          </div>
          <span className="ml-auto text-xs text-muted">{mode === "learn" ? "Tap a numbered part" : finished ? "Done" : `Question ${qi + 1} of ${order.length}`}</span>
        </div>
        {mode === "quiz" && !finished && target && (
          <div className="mb-3 rounded-2xl bg-iris-50 dark:bg-subtle px-4 py-3 pop" aria-live="polite">
            <p className="text-sm text-muted">Tap the part that matches:</p>
            <p className="font-semibold text-[15px] mt-0.5">{target.what}</p>
          </div>
        )}
        <div className="rounded-2xl bg-[radial-gradient(circle_at_50%_40%,var(--color-iris-50),transparent_70%)] dark:bg-none px-2">
          <Diagram active={active} onPick={pick} numbers={mode === "learn" ? numbers : undefined} />
        </div>
      </section>

      <aside className="space-y-4 lg:sticky lg:top-20">
        {mode === "learn" && part && (
          <div className="rounded-3xl border border-line bg-panel shadow-card p-5 pop" key={part.id} aria-live="polite">
            <div className="flex items-center gap-2"><span className="h-7 w-7 rounded-full bg-highlight text-white grid place-items-center text-xs font-bold">{numbers[part.id]}</span><h2 className="text-lg font-bold">{part.name}</h2></div>
            <p className="mt-2 text-[15px] leading-relaxed">{part.what}</p>
            {part.codingTip && <div className="mt-3 rounded-2xl bg-mint-50 dark:bg-subtle px-4 py-3 text-sm"><p className="font-semibold text-mint dark:text-teal-bright text-xs uppercase tracking-wide">Coder tip</p><p className="mt-1">{part.codingTip}</p></div>}
          </div>
        )}
        {mode === "quiz" && feedback && target && (
          <div className={`rounded-3xl border p-5 pop ${feedback.ok ? "border-mint/40 bg-mint-50 dark:bg-subtle" : "border-error/30 bg-error/5"}`} aria-live="assertive">
            <p className="font-bold flex items-center gap-2">{feedback.ok ? <><CheckCircle2 className="text-mint" size={20} />Correct: {target.name}</> : <><XCircle className="text-error-ink" size={20} />Not quite. That was the {system.parts.find((p) => p.id === feedback.picked)?.name.toLowerCase()}.</>}</p>
            {!feedback.ok && <p className="text-sm mt-1">The right answer is highlighted: <b>{target.name}</b>.</p>}
            <button onClick={nextQ} className="mt-3 h-10 px-5 rounded-full bg-iris text-white font-semibold hover:bg-iris-600">{qi + 1 < order.length ? "Next" : "See score"}</button>
          </div>
        )}
        {finished && (
          <div className="rounded-3xl border border-line bg-panel shadow-card p-6 text-center pop">
            <p className="text-sm text-muted">Your score</p>
            <p className="text-4xl font-extrabold mt-1">{score}<span className="text-muted text-2xl">/{order.length}</span></p>
            <p className="mt-1 text-sm">{score === order.length ? "Perfect. You know this system." : "Explore the parts you missed, then try again."}</p>
            <button onClick={startQuiz} className="mt-4 h-10 px-5 rounded-full bg-iris text-white font-semibold inline-flex items-center gap-2"><RotateCcw size={15} />Try again</button>
          </div>
        )}
        <div className="rounded-3xl border border-line bg-panel shadow-card p-5">
          <h3 className="font-bold">All parts</h3>
          <ol className="mt-2 grid sm:grid-cols-2 gap-1">
            {system.parts.map((p, i) => (
              <li key={p.id}><button onClick={() => { setMode("learn"); setFeedback(null); setActive(p.id); }} className={`w-full text-left h-9 px-2 rounded-lg flex items-center gap-2 text-sm ${active === p.id && mode === "learn" ? "bg-subtle font-semibold" : "hover:bg-subtle"}`}>
                <span className="h-5 w-5 rounded-full border border-line grid place-items-center text-[10px] font-bold">{i + 1}</span>{p.name}</button></li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}
