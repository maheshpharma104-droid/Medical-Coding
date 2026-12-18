"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, CircleSlash, Info } from "lucide-react";
import type { ChartSample } from "@/content/concepts";

const STYLE = {
  code: { mark: "bg-iris-50 text-ink ring-iris/40 dark:bg-iris/25", on: "ring-2 ring-iris", label: "Code it", icon: CheckCircle2, tone: "text-iris dark:text-teal-bright" },
  skip: { mark: "bg-coral-50 text-ink ring-highlight/40 line-through decoration-highlight/60 dark:bg-highlight/20", on: "ring-2 ring-highlight", label: "Do not code", icon: CircleSlash, tone: "text-[#B5452A] dark:text-highlight" },
  info: { mark: "bg-mint-50 text-ink ring-mint/40 dark:bg-mint/25", on: "ring-2 ring-mint", label: "Evidence", icon: Info, tone: "text-mint dark:text-teal-bright" },
} as const;

/** A fictional note with tappable highlights; each highlight explains whether it becomes a code and why. */
export function ChartWalkthrough({ chart }: { chart: ChartSample }) {
  const [active, setActive] = useState(0);
  // Place each mark in its section (the one named by `at`, else the first section containing the phrase).
  const placed = useMemo(() => chart.sections.map((s) => {
    const hits = chart.marks.map((m, i) => ({ m, i, at: (m.at ? m.at === s.label : chart.sections.find((x) => x.text.includes(m.phrase)) === s) ? s.text.indexOf(m.phrase) : -1 }))
      .filter((h) => h.at >= 0).sort((a, b) => a.at - b.at);
    const parts: (string | { i: number; text: string })[] = []; let pos = 0;
    for (const h of hits) { if (h.at < pos) continue; parts.push(s.text.slice(pos, h.at), { i: h.i, text: h.m.phrase }); pos = h.at + h.m.phrase.length; }
    parts.push(s.text.slice(pos));
    return { label: s.label, parts };
  }), [chart]);
  const m = chart.marks[active];
  const st = STYLE[m.kind];
  const codes = chart.marks.filter((x) => x.kind === "code" && x.code).sort((a, b) => Number(a.code!.startsWith("Z")) - Number(b.code!.startsWith("Z")));
  return (
    <div className="grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-4">
      <div className="rounded-2xl border border-line bg-bg p-4 text-[14px] leading-relaxed">
        <p className="text-[11px] font-semibold text-warning-ink">Fictional medical record — educational use only.</p>
        <p className="font-bold mt-1">{chart.title}</p>
        <p className="text-xs text-muted">{chart.setting}</p>
        {placed.map((s) => (
          <div key={s.label} className="mt-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{s.label}</p>
            <p>{s.parts.map((p, k) => typeof p === "string" ? <span key={k}>{p}</span> : (
              <button key={k} type="button" onClick={() => setActive(p.i)} aria-pressed={active === p.i}
                className={`rounded px-0.5 ring-1 ${STYLE[chart.marks[p.i].kind].mark} ${active === p.i ? STYLE[chart.marks[p.i].kind].on : ""}`}>
                {p.text}<sup className="ml-0.5 text-[10px] font-bold">{p.i + 1}</sup>
              </button>))}</p>
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <div className="rounded-2xl border border-line bg-panel p-4 pop" key={active} aria-live="polite">
          <p className={`text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 ${st.tone}`}><st.icon size={15} />{active + 1}. {st.label}</p>
          <p className="mt-1 font-semibold">“{m.phrase}”</p>
          {m.code && <p className="mt-2"><span className="font-mono font-bold text-[15px]">{m.code}</span>{m.desc && <span className="block text-sm text-muted">{m.desc}</span>}</p>}
          <p className="mt-2 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: m.why.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") }} />
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={active === 0} onClick={() => setActive(active - 1)} className="h-8 px-3 rounded-full border border-line text-xs font-semibold disabled:opacity-40">Previous</button>
            <button type="button" disabled={active === chart.marks.length - 1} onClick={() => setActive(active + 1)} className="h-8 px-3 rounded-full bg-iris text-white text-xs font-semibold disabled:opacity-40">Next highlight</button>
          </div>
        </div>
        {codes.length > 0 && (
          <div className="rounded-2xl bg-subtle p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Final codes for this chart</p>
            <ol className="mt-2 space-y-1 text-sm">{codes.map((c, i) => <li key={i} className="flex gap-2"><span className="font-mono font-bold whitespace-nowrap shrink-0">{c.code}</span><span className="text-muted truncate">{c.desc}</span></li>)}</ol>
          </div>
        )}
      </div>
    </div>
  );
}
