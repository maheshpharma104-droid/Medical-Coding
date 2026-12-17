"use client";
/* Animated, working code-search demo for the landing page. It types example queries, then runs a real
 * search over the demo code subset. Click the box to type your own. Respects reduced motion. */
import { useEffect, useRef, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { searchDemo, demoCode, type DemoHit } from "@/lib/coding/demo-search";

const SCRIPT = ["diabetic CKD", "CKD stage 3b", "lap chole", "right knee OA", "heart failure systolic", "URI"];
const NOTE: Record<string, string> = { use_additional: "Use additional", code_first: "Code first", excludes1: "Excludes1", excludes2: "Excludes2", code_also: "Code also", seventh_character: "7th character", other: "Note" };

export function HeroDemo() {
  const [q, setQ] = useState("");
  const [user, setUser] = useState(false);
  const step = useRef(0);

  useEffect(() => {
    if (user) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, f: () => void) => timers.push(setTimeout(() => alive && f(), ms));
    const run = () => {
      const word = SCRIPT[step.current++ % SCRIPT.length];
      if (reduce) { setQ(word); at(3200, run); return; }
      let t = 0;
      for (let i = 1; i <= word.length; i++) at((t += 70 + Math.random() * 50), () => setQ(word.slice(0, i)));
      t += 2600;
      for (let i = word.length - 1; i >= 0; i--) at((t += 28), () => setQ(word.slice(0, i)));
      at(t + 350, run);
    };
    at(500, run);
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [user]);

  const hits = searchDemo(q, 4);
  const top: DemoHit | undefined = hits[0];
  const inherited = top?.parent ? [demoCode(top.parent), top.parent && demoCode(top.parent)?.parent ? demoCode(demoCode(top.parent)!.parent!) : null].filter(Boolean) as DemoHit[] : [];
  const note = top ? [...top.notes, ...inherited.flatMap((p) => p.notes)][0] : undefined;

  return (
    <div className="relative rounded-2xl border border-line bg-panel shadow-pop overflow-hidden">
      <div className="flex items-center gap-1.5 px-4 h-9 border-b border-line bg-subtle/60">
        <span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" /><span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="ml-3 text-[11px] text-muted">MedCodeIQ · Code lookup</span>
        <span className="ml-auto text-[10px] rounded-full bg-warning/10 text-warning-ink px-2 py-px">Live demo · demo code subset</span>
      </div>
      <label className="flex items-center gap-3 px-4 h-14 border-b border-line cursor-text">
        <Search size={18} className="text-muted shrink-0" aria-hidden />
        <input value={q} onFocus={() => { if (!user) { setUser(true); setQ(""); } }} onChange={(e) => setQ(e.target.value)} aria-label="Try a code search"
          placeholder="Type a diagnosis, abbreviation or code" className="flex-1 bg-transparent outline-none text-[15px]" style={{ boxShadow: "none" }} />
        {!user && <span className="w-0.5 h-5 bg-iris animate-pulse -ml-2" aria-hidden />}
      </label>
      <ul className="min-h-[212px] divide-y divide-line" aria-live="polite">
        {hits.map((h, i) => (
          <li key={h.code} className={`flex items-start gap-3 px-4 py-2.5 fade-in ${i === 0 ? "bg-iris/[0.05]" : ""}`}>
            <span className={`font-mono text-[13px] font-semibold w-[84px] shrink-0 ${i === 0 ? "text-accent" : ""}`}>{h.code}</span>
            <span className="flex-1 text-[13px] leading-snug">{h.desc}</span>
            <span className={`text-[10px] shrink-0 rounded-full px-1.5 py-px ${h.system === "SYNTH_CPT" ? "bg-royal/10 text-royal" : h.billable ? "bg-success/10 text-success-ink" : "bg-subtle text-muted"}`}>{h.system === "SYNTH_CPT" ? "synthetic proc." : h.billable ? "billable" : "heading"}</span>
          </li>
        ))}
        {q && hits.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">Not in the demo subset. Try “diabetes”, “CKD” or “sprain”.</li>}
        {!q && <li className="px-4 py-8 text-center text-[13px] text-muted">Search about 100 demo codes, right here.</li>}
      </ul>
      <div className="px-4 py-3 border-t border-line bg-subtle/40 min-h-[64px] text-[12px]">
        {note ? (
          <p className="flex gap-2"><Sparkles size={14} className="text-accent shrink-0 mt-px" aria-hidden /><span><b className="font-medium">{NOTE[note.type] ?? "Note"}:</b> <span className="text-muted">{note.text}</span></span></p>
        ) : <p className="text-muted">Instructional notes, hierarchy and validation appear as you code.</p>}
      </div>
    </div>
  );
}

export function CodeMarquee({ codes }: { codes: [string, string][] }) {
  const row = [...codes, ...codes];
  return (
    <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]" aria-hidden>
      <div className="flex gap-2 w-max marquee">
        {row.map(([c, d], i) => <span key={i} className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[12px] whitespace-nowrap"><span className="font-mono font-semibold">{c}</span><span className="text-muted">{d}</span></span>)}
      </div>
    </div>
  );
}
