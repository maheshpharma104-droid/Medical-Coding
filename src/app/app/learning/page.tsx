import type { Metadata } from "next";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { Badge, PageHeader, Panel } from "@/components/ui/page";

export const metadata: Metadata = { title: "Learning Academy" };
const LEVELS = ["beginner", "intermediate", "advanced"] as const;

export default async function Learning() {
  const s = await requireAnyPermission(["learning.view", "learning.author"]);
  const courses = await withContext(dbContext(s), async (c) => (await c.query(
    `select c.slug, c.title, c.level, c.summary, c.status, (select count(*)::int from lessons l where l.course_id = c.id and l.status = 'published') lessons
     from courses c order by sort_order`)).rows);
  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader title="Learning Academy" badge={<Badge tone="info">Foundation</Badge>}
        description="Twenty course tracks are registered. Lessons, objectives, examples, exercises, knowledge checks and progress tracking are authored and built in Phase 2, so every course shows as draft with zero lessons." />
      <div className="grid lg:grid-cols-3 gap-4">
        {LEVELS.map((lvl) => (
          <Panel key={lvl} title={`${lvl} pathway`}>
            <ul className="divide-y divide-line">
              {courses.filter((c) => c.level === lvl).map((c) => (
                <li key={c.slug} id={c.slug} className="px-4 py-2.5 scroll-mt-20">
                  <div className="flex items-center gap-2"><p className="font-medium flex-1">{c.title}</p><Badge tone={c.status === "published" ? "success" : "warning"}>{c.status}</Badge></div>
                  <p className="text-xs text-muted mt-0.5">{c.summary}</p>
                  <p className="text-[11px] text-muted mt-1 tabular">{c.lessons} published lessons</p>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}
