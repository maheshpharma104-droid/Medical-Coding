"use client";
/* Code lookup (encoder). Searches the loaded, validated code sets for a date of service and shows
 * one code's hierarchy, instructional notes (including those inherited from parent codes), child
 * codes, synonyms and release provenance. No CPT content: procedures are synthetic identifiers. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, CornerDownLeft, Loader2, Search } from "lucide-react";
import type { CodeInfo } from "@/lib/coding/types";
import type { CodeDetail } from "@/lib/services/workspace";
import type { ApiResult } from "@/components/workspace/workspace";

type Sys = "all" | "ICD10CM" | "SYNTH_CPT";
export interface EncoderApi {
  search(q: string, system: Sys, onDate: string): Promise<ApiResult<CodeInfo[]>>;
  detail(system: string, code: string, onDate: string): Promise<ApiResult<CodeDetail | null>>;
}

const EXAMPLES = ["CKD stage 3b", "type 2 diabetes kidney", "morbid obesity", "ankle sprain", "lap chole", "E11", "chest pain"];
const NOTE_STYLE: Record<string, [string, string]> = {
  excludes1: ["Excludes1", "bg-error/10 text-error-ink"],
  excludes2: ["Excludes2", "bg-warning/10 text-warning-ink"],
  use_additional: ["Use additional code", "bg-iris/10 text-accent"],
  code_first: ["Code first", "bg-iris/10 text-accent"],
  code_also: ["Code also", "bg-royal/10 text-royal dark:text-royal-bright"],
  seventh_character: ["7th character", "bg-subtle text-ink"],
  other: ["Note", "bg-subtle text-muted"],
};

export function CodeLookup({ api, coverage, defaultDate }: { api: EncoderApi; coverage: { from: string | null; to: string | null }; defaultDate: string }) {
  const [q, setQ] = useState("");
  const [sys, setSys] = useState<Sys>("all");
  const [date, setDate] = useState(defaultDate);
  const [res, setRes] = useState<CodeInfo[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState(0);
  const [detail, setDetail] = useState<CodeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    const t = q.trim();
    if (!t) { setRes(null); setErr(null); setDetail(null); return; }
    let live = true;
    const h = setTimeout(async () => {
      setLoading(true);
      const r = await api.search(t, sys, date).catch(() => ({ ok: false as const, error: "Search failed." }));
      if (!live) return;
      setLoading(false);
      if (r.ok) { setRes(r.data); setErr(null); setSel(0); } else setErr(r.error);
    }, 160);
    return () => { live = false; clearTimeout(h); };
  }, [q, sys, date, api]);

  const open = useCallback(async (system: string, code: string) => {
    setDetailLoading(true);
    const r = await api.detail(system, code, date).catch(() => ({ ok: false as const, error: "Lookup failed." }));
    setDetailLoading(false);
    if (r.ok) setDetail(r.data); else setErr(r.error);
  }, [api, date]);

  useEffect(() => { const c = res?.[sel]; if (c) void open(c.system, c.code); else setDetail(null); }, [res, sel, open]);
  useEffect(() => { listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" }); }, [sel]);

  const onKey = (e: React.KeyboardEvent) => {
    if (!res?.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((i) => Math.min(res.length - 1, i + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel((i) => Math.max(0, i - 1)); }
  };
  const outside = coverage.from && coverage.to && (date < coverage.from || date > coverage.to);

  return (
    <div className="max-w-[1200px] mx-auto space-y-4">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Code lookup</h1>
          <p className="text-muted mt-0.5">Search diagnoses and procedures by words, abbreviations or code. Use ↑ ↓ to move through results.</p>
        </div>
        <label className="flex items-center gap-2 text-[13px] text-muted">Date of service
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-8 rounded-md border border-line bg-panel px-2 text-ink" />
        </label>
      </div>

      <div className="rounded-xl border border-line bg-panel shadow-card">
        <div className="flex items-center gap-3 px-4 h-14 border-b border-line">
          {loading ? <Loader2 size={18} className="animate-spin text-muted" /> : <Search size={18} className="text-muted" />}
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="e.g. chronic kidney disease 3b, T2DM, lap chole, E11.22"
            aria-label="Search codes" className="flex-1 bg-transparent text-base outline-none placeholder:text-muted/70" style={{ boxShadow: "none" }} />
          <div role="radiogroup" aria-label="Code set" className="flex rounded-lg bg-subtle p-0.5 text-[12.5px]">
            {([["all", "All"], ["ICD10CM", "ICD-10-CM"], ["SYNTH_CPT", "Procedures"]] as [Sys, string][]).map(([v, l]) => (
              <button key={v} role="radio" aria-checked={sys === v} onClick={() => setSys(v)} className={`h-7 px-2.5 rounded-md ${sys === v ? "bg-panel shadow-card text-ink font-medium" : "text-muted hover:text-ink"}`}>{l}</button>
            ))}
          </div>
        </div>
        <p className="px-4 py-2 text-[12px] text-muted bg-subtle/50 border-b border-line">
          Loaded now: an ICD-10-CM <b className="text-ink font-medium">demo subset</b> (about 80 codes{coverage.from ? `, valid ${coverage.from} to ${coverage.to}` : ""}) and synthetic procedure IDs (SYN-…), which are not CPT® codes. The full official code sets arrive in Phase 3.
          {outside && <span className="text-warning-ink"> No loaded release covers this date of service.</span>}
        </p>

        {!res && !err && (
          <div className="p-6">
            <p className="text-[13px] text-muted mb-2">Try one of these</p>
            <div className="flex flex-wrap gap-2">{EXAMPLES.map((x) => <button key={x} onClick={() => setQ(x)} className="h-8 px-3 rounded-full border border-line text-[13px] hover:border-iris/50 hover:text-accent">{x}</button>)}</div>
          </div>
        )}
        {err && <p className="p-4 text-error-ink text-sm">{err}</p>}
        {res && res.length === 0 && <p className="p-8 text-center text-muted">No codes match “{q}” in the loaded reference data for {date}.</p>}

        {res && res.length > 0 && (
          <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-h-[420px]">
            <ul ref={listRef} role="listbox" aria-label="Results" className="border-r border-line max-h-[62vh] overflow-y-auto py-1">
              {res.map((c, i) => (
                <li key={`${c.system}:${c.code}`} data-i={i}>
                  <button role="option" aria-selected={i === sel} onClick={() => setSel(i)}
                    className={`w-full text-left px-4 py-2.5 flex items-start gap-3 border-l-2 ${i === sel ? "bg-iris/[0.06] border-iris" : "border-transparent hover:bg-subtle/70"}`}>
                    <span className={`font-mono text-[13px] font-semibold w-[92px] shrink-0 ${c.billable ? "" : "text-muted"}`}>{c.code}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] leading-snug">{c.desc}</span>
                      <span className="block text-[11px] text-muted mt-0.5">{c.system === "ICD10CM" ? "ICD-10-CM diagnosis" : "Synthetic procedure ID"}{!c.billable && " · heading, not billable"}</span>
                    </span>
                    {i === sel && <CornerDownLeft size={13} className="text-muted mt-1" aria-hidden />}
                  </button>
                </li>
              ))}
            </ul>
            <div className="p-5 max-h-[62vh] overflow-y-auto" aria-live="polite">
              {detailLoading && !detail && <Loader2 size={16} className="animate-spin text-muted" />}
              {detail && <Detail d={detail} onOpen={(s, c) => { const i = res.findIndex((x) => x.code === c && x.system === s); if (i >= 0) setSel(i); else void open(s, c); }} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Detail({ d, onOpen }: { d: CodeDetail; onOpen: (system: string, code: string) => void }) {
  const c = d.code;
  const inherited = d.lineage.flatMap((p) => p.notes.map((n) => ({ ...n, from: p.code })));
  const notes = [...c.notes.map((n) => ({ ...n, from: null as string | null })), ...inherited];
  return (
    <div className="space-y-5 fade-in" key={`${c.system}:${c.code}`}>
      <div>
        {d.lineage.length > 0 && (
          <nav aria-label="Code hierarchy" className="flex flex-wrap items-center gap-1 text-[12px] text-muted mb-2">
            {d.lineage.map((p) => <span key={p.code} className="flex items-center gap-1"><button onClick={() => onOpen(p.system, p.code)} className="font-mono hover:text-accent">{p.code}</button><ChevronRight size={12} aria-hidden /></span>)}
            <span className="font-mono text-ink">{c.code}</span>
          </nav>
        )}
        <div className="flex items-baseline gap-3 flex-wrap">
          <h2 className="font-mono text-2xl font-semibold tracking-tight">{c.code}</h2>
          <span className={`text-[11px] font-medium rounded-full px-2 py-0.5 ${c.billable ? "bg-success/10 text-success-ink" : "bg-warning/10 text-warning-ink"}`}>{c.billable ? "Billable" : "Heading: not billable, choose a code below"}</span>
          {c.system === "SYNTH_CPT" && <span className="text-[11px] font-medium rounded-full px-2 py-0.5 bg-royal/10 text-royal dark:text-royal-bright">Synthetic, not CPT®</span>}
        </div>
        <p className="text-[15px] mt-1 leading-snug">{c.desc}</p>
      </div>

      {notes.length > 0 && (
        <section>
          <h3 className="text-[12px] font-semibold text-muted mb-2">Instructional notes</h3>
          <ul className="space-y-2">{notes.map((n, i) => {
            const [label, cls] = NOTE_STYLE[n.type] ?? NOTE_STYLE.other;
            return (
              <li key={i} className="rounded-lg border border-line p-3 text-[13px]">
                <p className="flex items-center gap-2 mb-1"><span className={`text-[11px] font-medium rounded-full px-2 py-px ${cls}`}>{label}</span>{n.from && <span className="text-[11px] text-muted">from <span className="font-mono">{n.from}</span></span>}</p>
                <p className="leading-snug">{n.text}</p>
                {n.refs.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1">{n.refs.map((r) => <button key={r} onClick={() => onOpen("ICD10CM", r)} className="font-mono text-[12px] rounded border border-line px-1.5 hover:border-iris/50 hover:text-accent">{r}</button>)}</p>}
              </li>
            );
          })}</ul>
        </section>
      )}

      {d.children.length > 0 && (
        <section>
          <h3 className="text-[12px] font-semibold text-muted mb-2">Codes under {c.code}</h3>
          <ul className="rounded-lg border border-line divide-y divide-line">{d.children.map((k) => (
            <li key={k.code}><button onClick={() => onOpen(k.system, k.code)} className="w-full text-left px-3 py-2 flex gap-3 hover:bg-subtle/70">
              <span className="font-mono text-[13px] font-semibold w-20 shrink-0">{k.code}</span><span className="text-[13px] flex-1">{k.desc}</span>{!k.billable && <span className="text-[11px] text-muted">heading</span>}
            </button></li>
          ))}</ul>
        </section>
      )}

      {d.synonyms.length > 0 && (
        <section>
          <h3 className="text-[12px] font-semibold text-muted mb-2">Also found by</h3>
          <p className="flex flex-wrap gap-1.5">{d.synonyms.map((s) => <span key={s} className="text-[12px] rounded-full bg-subtle px-2 py-0.5">{s}</span>)}</p>
        </section>
      )}

      <p className="text-[11px] text-muted border-t border-line pt-3">Source: {c.release.source} · {c.release.version} · effective {c.release.effective}{c.release.expires ? `, until ${c.release.expires}` : ""}{c.release.demo ? " · demo subset, verify against the official files" : ""}</p>
    </div>
  );
}
