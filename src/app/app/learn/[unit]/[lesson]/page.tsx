import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { lessonForPlayer } from "@/lib/services/learning";
import { findLesson } from "@/content/lessons";
import { LessonPlayer } from "@/components/learn/lesson-player";
import { gradeLessonAction } from "../../actions";

export async function generateMetadata({ params }: { params: Promise<{ unit: string; lesson: string }> }): Promise<Metadata> {
  const p = await params; return { title: findLesson(p.unit, p.lesson)?.lesson.title ?? "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ unit: string; lesson: string }> }) {
  const s = await requireAnyPermission(["learning.view", "learning.author"]);
  const p = await params;
  const d = await withContext(dbContext(s), (c) => lessonForPlayer(c, p.unit, p.lesson, s.userId));
  if (!d) notFound();
  return (
    <div>
      <Link href="/app/learn" className="text-sm text-muted hover:text-ink">← Learn</Link>
      <div className="mt-3" data-pv-lesson={`${p.unit}--${p.lesson}`}>
        <LessonPlayer title={d.lesson.title} unitTitle={d.unit.title} unitColor={d.unit.color} cards={d.lesson.cards}
          checks={d.checks.map((q) => ({ id: q.id, prompt: q.prompt, choices: q.choices }))} lessonId={d.lessonId}
          grade={gradeLessonAction} next={d.next ? { href: `/app/learn/${d.next.unit}/${d.next.slug}`, title: d.next.title } : null} done={d.done} bestScore={d.score} />
      </div>
    </div>
  );
}
