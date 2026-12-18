"use client";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Mic, Timer } from "lucide-react";
import type { InterviewSet } from "@/content/interview";

/** Interview question bank: answer out loud against a 60-second timer, then reveal the points a strong answer covers. */
export function QuestionBank({ sets }: { sets: InterviewSet[] }) {
  const [tab, setTab] = useState(sets[0].key);
  const set = sets.find((s) => s.key === tab)!;
  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Question type">
        {sets.map((s) => <button key={s.key} role="tab" aria-selected={tab === s.key} onClick={() => setTab(s.key)}
          className={`h-9 px-4 rounded-full text-sm font-semibold border ${tab === s.key ? "text-white border-transparent" : "bg-panel border-line hover:bg-subtle"}`} style={tab === s.key ? { background: s.color } : undefined}>{s.title} <span className="opacity-70">({s.questions.length})</span></button>)}
      </div>
      <ol className="mt-4 space-y-3">{set.questions.map((q, i) => <Question key={`${tab}-${i}`} n={i + 1} q={q} color={set.color} />)}</ol>
    </div>
  );
}

function Question({ n, q, color }: { n: number; q: InterviewSet["questions"][number]; color: string }) {
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => { if (left == null || left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return (
    <li className="rounded-2xl border border-line bg-panel shadow-card p-5">
      <div className="flex flex-wrap items-start gap-3">
        <span className="h-8 w-8 shrink-0 rounded-full grid place-items-center text-white text-sm font-bold" style={{ background: color }}>{n}</span>
        <p className="flex-1 min-w-[200px] font-semibold text-[16px] pt-1">{q.q}</p>
        <button type="button" onClick={() => setLeft(60)} className="h-9 px-3 rounded-full border border-line text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-subtle">
          {left != null && left > 0 ? <><Timer size={15} />{left}s</> : left === 0 ? <><Timer size={15} />Time&apos;s up</> : <><Mic size={15} />Answer out loud (60s)</>}
        </button>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="h-9 px-3 rounded-full bg-iris text-white text-sm font-semibold inline-flex items-center gap-1.5">{open ? <><EyeOff size={15} />Hide</> : <><Eye size={15} />Show strong answer</>}</button>
      </div>
      {open && (
        <div className="mt-3 ml-11 rounded-2xl bg-subtle p-4 pop">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">A strong answer covers</p>
          <ul className="mt-1.5 space-y-1 text-sm list-disc pl-5">{q.points.map((p) => <li key={p}>{p}</li>)}</ul>
          {q.tip && <p className="mt-2 text-sm text-muted">Tip: {q.tip}</p>}
        </div>
      )}
    </li>
  );
}
