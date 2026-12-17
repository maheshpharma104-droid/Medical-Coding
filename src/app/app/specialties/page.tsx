import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { specialtyOverview } from "@/lib/services/specialties";
import { Badge, PageHeader } from "@/components/ui/page";

export const metadata: Metadata = { title: "Specialties" };

export default async function Specialties() {
  const s = await requireAnyPermission(["learning.view", "worklist.own", "projects.view"]);
  const list = await withContext(dbContext(s), (c) => specialtyOverview(c, s.userId));
  const canAssign = hasPermission(s, "worklist.allocate");
  const open = list.filter((x) => x.active);
  const later = list.filter((x) => !x.active);
  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Specialties" description="Pick a specialty. Each one has its lessons, practice charts, tests and your scores in one place."
        actions={canAssign ? <Link href="/app/assign" className="h-9 px-4 inline-flex items-center rounded-lg bg-iris text-white font-medium hover:bg-iris-600">Assign charts</Link> : undefined} />
      <section>
        <h2 className="text-[13px] font-semibold mb-2">Open now</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {open.map((x) => (
            <Link key={x.key} href={`/app/specialties/${x.key}`} className="group rounded-xl border border-line bg-panel shadow-card p-4 hover:border-iris/50 relative overflow-hidden">
              <span className="absolute left-0 top-0 h-full w-1 bg-highlight" aria-hidden />
              <div className="flex items-center gap-2"><p className="font-semibold text-[15px] flex-1">{x.label}</p><ArrowRight size={16} className="text-muted group-hover:text-ink" aria-hidden /></div>
              <p className="text-muted text-[13px] mt-1 min-h-[40px]">{x.blurb}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-subtle py-1.5"><dt className="text-[11px] text-muted">To do</dt><dd className="font-semibold tabular">{x.todo}</dd></div>
                <div className="rounded-lg bg-subtle py-1.5"><dt className="text-[11px] text-muted">Done</dt><dd className="font-semibold tabular">{x.done}</dd></div>
                <div className="rounded-lg bg-subtle py-1.5"><dt className="text-[11px] text-muted">Avg score</dt><dd className="font-semibold tabular">{x.avgScore == null ? "–" : `${x.avgScore}%`}</dd></div>
              </dl>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-[13px] font-semibold mb-1">Being prepared</h2>
        <p className="text-xs text-muted mb-2">Lessons and practice charts for these specialties are added in later phases. You can open them to see what is planned.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {later.map((x) => (
            <Link key={x.key} href={`/app/specialties/${x.key}`} className="rounded-lg border border-line bg-panel px-3 py-2.5 hover:border-iris/50">
              <div className="flex items-center gap-2"><p className="font-medium flex-1 text-[13px]">{x.label}</p><Badge>planned</Badge></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
