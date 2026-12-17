"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { assignAction, type AssignState } from "./actions";

interface Chart { id: string; code: string; type: string; level: string; patient: string; open: number }
interface Learner { id: string; name: string; email: string; roles: string; open: number; advanced: boolean }
interface Batch { id: string; name: string; members: string[] }

const box = "rounded-xl border border-line bg-panel shadow-card";

export function AssignForm({ projectCode, charts, learners, batches }: { projectCode: string; charts: Chart[]; learners: Learner[]; batches: Batch[] }) {
  const router = useRouter();
  const [pickedCharts, setCharts] = useState<Set<string>>(new Set());
  const [pickedPeople, setPeople] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<"everyone" | "share">("everyone");
  const [dueDays, setDue] = useState(3);
  const [aiMode, setAi] = useState<"learning" | "practice" | "assessment">("practice");
  const [priority, setPriority] = useState<"low" | "normal" | "high" | "urgent">("normal");
  const [state, setState] = useState<AssignState>(null);
  const [pending, start] = useTransition();

  const toggle = (set: Set<string>, id: string, fn: (s: Set<string>) => void) => { const n = new Set(set); if (n.has(id)) n.delete(id); else n.add(id); fn(n); };
  const total = mode === "everyone" ? pickedCharts.size * pickedPeople.size : pickedCharts.size;
  const studentsWithAdvanced = useMemo(() => {
    const adv = charts.some((c) => pickedCharts.has(c.id) && c.level !== "beginner");
    return adv ? learners.filter((l) => pickedPeople.has(l.id) && !l.advanced).map((l) => l.name) : [];
  }, [charts, learners, pickedCharts, pickedPeople]);

  const submit = () => start(async () => {
    const r = await assignAction({ projectCode, caseIds: [...pickedCharts], userIds: [...pickedPeople], mode, dueDays, aiMode, priority });
    setState(r);
    if (r?.ok) { setCharts(new Set()); setPeople(new Set()); router.refresh(); }
  });

  return (
    <div className="grid lg:grid-cols-[1fr_1fr_300px] gap-4 items-start">
      <section className={box} aria-labelledby="charts-h">
        <header className="h-11 px-4 flex items-center border-b border-line gap-2">
          <h2 id="charts-h" className="text-[13px] font-semibold flex-1">1. Charts <span className="text-muted font-normal">({pickedCharts.size} of {charts.length})</span></h2>
          <button type="button" className="text-xs underline text-muted hover:text-ink" onClick={() => setCharts(pickedCharts.size === charts.length ? new Set() : new Set(charts.map((c) => c.id)))}>{pickedCharts.size === charts.length ? "Clear" : "Select all"}</button>
        </header>
        <ul className="divide-y divide-line max-h-[420px] overflow-y-auto">
          {charts.length === 0 && <li className="px-4 py-6 text-center text-muted text-sm">No charts in this specialty yet.</li>}
          {charts.map((c) => (
            <li key={c.id}><label className="flex items-start gap-3 px-4 py-2.5 cursor-pointer hover:bg-subtle">
              <input type="checkbox" className="mt-1 accent-[var(--color-iris)]" checked={pickedCharts.has(c.id)} onChange={() => toggle(pickedCharts, c.id, setCharts)} />
              <span className="flex-1 min-w-0"><span className="font-mono text-[13px]">{c.code}</span> <span className="text-xs text-muted">· {c.level}</span>
                <span className="block text-xs text-muted truncate">{c.type} · {c.patient}</span></span>
              {c.open > 0 && <span className="text-[11px] text-muted tabular whitespace-nowrap">{c.open} open</span>}
            </label></li>
          ))}
        </ul>
      </section>

      <section className={box} aria-labelledby="people-h">
        <header className="h-11 px-4 flex items-center border-b border-line gap-2">
          <h2 id="people-h" className="text-[13px] font-semibold flex-1">2. People <span className="text-muted font-normal">({pickedPeople.size})</span></h2>
          {batches.length > 0 && (
            <select aria-label="Add a whole batch" className="h-7 text-xs rounded-md border border-line bg-panel px-1.5" value="" onChange={(e) => { const b = batches.find((x) => x.id === e.target.value); if (b) setPeople(new Set([...pickedPeople, ...b.members.filter((m) => learners.some((l) => l.id === m))])); }}>
              <option value="">Add a batch…</option>{batches.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.members.length})</option>)}
            </select>
          )}
        </header>
        <ul className="divide-y divide-line max-h-[420px] overflow-y-auto">
          {learners.map((l) => (
            <li key={l.id}><label className="flex items-start gap-3 px-4 py-2.5 cursor-pointer hover:bg-subtle">
              <input type="checkbox" className="mt-1 accent-[var(--color-iris)]" checked={pickedPeople.has(l.id)} onChange={() => toggle(pickedPeople, l.id, setPeople)} />
              <span className="flex-1 min-w-0"><span className="font-medium">{l.name}</span><span className="block text-xs text-muted truncate">{l.roles}{l.advanced ? "" : " · beginner charts only"}</span></span>
              <span className="text-[11px] text-muted tabular whitespace-nowrap">{l.open} open</span>
            </label></li>
          ))}
        </ul>
      </section>

      <section className={`${box} p-4 space-y-3 lg:sticky lg:top-4`} aria-labelledby="opts-h">
        <h2 id="opts-h" className="text-[13px] font-semibold">3. Options</h2>
        <fieldset className="space-y-1.5 text-sm">
          <legend className="text-xs text-muted mb-1">How to hand them out</legend>
          <label className="flex gap-2"><input type="radio" name="mode" checked={mode === "everyone"} onChange={() => setMode("everyone")} className="accent-[var(--color-iris)]" />Everyone gets every chart (training)</label>
          <label className="flex gap-2"><input type="radio" name="mode" checked={mode === "share"} onChange={() => setMode("share")} className="accent-[var(--color-iris)]" />Share charts out evenly (production)</label>
        </fieldset>
        <label className="block text-sm"><span className="text-xs text-muted">Due in (days)</span>
          <input type="number" min={1} max={60} value={dueDays} onChange={(e) => setDue(Math.max(1, Math.min(60, Number(e.target.value) || 1)))} className="mt-1 h-9 w-full rounded-md border border-line bg-panel px-2 tabular" /></label>
        <label className="block text-sm"><span className="text-xs text-muted">AI suggestions</span>
          <select value={aiMode} onChange={(e) => setAi(e.target.value as typeof aiMode)} className="mt-1 h-9 w-full rounded-md border border-line bg-panel px-2">
            <option value="learning">Learning: show all suggestions</option><option value="practice">Practice: up to 3 hints</option><option value="assessment">Assessment: off</option>
          </select></label>
        <label className="block text-sm"><span className="text-xs text-muted">Priority</span>
          <select value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)} className="mt-1 h-9 w-full rounded-md border border-line bg-panel px-2">
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
          </select></label>
        {studentsWithAdvanced.length > 0 && <p className="text-xs text-warning-ink">Advanced charts are skipped for: {studentsWithAdvanced.join(", ")}.</p>}
        <button type="button" disabled={pending || total === 0} onClick={submit}
          className="w-full h-10 rounded-lg bg-iris text-white font-medium hover:bg-iris-600 disabled:opacity-50 disabled:cursor-not-allowed">
          {pending ? "Assigning…" : total === 0 ? "Pick charts and people" : `Assign ${total} chart${total === 1 ? "" : "s"}`}
        </button>
        <div aria-live="polite">
          {state?.ok === false && <p className="text-sm text-error-ink flex gap-1.5"><AlertTriangle size={15} className="shrink-0 mt-0.5" />{state.error}</p>}
          {state?.ok && (
            <div className="text-sm">
              <p className="flex gap-1.5 text-success-ink font-medium"><CheckCircle2 size={15} className="shrink-0 mt-0.5" />{state.result.created} assigned{state.result.skipped.length ? `, ${state.result.skipped.length} skipped` : ""}.</p>
              {state.result.skipped.length > 0 && <ul className="mt-1 text-xs text-muted list-disc pl-5 space-y-0.5">{state.result.skipped.slice(0, 8).map((x, i) => <li key={i}>{x.caseCode} for {x.person}: {x.reason}</li>)}</ul>}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
