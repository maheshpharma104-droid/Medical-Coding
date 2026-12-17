"use client";
/* Three-panel professional coding workspace. All data access goes through the `api` prop:
 * server actions in the app, a local in-browser implementation in the static preview. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, ArrowDown, ArrowUp, CheckCircle2, ChevronLeft, CircleHelp, Info, Loader2, Maximize2, Minimize2,
  PauseCircle, PlayCircle, Plus, Save, Search, Send, ShieldCheck, Sparkles, Star, Trash2, XCircle, MessageSquareText,
} from "lucide-react";
import type { Alert, CodeInfo, CodeLine } from "@/lib/coding/types";
import type { ScoreResult } from "@/lib/coding/score";
import type { WorkspaceCase } from "@/lib/services/workspace";
import type { SuggestResult, Suggestion } from "@/lib/coding/suggest";

export interface SavePayload { lines: CodeLine[]; notes: string; elapsedSec: number }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };
export interface WorkspaceApi {
  search(q: string, system: "ICD10CM" | "SYNTH_CPT" | "all"): Promise<ApiResult<CodeInfo[]>>;
  save(p: SavePayload): Promise<ApiResult<{ savedAt: string }>>;
  validate(p: SavePayload): Promise<ApiResult<{ alerts: Alert[]; codeInfo: Record<string, CodeInfo> }>>;
  submit(p: SavePayload): Promise<ApiResult<{ submitted: boolean; alerts: Alert[]; score: ScoreResult | null }>>;
  hold(reason: string): Promise<ApiResult<null>>;
  resume(): Promise<ApiResult<null>>;
  query(type: string, question: string): Promise<ApiResult<null>>;
  reload(): Promise<ApiResult<WorkspaceCase>>;
  suggest(): Promise<ApiResult<SuggestResult>>;
  worklistHref: string;
}

const k = (l: { system: string; code: string }) => `${l.system}:${l.code}`;
const STATUS_TONE: Record<string, string> = {
  assigned: "border-line text-muted", in_progress: "border-royal/40 text-royal dark:text-royal-bright", on_hold: "border-warning/40 text-warning-ink",
  query_raised: "border-warning/40 text-warning-ink", submitted: "border-teal/40 text-accent", under_audit: "border-teal/40 text-accent",
  rework_required: "border-error/40 text-error-ink", resubmitted: "border-teal/40 text-accent", approved: "border-success/40 text-success-ink", completed: "border-success/40 text-success-ink",
};
const label = (s: string) => s.replace(/_/g, " ");
const btnBase = "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border shadow-card text-[12.5px] font-medium disabled:opacity-50 disabled:pointer-events-none";
const btn = `${btnBase} border-line bg-panel hover:bg-subtle`;

export function Workspace({ initial, api }: { initial: WorkspaceCase; api: WorkspaceApi }) {
  const [data, setData] = useState(initial);
  const [lines, setLines] = useState<CodeLine[]>(initial.lines);
  const [notes, setNotes] = useState(initial.notes);
  const [info, setInfo] = useState<Record<string, CodeInfo>>(initial.codeInfo);
  const [alerts, setAlerts] = useState<Alert[] | null>(initial.validation);
  const [score, setScore] = useState<ScoreResult | null>(initial.score);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const aiOn = initial.allocation.aiMode !== "assessment";
  const [rightTab, setRightTab] = useState<"ai" | "search" | "validation" | "result" | "history">(initial.score ? "result" : aiOn && !initial.readOnly ? "ai" : "search");
  const [find, setFind] = useState("");
  const [ai, setAi] = useState<SuggestResult | null>(null);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState(false);
  const [dialog, setDialog] = useState<null | "hold" | "query" | "submit">(null);
  const [widths, setWidths] = useState<[number, number]>([38, 34]);
  const started = useRef(Date.now());
  const searchRef = useRef<HTMLInputElement>(null);
  const readOnly = data.readOnly;

  const payload = useCallback((): SavePayload => {
    const elapsedSec = Math.min(3600, Math.round((Date.now() - started.current) / 1000));
    return { lines, notes, elapsedSec };
  }, [lines, notes]);

  const run = useCallback(async <T,>(name: string, fn: () => Promise<ApiResult<T>>, ok?: (d: T) => void) => {
    setBusy(name); setMessage(null);
    try {
      const r = await fn();
      if (!r.ok) { setMessage({ tone: "error", text: r.error }); return; }
      started.current = Date.now();
      ok?.(r.data);
    } catch {
      setMessage({ tone: "error", text: "The request failed. Check your connection and try again." });
    } finally { setBusy(null); }
  }, []);

  const refresh = useCallback(async () => {
    const r = await api.reload();
    if (r.ok) { setData(r.data); setLines(r.data.lines); setNotes(r.data.notes); setInfo((p) => ({ ...p, ...r.data.codeInfo })); setScore(r.data.score); setDirty(false); }
  }, [api]);

  const save = () => run("save", () => api.save(payload()), (d) => { setDirty(false); setMessage({ tone: "ok", text: `Draft saved at ${new Date(d.savedAt).toLocaleTimeString()}.` }); void refresh(); });
  const validate = () => run("validate", () => api.validate(payload()), (d) => { setAlerts(d.alerts); setInfo((p) => ({ ...p, ...d.codeInfo })); setDirty(false); setRightTab("validation"); void refresh(); });
  const submit = () => run("submit", () => api.submit(payload()), (d) => {
    setAlerts(d.alerts);
    if (!d.submitted) { setRightTab("validation"); setMessage({ tone: "error", text: "Fix the errors marked in red before submitting." }); return; }
    setScore(d.score); setRightTab("result"); setMessage({ tone: "ok", text: "Submitted. Your preliminary result is shown on the right." }); void refresh();
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (!readOnly) save(); }
      else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); if (!readOnly) validate(); }
      else if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea,select")) { e.preventDefault(); setRightTab("search"); setTimeout(() => searchRef.current?.focus(), 0); }
      else if (e.altKey && selected !== null && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); move(selected, e.key === "ArrowUp" ? -1 : 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (fn: (ls: CodeLine[]) => CodeLine[]) => { setLines((ls) => fn(ls)); setDirty(true); };
  const add = (c: CodeInfo, evidence = "") => {
    if (readOnly) return;
    setInfo((p) => ({ ...p, [k(c)]: c }));
    edit((ls) => ls.some((l) => k(l) === k(c)) ? ls : [...ls, { system: c.system as CodeLine["system"], code: c.code, primary: ls.length === 0, modifiers: [], units: 1, evidence: evidence.slice(0, 500) }]);
    setSelected(lines.length);
  };
  const loadSuggestions = () => run("ai", () => api.suggest(), (d) => { setAi(d); setDismissed(new Set()); });
  const accept = (sg: Suggestion) => run("accept", () => api.search(sg.code, sg.system === "SYNTH_CPT" ? "SYNTH_CPT" : "ICD10CM"), (list) => {
    const ci = list.find((x) => x.code === sg.code && x.system === sg.system);
    if (!ci) { setMessage({ tone: "error", text: `${sg.code} is not in the loaded code set for this date.` }); return; }
    add(ci, `${sg.section}: ${sg.evidence}`);
    setMessage({ tone: "ok", text: `${sg.code} added. Check its sequence and evidence, then validate.` });
  });
  const move = (i: number, d: -1 | 1) => edit((ls) => { const j = i + d; if (j < 0 || j >= ls.length) return ls; const n = [...ls]; [n[i], n[j]] = [n[j], n[i]]; setSelected(j); return n; });
  const remove = (i: number) => { edit((ls) => ls.filter((_, x) => x !== i)); setSelected(null); };
  const setPrimary = (i: number) => edit((ls) => ls.map((l, x) => ({ ...l, primary: x === i })));
  const update = (i: number, patch: Partial<CodeLine>) => edit((ls) => ls.map((l, x) => (x === i ? { ...l, ...patch } : l)));

  const alertsFor = (code: string) => (alerts ?? []).filter((a) => a.code === code);
  const errorCount = (alerts ?? []).filter((a) => a.severity === "error").length;
  const warnCount = (alerts ?? []).filter((a) => a.severity === "warning").length;

  // Resizable panels
  const dragging = useRef<null | 0 | 1>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (dragging.current === null || !gridRef.current) return;
      const r = gridRef.current.getBoundingClientRect();
      const pct = ((e.clientX - r.left) / r.width) * 100;
      setWidths(([a, b]) => dragging.current === 0 ? [Math.min(60, Math.max(20, pct)), b] : [a, Math.min(55, Math.max(22, pct - a))]);
    };
    const up = () => { dragging.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", up); };
  }, []);
  const startDrag = (i: 0 | 1) => (e: React.PointerEvent) => { e.preventDefault(); dragging.current = i; document.body.style.userSelect = "none"; };

  const c = data.case, a = data.allocation;
  const canHold = !readOnly && a.status === "in_progress";
  const canResume = data.isMine && (a.status === "on_hold" || a.status === "query_raised");

  return (
    <div className={`${focus ? "fixed inset-0 z-50 bg-bg p-3" : ""} flex flex-col h-[calc(100dvh-7.5rem)] ${focus ? "h-dvh" : ""} min-h-[560px]`}>
      {/* Header */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-2">
        <a href={api.worklistHref} className={btn} aria-label="Return to worklist"><ChevronLeft size={14} />Worklist</a>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-tight flex items-center gap-2 flex-wrap">
            <span className="font-mono">{c.code}</span><span className="text-muted font-normal">·</span>{c.patient}
            <span className={`inline-flex items-center rounded-full border px-2 py-px text-[11px] font-medium ${STATUS_TONE[a.status] ?? ""}`}>{label(a.status)}</span>
            <span className="inline-flex rounded-full bg-subtle px-2 py-px text-[11px] text-muted">{c.difficulty}</span>
          </p>
          <p className="text-xs text-muted">{c.age} y, {c.sex} · {c.encounterType} · POS {c.pos} · DOS {c.date} · {a.projectCode} {a.projectName} · {a.aiMode.charAt(0).toUpperCase() + a.aiMode.slice(1)} mode</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {readOnly && <span className="text-xs text-muted mr-1">Read only</span>}
          <button className={btn} onClick={save} disabled={readOnly || !!busy} title="Save draft (Ctrl+S)">{busy === "save" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}Save draft</button>
          <button className={btn} onClick={validate} disabled={readOnly || !!busy} title="Validate (Ctrl+Enter)">{busy === "validate" ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}Validate</button>
          <button className={btn} onClick={() => setDialog("hold")} disabled={!canHold || !!busy}><PauseCircle size={14} />Hold</button>
          <button className={btn} onClick={() => setDialog("query")} disabled={!canHold || !!busy}><MessageSquareText size={14} />Raise query</button>
          {canResume && <button className={btn} onClick={() => run("resume", () => api.resume(), () => { void refresh(); })} disabled={!!busy}><PlayCircle size={14} />Resume</button>}
          <button className={`${btnBase} bg-navy text-white border-navy hover:bg-navy-800 dark:bg-teal dark:text-navy-900 dark:border-teal`} onClick={() => setDialog("submit")} disabled={readOnly || !!busy || lines.length === 0}>{busy === "submit" ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}Submit</button>
          <button className={btn} onClick={() => setFocus((f) => !f)} aria-label={focus ? "Exit focus mode" : "Focus mode"} title="Distraction-free mode">{focus ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
        </div>
      </div>
      <div className="flex items-center gap-3 pb-2 text-xs">
        <span className="rounded-full bg-warning/10 text-warning-ink px-2 py-0.5 font-medium">Fictional medical record — educational use only.</span>
        {dirty && <span className="text-muted">Unsaved changes</span>}
        {message && <span role="status" className={message.tone === "ok" ? "text-success-ink" : "text-error-ink"}>{message.text}</span>}
      </div>

      {/* Panels */}
      <div ref={gridRef} className="flex-1 min-h-0 grid gap-0 rounded-xl border border-line bg-panel shadow-card overflow-hidden"
        style={{ gridTemplateColumns: `${widths[0]}% 6px ${widths[1]}% 6px minmax(0,1fr)` }}>
        <DocumentsPanel data={data} q={find} setQ={setFind} />
        <div role="separator" aria-orientation="vertical" aria-label="Resize documents panel" onPointerDown={startDrag(0)} className="cursor-col-resize bg-line/70 hover:bg-iris/40" />
        {/* Centre */}
        <section className="flex flex-col min-h-0" aria-label="Selected codes">
          <header className="h-10 shrink-0 flex items-center justify-between px-3 border-b border-line">
            <h2 className="text-[13px] font-semibold">Selected codes <span className="text-muted font-normal tabular">{lines.length}</span></h2>
            <span className="text-[11px] text-muted">Alt+↑/↓ reorders</span>
          </header>
          <div className="flex-1 overflow-y-auto">
            {lines.length === 0 ? (
              <div className="p-6 text-center text-muted text-xs">No codes yet. Search on the right (press /) and add diagnoses and procedures. The first code you add becomes primary.</div>
            ) : (
              <ol className="divide-y divide-line">
                {lines.map((l, i) => {
                  const ci = info[k(l)];
                  const la = alertsFor(l.code);
                  const worst = la.find((x) => x.severity === "error") ? "error" : la.find((x) => x.severity === "warning") ? "warning" : null;
                  return (
                    <li key={k(l)} onClick={() => setSelected(i)} className={`px-3 py-2.5 border-l-2 fade-in ${selected === i ? "bg-iris/[0.05] border-iris" : "border-transparent hover:bg-subtle/50"}`}>
                      <div className="flex items-start gap-2">
                        <span className="tabular text-xs text-muted w-4 pt-0.5">{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-semibold text-[13.5px]">{l.code}</span>
                            <span className={`text-[10px] rounded border px-1 ${l.system === "ICD10CM" ? "border-teal/40 text-accent" : "border-royal/40 text-royal dark:text-royal-bright"}`}>{l.system === "ICD10CM" ? "Dx" : "Proc (synthetic)"}</span>
                            {l.primary && <span className="text-[10px] rounded bg-navy text-white px-1 dark:bg-teal dark:text-navy-900">Primary</span>}
                            {worst === "error" && <XCircle size={14} className="text-error-ink" aria-label="Has errors" />}
                            {worst === "warning" && <AlertTriangle size={14} className="text-warning-ink" aria-label="Has warnings" />}
                          </div>
                          <p className="text-xs text-muted mt-0.5">{ci?.desc ?? "Description loads after validation"}</p>
                          {!readOnly && selected === i && (
                            <div className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 gap-y-1.5 items-center text-xs">
                              {l.system === "SYNTH_CPT" && <>
                                <label htmlFor={`mod-${i}`} className="text-muted">Modifiers</label>
                                <input id={`mod-${i}`} value={l.modifiers.join(" ")} placeholder="e.g. RT" onChange={(e) => update(i, { modifiers: e.target.value.toUpperCase().split(/[\s,]+/).filter(Boolean).slice(0, 4) })} className="h-7 rounded border border-line bg-panel px-2 w-32" />
                                <label htmlFor={`units-${i}`} className="text-muted">Units</label>
                                <input id={`units-${i}`} type="number" min={1} max={99} value={l.units} onChange={(e) => update(i, { units: Math.max(1, Number(e.target.value) || 1) })} className="h-7 rounded border border-line bg-panel px-2 w-20" />
                              </>}
                              <label htmlFor={`ev-${i}`} className="text-muted">Evidence</label>
                              <input id={`ev-${i}`} value={l.evidence} placeholder="Where the documentation supports this code" onChange={(e) => update(i, { evidence: e.target.value.slice(0, 500) })} className="h-7 rounded border border-line bg-panel px-2" />
                            </div>
                          )}
                          {readOnly && l.modifiers.length > 0 && <p className="text-xs mt-0.5">Modifiers: {l.modifiers.join(", ")}</p>}
                          {readOnly && l.evidence && <p className="text-xs mt-0.5 text-muted">Evidence: {l.evidence}</p>}
                        </div>
                        {!readOnly && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <IconBtn label="Make primary" onClick={() => setPrimary(i)} active={l.primary}><Star size={13} /></IconBtn>
                            <IconBtn label="Move up" onClick={() => move(i, -1)}><ArrowUp size={13} /></IconBtn>
                            <IconBtn label="Move down" onClick={() => move(i, 1)}><ArrowDown size={13} /></IconBtn>
                            <IconBtn label="Remove" onClick={() => remove(i)}><Trash2 size={13} /></IconBtn>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          <div className="shrink-0 border-t border-line p-3">
            <label htmlFor="coder-notes" className="text-xs font-medium">Coding notes</label>
            <textarea id="coder-notes" value={notes} readOnly={readOnly} onChange={(e) => { setNotes(e.target.value); setDirty(true); }} rows={2} placeholder="Notes for the auditor (optional)"
              className="mt-1 w-full rounded-md border border-line bg-panel px-2 py-1.5 text-xs" />
          </div>
        </section>
        <div role="separator" aria-orientation="vertical" aria-label="Resize codes panel" onPointerDown={startDrag(1)} className="cursor-col-resize bg-line/70 hover:bg-iris/40" />
        {/* Right */}
        <section className="flex flex-col min-h-0" aria-label="Encoder and validation">
          <div role="tablist" className="h-10 shrink-0 flex items-center gap-1 px-2 border-b border-line overflow-x-auto">
            {([...(aiOn ? [["ai", "AI suggestions"]] : []), ["search", "Code search"], ["validation", `Validation${alerts ? ` (${errorCount}/${warnCount})` : ""}`], ...(score ? [["result", "Result"]] : []), ["history", "History"]] as [typeof rightTab, string][]).map(([t, lbl]) => (
              <button key={t} role="tab" aria-selected={rightTab === t} onClick={() => setRightTab(t)} className={`h-7 px-2.5 rounded-md text-[12.5px] font-medium whitespace-nowrap inline-flex items-center gap-1 ${rightTab === t ? "bg-subtle text-ink ring-1 ring-line" : "text-muted hover:text-ink"}`}>{t === "ai" && <Sparkles size={12} className="text-accent" />}{lbl}</button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto">
            {!aiOn && rightTab === "search" && <p className="mx-3 mt-3 rounded-md bg-subtle px-2 py-1.5 text-[11px] text-muted">AI suggestions are switched off in Assessment mode.</p>}
            {rightTab === "ai" && aiOn && <AiPanel mode={a.aiMode} result={ai} busy={busy} readOnly={readOnly} selectedKeys={new Set(lines.map(k))} dismissed={dismissed}
              onLoad={loadSuggestions} onAccept={accept} onDismiss={(sg) => setDismissed((d) => new Set(d).add(k(sg)))} onShow={(sg) => setFind(sg.evidence)} />}
            {rightTab === "search" && <SearchPanel api={api} inputRef={searchRef} onAdd={add} readOnly={readOnly} selectedKeys={new Set(lines.map(k))} />}
            {rightTab === "validation" && <ValidationPanel alerts={alerts} />}
            {rightTab === "result" && score && <ResultPanel score={score} />}
            {rightTab === "history" && <HistoryPanel data={data} />}
          </div>
        </section>
      </div>

      {dialog === "hold" && <TextDialog title="Put case on hold" label="Reason" minLength={3} onClose={() => setDialog(null)}
        onSubmit={(t) => run("hold", () => api.hold(t), () => { setDialog(null); void refresh(); })} />}
      {dialog === "query" && <QueryDialog hint={c.hasQueryOpportunity} onClose={() => setDialog(null)}
        onSubmit={(type, q) => run("query", () => api.query(type, q), () => { setDialog(null); setMessage({ tone: "ok", text: "Query recorded. The case is waiting on the (simulated) provider." }); void refresh(); })} />}
      {dialog === "submit" && (
        <Modal title="Submit for audit?" onClose={() => setDialog(null)}>
          <p className="text-sm">The case runs through validation first. If there are no errors it is submitted, and you will see a preliminary result compared with the reference answer. You cannot edit it afterwards unless it is returned for rework.</p>
          <div className="mt-4 flex justify-end gap-2">
            <button className={btn} onClick={() => setDialog(null)}>Cancel</button>
            <button className={`${btnBase} bg-navy text-white border-navy dark:bg-teal dark:text-navy-900`} onClick={() => { setDialog(null); submit(); }}>Validate and submit</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children, active }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={(e) => { e.stopPropagation(); onClick(); }} className={`h-7 w-7 grid place-items-center rounded hover:bg-subtle ${active ? "text-accent" : "text-muted"}`}>{children}</button>;
}

function DocumentsPanel({ data, q, setQ }: { data: WorkspaceCase; q: string; setQ: (q: string) => void }) {
  const [doc, setDoc] = useState(0);
  const articleRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (q.length <= 20) return;
    setTimeout(() => {
      const art = articleRef.current, m = art?.querySelector("mark") as HTMLElement | null;
      if (art && m) art.scrollTo({ top: Math.max(0, m.getBoundingClientRect().top - art.getBoundingClientRect().top + art.scrollTop - art.clientHeight / 3), behavior: "smooth" });
    }, 0);
  }, [q]);
  const d = data.documents[doc];
  const re = useMemo(() => (q.trim().length >= 2 ? new RegExp(`(${q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi") : null), [q]);
  const hits = useMemo(() => (re && d ? d.sections.reduce((n, s) => n + (s.text.match(re)?.length ?? 0) + (s.heading.match(re)?.length ?? 0), 0) : 0), [re, d]);
  const hl = (t: string) => (re ? t.split(re).map((p, i) => (i % 2 ? <mark key={i} className="bg-iris/15 text-ink rounded px-0.5 ring-1 ring-iris/25">{p}</mark> : p)) : t);
  return (
    <section className="flex flex-col min-h-0" aria-label="Patient documentation">
      <header className="shrink-0 border-b border-line">
        <div className="h-10 flex items-center gap-2 px-3">
          <h2 className="text-[13px] font-semibold">Doctor&apos;s note</h2>
          <div className="ml-auto flex items-center gap-1 h-7 rounded border border-line px-2 bg-bg">
            <Search size={12} className="text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find in note" aria-label="Find in document" className="w-28 bg-transparent outline-none text-xs" />
            {re && <span className="text-[10px] text-muted tabular">{hits}</span>}
          </div>
        </div>
        <div className="px-3 pb-2 text-[11px] text-muted grid grid-cols-2 gap-x-3">
          <span>Patient ID {data.case.patientId}</span><span>Provider: {data.case.provider}</span>
        </div>
        {data.documents.length > 1 && (
          <div className="flex gap-1 px-2 pb-2">{data.documents.map((x, i) => <button key={x.id} onClick={() => setDoc(i)} className={`h-7 px-2 rounded text-xs ${i === doc ? "bg-subtle" : "text-muted"}`}>{x.title}</button>)}</div>
        )}
      </header>
      <article ref={articleRef} className="flex-1 overflow-y-auto px-5 py-4 text-[13.5px] leading-relaxed">
        {d && <>
          <p className="text-[11px] text-warning-ink font-medium mb-2">Fictional medical record — educational use only.</p>
          <h3 className="font-semibold">{d.title}</h3>
          <p className="text-xs text-muted mb-3">{d.date}</p>
          {d.sections.map((s) => (
            <div key={s.heading} className="mb-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted mb-0.5">{hl(s.heading)}</h4>
              <p className="whitespace-pre-line">{hl(s.text)}</p>
            </div>
          ))}
        </>}
      </article>
    </section>
  );
}

function SearchPanel({ api, inputRef, onAdd, readOnly, selectedKeys }: { api: WorkspaceApi; inputRef: React.RefObject<HTMLInputElement | null>; onAdd: (c: CodeInfo) => void; readOnly: boolean; selectedKeys: Set<string> }) {
  const [q, setQ] = useState("");
  const [sys, setSys] = useState<"all" | "ICD10CM" | "SYNTH_CPT">("all");
  const [res, setRes] = useState<CodeInfo[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const t = q.trim();
    if (!t) { setRes(null); setErr(null); return; }
    let live = true;
    const h = setTimeout(async () => {
      setLoading(true);
      const r = await api.search(t, sys).catch(() => ({ ok: false as const, error: "Search failed." }));
      if (!live) return;
      setLoading(false);
      if (r.ok) { setRes(r.data); setErr(null); } else setErr(r.error);
    }, 200);
    return () => { live = false; clearTimeout(h); };
  }, [q, sys, api]);
  return (
    <div className="p-3 space-y-2">
      <div className="flex gap-2">
        <div className="flex-1 flex items-center gap-1.5 h-8 rounded-md border border-line bg-bg px-2">
          {loading ? <Loader2 size={14} className="animate-spin text-muted" /> : <Search size={14} className="text-muted" />}
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Term, synonym or code (e.g. CKD, E11, lap chole)" aria-label="Search codes" className="flex-1 bg-transparent outline-none text-xs" />
        </div>
        <select value={sys} onChange={(e) => setSys(e.target.value as typeof sys)} aria-label="Code set" className="h-8 rounded-md border border-line bg-panel px-1.5 text-xs">
          <option value="all">All</option><option value="ICD10CM">ICD-10-CM</option><option value="SYNTH_CPT">Procedures (synthetic)</option>
        </select>
      </div>
      <p className="text-[11px] text-muted">Searching the ICD-10-CM <b>demo subset</b> (about 80 codes) and synthetic procedure identifiers. Synthetic identifiers are not CPT codes.</p>
      {err && <p className="text-xs text-error-ink">{err}</p>}
      {res && res.length === 0 && <p className="text-xs text-muted py-4 text-center">No matches in the loaded reference data.</p>}
      <ul className="divide-y divide-line">
        {res?.map((c) => {
          const already = selectedKeys.has(`${c.system}:${c.code}`);
          return (
            <li key={`${c.system}:${c.code}`} className="py-2">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <p className="flex items-center gap-1.5 flex-wrap"><span className="font-mono font-semibold text-xs">{c.code}</span>
                    {!c.billable && <span className="text-[10px] rounded border border-warning/40 text-warning-ink px-1">heading, not billable</span>}
                    {c.notes.length > 0 && <button onClick={() => setOpen(open === c.code ? null : c.code)} className="text-[10px] rounded border border-line px-1 text-muted hover:text-ink">{c.notes.length} note{c.notes.length > 1 ? "s" : ""}</button>}
                  </p>
                  <p className="text-xs">{c.desc}</p>
                  <p className="text-[10px] text-muted">{c.release.source} · {c.release.version} · effective {c.release.effective}</p>
                  {open === c.code && <ul className="mt-1 space-y-1">{c.notes.map((n, i) => <li key={i} className="text-[11px] rounded bg-subtle px-2 py-1"><b className="uppercase text-[10px] tracking-wide">{label(n.type)}</b> {n.text}</li>)}</ul>}
                </div>
                <button disabled={readOnly || already} onClick={() => onAdd(c)} className={`${btn} h-7 px-2`} aria-label={`Add ${c.code}`}>{already ? <CheckCircle2 size={13} /> : <Plus size={13} />}{already ? "Added" : "Add"}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function AiPanel({ mode, result, busy, readOnly, selectedKeys, dismissed, onLoad, onAccept, onDismiss, onShow }: {
  mode: string; result: SuggestResult | null; busy: string | null; readOnly: boolean; selectedKeys: Set<string>; dismissed: Set<string>;
  onLoad: () => void; onAccept: (s: Suggestion) => void; onDismiss: (s: Suggestion) => void; onShow: (s: Suggestion) => void;
}) {
  const visible = result?.suggestions.filter((s) => !dismissed.has(k(s))) ?? [];
  return (
    <div className="p-3 space-y-3">
      <div className="rounded-md border border-teal/40 bg-teal/5 p-3 text-xs space-y-1">
        <p className="font-semibold flex items-center gap-1.5"><Sparkles size={13} className="text-accent" />AI coding suggestions
          <span className="ml-auto text-[10px] rounded border border-line px-1 font-normal text-muted">{mode === "practice" ? "Practice mode: max 3 hints" : "Learning mode"}</span></p>
        <p className="text-muted">Educational only. You decide: nothing is added until you press <b>Accept</b>, and every accepted code still needs your review and validation.</p>
        <p className="text-muted">This version reads the note with simple keyword rules. Full AI suggestions (language model) come in Phase 7.</p>
      </div>
      <button className={`${btnBase} w-full justify-center h-9 bg-navy text-white border-navy hover:bg-navy-800 dark:bg-teal dark:text-navy-900 dark:border-teal`} onClick={onLoad} disabled={!!busy}>
        {busy === "ai" ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}{result ? "Read the note again" : "Read the note and suggest codes"}
      </button>
      {result && visible.length === 0 && <p className="text-xs text-muted text-center py-2">No further suggestions. Use Code search for anything else.</p>}
      <ul className="space-y-2">
        {visible.map((s) => {
          const added = selectedKeys.has(k(s));
          return (
            <li key={k(s)} className="rounded-md border border-line p-2 text-xs">
              <p className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono font-semibold">{s.code}</span>
                <span className={`text-[10px] rounded border px-1 ${s.confidence === "strong" ? "border-success/40 text-success-ink" : "border-warning/40 text-warning-ink"}`}>{s.confidence === "strong" ? "Strong match" : "Possible match"}</span>
                {s.system === "SYNTH_CPT" && <span className="text-[10px] rounded border border-royal/40 text-royal dark:text-royal-bright px-1">synthetic</span>}
              </p>
              <p>{s.desc}</p>
              <blockquote className="mt-1 border-l-2 border-teal pl-2 text-muted"><span className="text-[10px] uppercase tracking-wide">{s.section}</span><br />&ldquo;{s.evidence}&rdquo;</blockquote>
              <p className="mt-1 text-[11px] text-muted">{s.reason}</p>
              <div className="mt-1.5 flex gap-1.5">
                <button className={`${btn} h-7`} disabled={readOnly || added || !!busy} onClick={() => onAccept(s)}>{added ? <CheckCircle2 size={13} /> : <Plus size={13} />}{added ? "Accepted" : "Accept"}</button>
                <button className={`${btn} h-7`} onClick={() => onShow(s)}><Search size={13} />Show in note</button>
                <button className={`${btn} h-7`} onClick={() => onDismiss(s)} disabled={added}>Dismiss</button>
              </div>
            </li>
          );
        })}
      </ul>
      {result && <ul className="space-y-1 text-[11px] text-muted list-disc pl-4">{result.notes.map((n, i) => <li key={i}>{n}</li>)}{result.limitedTo && <li>More matches exist; practice mode hides them.</li>}</ul>}
    </div>
  );
}

function ValidationPanel({ alerts }: { alerts: Alert[] | null }) {
  if (!alerts) return <p className="p-4 text-xs text-muted">Press Validate (Ctrl+Enter) to check the selected codes against the reference data, tabular instructions and coding guidelines.</p>;
  const icon = { error: <XCircle size={14} className="text-error-ink shrink-0" />, warning: <AlertTriangle size={14} className="text-warning-ink shrink-0" />, info: <Info size={14} className="text-royal shrink-0" /> };
  return (
    <ul className="p-3 space-y-2">
      {alerts.map((a, i) => (
        <li key={i} className="flex gap-2 rounded-md border border-line p-2 text-xs">
          {icon[a.severity]}
          <div><p>{a.code && <b className="font-mono mr-1">{a.code}</b>}{a.message}</p>{a.reference && <p className="text-[10px] text-muted mt-0.5">Source: {a.reference}</p>}</div>
        </li>
      ))}
      <li className="text-[10px] text-muted">Errors block submission. Warnings need your judgement against the documentation.</li>
    </ul>
  );
}

function ResultPanel({ score }: { score: ScoreResult }) {
  const tone = score.accuracyPct >= 95 ? "text-success-ink" : score.accuracyPct >= 70 ? "text-warning-ink" : "text-error-ink";
  const txt: Record<string, [string, string]> = {
    correct: ["Correct", "text-success-ink"], missing: ["Missed", "text-error-ink"], not_supported: ["Not in reference answer", "text-error-ink"], modifier_mismatch: ["Modifier differs", "text-warning-ink"],
  };
  return (
    <div className="p-3 space-y-3">
      <div className="rounded-md border border-line p-3">
        <p className="text-[11px] uppercase tracking-wide text-muted">Preliminary code-level accuracy</p>
        <p className={`text-3xl font-semibold tabular ${tone}`}>{score.accuracyPct}%</p>
        <p className="text-xs text-muted">{score.correct} of {score.expected} expected codes correct, {score.submitted} submitted. Primary code {score.primaryCorrect ? "correct" : "not correct"}.{score.usedAlternative ? " Matched an accepted alternative answer." : ""}</p>
      </div>
      <ul className="space-y-2">
        {score.items.map((it) => (
          <li key={`${it.system}:${it.code}`} className="rounded-md border border-line p-2 text-xs">
            <p className="flex items-center gap-2"><span className="font-mono font-semibold">{it.code}</span><span className={`font-medium ${txt[it.status][1]}`}>{txt[it.status][0]}</span></p>
            {it.status === "modifier_mismatch" && <p className="text-muted">You used {it.submittedModifiers?.join(", ") || "none"}; expected {it.expectedModifiers?.join(", ") || "none"}.</p>}
            {it.rationale && <p className="mt-0.5">{it.rationale}</p>}
            {it.evidence && <p className="text-[10px] text-muted mt-0.5">Evidence: {it.evidence}</p>}
            {it.status === "not_supported" && <p className="text-muted mt-0.5">Not part of the reference answer. An auditor decides whether the documentation supports it.</p>}
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-muted flex gap-1"><CircleHelp size={12} className="shrink-0" />This is an automatic comparison with a draft reference answer, not a quality audit. Accuracy = correct codes ÷ (expected codes + extra codes).</p>
    </div>
  );
}

function HistoryPanel({ data }: { data: WorkspaceCase }) {
  return (
    <div className="p-3 space-y-3 text-xs">
      <div>
        <p className="font-semibold mb-1">Status history</p>
        <ol className="space-y-1">{data.history.map((h, i) => <li key={i} className="flex gap-2"><span className="tabular text-muted w-36 shrink-0">{new Date(h.at).toLocaleString()}</span><span className="font-medium">{label(h.status)}</span><span className="text-muted">{h.by ?? ""}</span></li>)}</ol>
      </div>
      <div>
        <p className="font-semibold mb-1">Provider queries</p>
        {data.queries.length === 0 ? <p className="text-muted">None.</p> : <ul className="space-y-1">{data.queries.map((q) => <li key={q.id} className="rounded border border-line p-2"><p className="text-muted">{label(q.type)} · {q.status}</p><p>{q.question}</p></li>)}</ul>}
      </div>
      <p className="text-muted">Attempt {data.attempt || 1} · Time on case {Math.round(data.allocation.timeSpentSec / 60)} min</p>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-[2px] grid place-items-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-[460px] max-w-full rounded-xl border border-line bg-panel p-5 shadow-pop fade-in" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-semibold mb-2">{title}</h2>{children}
      </div>
    </div>
  );
}

function TextDialog({ title, label: lbl, minLength, onClose, onSubmit }: { title: string; label: string; minLength: number; onClose: () => void; onSubmit: (t: string) => void }) {
  const [t, setT] = useState("");
  return (
    <Modal title={title} onClose={onClose}>
      <label className="text-xs font-medium" htmlFor="dlg-text">{lbl}</label>
      <textarea id="dlg-text" autoFocus value={t} onChange={(e) => setT(e.target.value)} rows={3} className="mt-1 w-full rounded-md border border-line bg-panel px-2 py-1.5 text-sm" />
      <div className="mt-3 flex justify-end gap-2"><button className={btn} onClick={onClose}>Cancel</button><button className={`${btnBase} bg-navy text-white border-navy dark:bg-teal dark:text-navy-900`} disabled={t.trim().length < minLength} onClick={() => onSubmit(t.trim())}>Confirm</button></div>
    </Modal>
  );
}

const QUERY_TYPES: [string, string][] = [["clarification", "Clarification"], ["conflicting", "Conflicting documentation"], ["specificity", "Specificity"], ["clinical_validation", "Clinical validation"], ["meat_support", "MEAT / support for diagnosis"]];
function QueryDialog({ onClose, onSubmit, hint }: { onClose: () => void; onSubmit: (type: string, q: string) => void; hint: boolean }) {
  const [type, setType] = useState("clarification");
  const [q, setQ] = useState("");
  const leading = /\b(please (add|document|confirm that)|should (be|you)|can you add|upgrade)\b/i.test(q);
  return (
    <Modal title="Raise a provider query (simulated)" onClose={onClose}>
      <p className="text-xs text-muted mb-2">Write a non-leading question: present the clinical facts and offer reasonable options, including "other" and "unable to determine". Do not suggest a diagnosis for reimbursement.</p>
      <label className="text-xs font-medium" htmlFor="q-type">Query type</label>
      <select id="q-type" value={type} onChange={(e) => setType(e.target.value)} className="mt-1 mb-2 w-full h-8 rounded-md border border-line bg-panel px-2 text-sm">{QUERY_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <label className="text-xs font-medium" htmlFor="q-text">Question to the provider</label>
      <textarea id="q-text" value={q} onChange={(e) => setQ(e.target.value)} rows={4} className="mt-1 w-full rounded-md border border-line bg-panel px-2 py-1.5 text-sm" />
      {leading && <p className="text-xs text-warning-ink mt-1">This wording may be leading. Rephrase as an open question with options.</p>}
      {hint && <p className="text-[11px] text-muted mt-1">Tip: this record was written with a query opportunity.</p>}
      <div className="mt-3 flex justify-end gap-2"><button className={btn} onClick={onClose}>Cancel</button><button className={`${btnBase} bg-navy text-white border-navy dark:bg-teal dark:text-navy-900`} disabled={q.trim().length < 15} onClick={() => onSubmit(type, q.trim())}>Send query</button></div>
    </Modal>
  );
}
