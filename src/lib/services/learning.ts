import "server-only";
import type { PoolClient } from "pg";
import { z } from "zod";
import { UNITS, findLesson, lessonKey } from "@/content/lessons";

/** Learning path with the user's progress, read from lessons + lesson_progress. */
export async function learningPath(c: PoolClient, userId: string, area: "learn" | "interview" = "learn") {
  const { rows } = await c.query(
    `select l.id, l.slug, p.status, p.score from lessons l join courses c on c.id = l.course_id
     left join lesson_progress p on p.lesson_id = l.id and p.user_id = $1
     where l.status = 'published' and c.institution_id is null`, [userId]);
  const bySlug = new Map(rows.map((r) => [r.slug as string, r]));
  return UNITS.filter((u) => (u.area ?? "learn") === area).map((u) => {
    const lessons = u.lessons.map((l) => {
      const r = bySlug.get(lessonKey(u.key, l.slug));
      return { slug: l.slug, title: l.title, minutes: l.minutes, id: (r?.id as string) ?? null, done: r?.status === "completed", score: r?.score == null ? null : Number(r.score) };
    });
    return { key: u.key, title: u.title, blurb: u.blurb, color: u.color, icon: u.icon, lessons, done: lessons.filter((l) => l.done).length };
  });
}

export async function lessonForPlayer(c: PoolClient, unitKey: string, slug: string, userId: string) {
  const found = findLesson(unitKey, slug);
  if (!found) return null;
  const row = (await c.query(
    `select l.id, p.status, p.score from lessons l join courses c on c.id = l.course_id left join lesson_progress p on p.lesson_id = l.id and p.user_id = $2
     where l.slug = $1 and l.status = 'published' and c.institution_id is null`, [lessonKey(unitKey, slug), userId])).rows[0];
  if (!row) return null;
  const checks = (await c.query(`select id, prompt, choices from lesson_checks_public where lesson_id = $1 order by id`, [row.id])).rows as { id: string; prompt: string; choices: string[] }[];
  const idx = found.unit.lessons.findIndex((l) => l.slug === slug);
  const next = found.unit.lessons[idx + 1] ?? null;
  return { ...found, lessonId: row.id as string, done: row.status === "completed", score: row.score == null ? null : Number(row.score), checks, next: next ? { unit: unitKey, slug: next.slug, title: next.title } : null };
}

export const GradeInput = z.object({ lessonId: z.string().uuid(), answers: z.record(z.string().uuid(), z.number().int().min(0).max(9)) });

export async function gradeLesson(c: PoolClient, raw: unknown) {
  const { lessonId, answers } = GradeInput.parse(raw);
  const { rows } = await c.query(`select * from grade_lesson($1, $2)`, [lessonId, JSON.stringify(answers)]);
  return rows.map((r) => ({ checkId: r.check_id as string, chosen: r.chosen as number, correct: r.correct_index as number, isCorrect: !!r.is_correct, explanation: r.explanation as string }));
}

/** Small numbers for the home page. */
export async function learningSummary(c: PoolClient, userId: string) {
  const r = (await c.query(
    `select count(*)::int total, count(p.*) filter (where p.status = 'completed')::int done, round(avg(p.score))::int avg
     from lessons l join courses c on c.id = l.course_id left join lesson_progress p on p.lesson_id = l.id and p.user_id = $1
     where l.status = 'published' and c.institution_id is null and l.slug not like 'interview--%'`, [userId])).rows[0];
  return { total: r.total as number, done: r.done as number, avg: r.avg as number | null };
}
