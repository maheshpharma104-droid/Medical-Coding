import type { Metadata } from "next";
import Link from "next/link";
import { Check, Play, ArrowRight } from "lucide-react";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { learningPath } from "@/lib/services/learning";
import { ICONS } from "@/components/shell/icons";
import { BookA } from "lucide-react";
import { BodyMapPicture } from "@/components/learn/body-picture";

export const metadata: Metadata = { title: "Learn" };

export default async function LearnPage() {
  const s = await requireAnyPermission(["learning.view", "learning.author"]);
  const path = await withContext(dbContext(s), (c) => learningPath(c, s.userId));
  const all = path.flatMap((u) => u.lessons);
  const done = all.filter((l) => l.done).length;
  const nextUp = path.flatMap((u) => u.lessons.map((l) => ({ u, l }))).find((x) => !x.l.done);
  return (
    <div className="space-y-8">
      <section className="grid lg:grid-cols-[1.4fr_1fr] gap-5">
        <div className="rounded-3xl bg-iris text-white p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute -right-10 -bottom-16 h-64 w-64 rounded-full bg-white/10" aria-hidden />
          <p className="text-sm font-semibold opacity-80">Your learning path</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">From anatomy to audit-ready coding</h1>
          <p className="mt-2 opacity-90 max-w-xl">Short visual lessons, each with a quick quiz. Then practise on fictional charts that use exactly what you learned.</p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {nextUp && <Link href={`/app/learn/${nextUp.u.key}/${nextUp.l.slug}`} className="h-12 px-6 rounded-full bg-white text-iris font-bold inline-flex items-center gap-2 shadow-card"><Play size={16} fill="currentColor" />{done ? "Continue" : "Start"}: {nextUp.l.title}</Link>}
            <span className="text-sm opacity-90 tabular">{done} of {all.length} lessons complete</span>
          </div>
          <div className="mt-4 h-2 rounded-full bg-white/20 max-w-md"><div className="h-full rounded-full bg-highlight" style={{ width: `${(done / Math.max(1, all.length)) * 100}%` }} /></div>
        </div>
        <Link href="/app/learn/body" className="group rounded-3xl border border-line bg-panel shadow-card p-6 flex gap-4 items-center hover:border-iris/40">
          <div className="w-28 shrink-0 pointer-events-none"><BodyMapPicture /></div>
          <div>
            <p className="text-sm font-semibold text-highlight">Interactive</p>
            <h2 className="text-xl font-extrabold">Body explorer</h2>
            <p className="text-sm text-muted mt-1">Tap organs on a body map, learn every part, then test yourself with “Find the part”.</p>
            <span className="mt-3 inline-flex items-center gap-1 font-semibold text-iris dark:text-teal-bright">Open explorer <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" /></span>
          </div>
        </Link>
      </section>

      {path.map((u, ui) => {
        const Icon = ICONS[u.icon];
        return (
          <section key={u.key} aria-labelledby={`u-${u.key}`}>
            <div className="flex items-center gap-3 mb-3">
              <span className="h-11 w-11 rounded-2xl grid place-items-center text-white shadow-card" style={{ background: u.color }}>{Icon && <Icon size={20} />}</span>
              <div className="flex-1 min-w-0">
                <h2 id={`u-${u.key}`} className="text-lg font-extrabold">Unit {ui + 1} · {u.title}</h2>
                <p className="text-sm text-muted">{u.blurb}</p>
              </div>
              <span className="text-sm text-muted tabular">{u.done}/{u.lessons.length}</span>
            </div>
            <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {u.lessons.map((l, li) => (
                <li key={l.slug}>
                  <Link href={`/app/learn/${u.key}/${l.slug}`} className="group h-full flex items-center gap-3 rounded-2xl border border-line bg-panel shadow-card p-4 hover:-translate-y-0.5 hover:border-iris/40 transition-transform">
                    <span className={`h-10 w-10 shrink-0 rounded-full grid place-items-center font-bold text-sm ${l.done ? "text-white" : "border-2"}`} style={l.done ? { background: u.color } : { borderColor: u.color, color: u.color }}>{l.done ? <Check size={18} /> : li + 1}</span>
                    <span className="min-w-0"><span className="block font-semibold leading-snug">{l.title}</span><span className="block text-xs text-muted mt-0.5">{l.minutes} min{l.score != null ? ` · quiz ${Math.round(l.score)}%` : ""}</span></span>
                  </Link>
                </li>
              ))}
              {u.key === "vocab" && (
                <li>
                  <Link href="/app/learn/glossary" className="group h-full flex items-center gap-3 rounded-2xl border-2 border-dashed p-4 hover:-translate-y-0.5 transition-transform" style={{ borderColor: u.color }}>
                    <span className="h-10 w-10 shrink-0 rounded-full grid place-items-center text-white" style={{ background: u.color }}><BookA size={18} /></span>
                    <span className="min-w-0"><span className="block font-semibold leading-snug">Glossary and flashcards</span><span className="block text-xs text-muted mt-0.5">50+ terms · flip cards</span></span>
                  </Link>
                </li>
              )}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

