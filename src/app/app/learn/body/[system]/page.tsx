import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyPermission } from "@/lib/auth/session";
import { SYSTEMS, findSystem } from "@/content/anatomy";
import { SystemExplorer } from "@/components/learn/explorer";

export async function generateMetadata({ params }: { params: Promise<{ system: string }> }): Promise<Metadata> {
  return { title: findSystem((await params).system)?.name ?? "Body system" };
}

export default async function SystemPage({ params }: { params: Promise<{ system: string }> }) {
  await requireAnyPermission(["learning.view", "learning.author"]);
  const s = findSystem((await params).system);
  if (!s) notFound();
  const i = SYSTEMS.indexOf(s); const next = SYSTEMS[(i + 1) % SYSTEMS.length];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-0">
          <Link href="/app/learn/body" className="text-sm text-muted hover:text-ink">← Body explorer</Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1 flex items-center gap-3"><span className="h-3.5 w-3.5 rounded-full" style={{ background: s.color }} />{s.name}</h1>
          <p className="text-muted mt-1 max-w-3xl">{s.summary}</p>
        </div>
        <span className="rounded-full bg-panel border border-line px-3 py-1.5 text-sm"><b>ICD-10-CM {s.chapter.range}</b> · {s.chapter.title}</span>
      </div>
      <div data-pv-explorer={s.key}><SystemExplorer system={s} /></div>
      <div className="grid md:grid-cols-2 gap-5">
        <section className="rounded-3xl border border-line bg-panel shadow-card p-5">
          <h2 className="font-bold text-lg">Word parts</h2>
          <ul className="mt-3 space-y-2">{s.wordParts.map((w) => <li key={w.part} className="flex gap-3 items-baseline"><span className="font-mono font-semibold text-iris dark:text-teal-bright min-w-[110px]">{w.part}</span><span><b>{w.meaning}</b> <span className="text-muted text-sm">· {w.example}</span></span></li>)}</ul>
        </section>
        <section className="rounded-3xl border border-line bg-panel shadow-card p-5">
          <h2 className="font-bold text-lg">Conditions on real-style charts</h2>
          <ul className="mt-3 space-y-3">{s.conditions.map((c) => <li key={c.name}><p className="font-semibold">{c.name}</p><p className="text-sm">{c.plain}</p><p className="text-sm text-muted mt-0.5"><span className="font-semibold text-mint dark:text-teal-bright">Coder note:</span> {c.coderNote}</p></li>)}</ul>
        </section>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href={`/app/learn/body/${next.key}`} className="h-11 px-5 rounded-full border border-line bg-panel inline-flex items-center font-semibold hover:bg-subtle">Next system: {next.name} →</Link>
        <Link href={`/app/learn/systems/${s.key}`} className="h-11 px-5 rounded-full bg-iris text-white inline-flex items-center font-semibold hover:bg-iris-600">Take the {s.name.toLowerCase()} lesson and quiz</Link>
      </div>
    </div>
  );
}
