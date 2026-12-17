"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import type { ShellModule } from "./app-shell";

interface Hit { type: "module" | "project" | "course"; title: string; subtitle: string; href: string }

export function CommandPalette({ open, onClose, modules }: { open: boolean; onClose: () => void; modules: ShellModule[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { setQ(""); setSel(0); setTimeout(() => inputRef.current?.focus(), 0); } }, [open]);

  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) {
      setHits(modules.map((m) => ({ type: "module", title: m.label, subtitle: m.status === "planned" ? `Planned, Phase ${m.phase}` : "Module", href: m.href })));
      setError(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(res.status === 429 ? "Too many searches. Wait a moment." : "Search failed.");
        const body = await res.json();
        setHits(body.results); setError(null); setSel(0);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally { setLoading(false); }
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, open, modules]);

  if (!open) return null;
  const go = (h?: Hit) => { if (!h) return; onClose(); router.push(h.href); };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex justify-center pt-[12vh]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Global search" className="w-[600px] max-w-[92vw] h-fit rounded-xl border border-line bg-panel shadow-pop fade-in overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 h-11 border-b border-line">
          {loading ? <Loader2 size={16} className="animate-spin text-muted" /> : <Search size={16} className="text-muted" />}
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search modules, projects and courses"
            aria-label="Search query" aria-controls="search-results"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, hits.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              else if (e.key === "Enter") go(hits[sel]);
            }}
            className="flex-1 bg-transparent outline-none" />
          <kbd className="text-[10px] rounded border border-line px-1 text-muted">Esc</kbd>
        </div>
        <ul id="search-results" role="listbox" className="max-h-[50vh] overflow-y-auto py-1">
          {error && <li className="px-3 py-2 text-error-ink text-xs">{error}</li>}
          {!error && hits.length === 0 && !loading && <li className="px-3 py-6 text-center text-muted text-xs">No results for “{q}”. For codes, use Code lookup (g e).</li>}
          {hits.map((h, i) => (
            <li key={h.type + h.href} role="option" aria-selected={i === sel}>
              <button onMouseEnter={() => setSel(i)} onClick={() => go(h)} className={`w-full text-left px-3 py-2 flex items-center gap-3 ${i === sel ? "bg-subtle" : ""}`}>
                <span className="text-[10px] uppercase tracking-wide w-14 text-muted">{h.type}</span>
                <span className="flex-1 min-w-0"><span className="block truncate">{h.title}</span><span className="block truncate text-xs text-muted">{h.subtitle}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
