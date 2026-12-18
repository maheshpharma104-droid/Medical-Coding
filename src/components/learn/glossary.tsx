"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Layers, List, RotateCcw, Search, Shuffle } from "lucide-react";
import { GLOSSARY, GLOSSARY_GROUPS, type Term } from "@/content/glossary";

/** Searchable glossary with a flashcard mode (tap to flip, mark known). Progress stays on this page. */
export function Glossary() {
  const [mode, setMode] = useState<"list" | "cards">("list");
  const [group, setGroup] = useState<string>("All");
  const [q, setQ] = useState("");
  const list = useMemo(() => GLOSSARY.filter((t) => (group === "All" || t.group === group) && (!q.trim() || `${t.term} ${t.meaning}`.toLowerCase().includes(q.trim().toLowerCase()))), [group, q]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Mode" className="inline-flex rounded-full bg-subtle p-1">
          <button role="tab" aria-selected={mode === "list"} onClick={() => setMode("list")} className={`h-9 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 ${mode === "list" ? "bg-panel shadow-card" : "text-muted"}`}><List size={15} />Glossary</button>
          <button role="tab" aria-selected={mode === "cards"} onClick={() => setMode("cards")} className={`h-9 px-4 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 ${mode === "cards" ? "bg-panel shadow-card" : "text-muted"}`}><Layers size={15} />Flashcards</button>
        </div>
        <label className="ml-auto relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms" aria-label="Search terms" className="h-10 w-64 rounded-full border border-line bg-panel pl-9 pr-3 text-sm" /></label>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Topic">
        {["All", ...GLOSSARY_GROUPS].map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={`h-8 px-3 rounded-full text-xs font-semibold border ${group === g ? "bg-iris text-white border-iris" : "bg-panel border-line hover:bg-subtle"}`}>{g}</button>)}
      </div>
      {list.length === 0 ? <p className="text-muted">No terms match.</p> : mode === "list" ? (
        <dl className="grid md:grid-cols-2 gap-3">
          {list.map((t) => (
            <div key={t.term} className="rounded-2xl border border-line bg-panel shadow-card p-4">
              <dt className="font-bold">{t.term} <span className="ml-1 text-[11px] font-semibold text-muted">{t.group}</span></dt>
              <dd className="mt-1 text-sm leading-relaxed">{t.meaning}{t.example && <span className="block mt-1 text-muted">Example: {t.example}</span>}</dd>
            </div>
          ))}
        </dl>
      ) : <Flashcards key={`${group}|${q}`} terms={list} />}
    </div>
  );
}

function Flashcards({ terms }: { terms: Term[] }) {
  const [deck, setDeck] = useState(terms);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const t = deck[i];
  const go = (n: number) => { setFlipped(false); setI((n + deck.length) % deck.length); };
  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between text-sm text-muted mb-2"><span>Card {i + 1} of {deck.length}</span><span>{known.size} known</span></div>
      <button type="button" onClick={() => setFlipped(!flipped)} aria-label={flipped ? "Show the term" : "Show the meaning"}
        className={`w-full min-h-[220px] rounded-3xl border p-8 text-center grid place-items-center transition-colors ${flipped ? "bg-iris text-white border-iris" : "bg-panel border-line shadow-card"}`}>
        {flipped ? <span><span className="block text-[17px] leading-relaxed">{t.meaning}</span>{t.example && <span className="block mt-3 text-sm opacity-80">Example: {t.example}</span>}</span>
          : <span><span className="block text-3xl font-extrabold">{t.term}</span><span className="block mt-3 text-sm text-muted">Tap to see the meaning</span></span>}
      </button>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button type="button" onClick={() => go(i - 1)} className="h-10 px-4 rounded-full border border-line bg-panel font-semibold inline-flex items-center gap-1.5"><ArrowLeft size={15} />Back</button>
        <button type="button" onClick={() => { setKnown(new Set([...known, t.term])); go(i + 1); }} className="h-10 px-4 rounded-full bg-mint text-white font-semibold">I know this</button>
        <button type="button" onClick={() => go(i + 1)} className="h-10 px-4 rounded-full bg-iris text-white font-semibold inline-flex items-center gap-1.5">Next<ArrowRight size={15} /></button>
        <button type="button" onClick={() => { setDeck([...deck].sort(() => Math.random() - 0.5)); setI(0); setFlipped(false); }} className="h-10 px-3 rounded-full border border-line bg-panel inline-flex items-center gap-1.5 text-sm"><Shuffle size={15} />Shuffle</button>
        <button type="button" onClick={() => { const rest = deck.filter((x) => !known.has(x.term)); if (rest.length) { setDeck(rest); setI(0); setFlipped(false); } }} className="h-10 px-3 rounded-full border border-line bg-panel inline-flex items-center gap-1.5 text-sm"><RotateCcw size={15} />Only ones I don&apos;t know</button>
      </div>
    </div>
  );
}
