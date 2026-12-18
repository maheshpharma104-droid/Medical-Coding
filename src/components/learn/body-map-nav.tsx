"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BodyMap } from "./diagrams";
import type { BodySystem } from "@/content/anatomy";

export function BodyMapNav({ systems }: { systems: Pick<BodySystem, "key" | "name" | "organ" | "color" | "summary" | "chapter">[] }) {
  const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);
  const sel = systems.find((s) => s.key === hover);
  return (
    <div className="grid md:grid-cols-[300px_1fr] gap-6 items-start">
      <div data-pv-bodymap className="rounded-3xl border border-line bg-panel shadow-card p-4" onMouseLeave={() => setHover(null)}>
        <BodyMap active={hover} onPick={(k) => router.push(`/app/learn/body/${k}`)} />
        <p className="text-xs text-muted text-center mt-1">Tap an organ to open its system</p>
      </div>
      <div>
        {sel && <div className="mb-4 rounded-2xl bg-panel border border-line p-4 pop" aria-live="polite"><p className="font-bold">{sel.name}</p><p className="text-sm text-muted mt-1">{sel.summary}</p></div>}
        <ul className="grid sm:grid-cols-2 gap-3">
          {systems.map((s) => (
            <li key={s.key}>
              <Link href={`/app/learn/body/${s.key}`} onMouseEnter={() => setHover(s.key)} onFocus={() => setHover(s.key)}
                className="group flex items-center gap-3 rounded-2xl border border-line bg-panel shadow-card p-4 hover:border-iris/40 hover:-translate-y-0.5 transition-transform">
                <span className="h-11 w-11 rounded-2xl grid place-items-center shrink-0" style={{ background: `${s.color}22` }}><span className="h-4 w-4 rounded-full" style={{ background: s.color }} /></span>
                <span className="flex-1 min-w-0"><span className="block font-semibold">{s.name}</span><span className="block text-xs text-muted">{s.organ} · ICD-10-CM {s.chapter.range}</span></span>
                <ArrowRight size={16} className="text-muted group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
