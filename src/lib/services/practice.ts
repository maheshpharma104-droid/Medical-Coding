import "server-only";
import { inOrder } from "@/lib/db/in-order";
import type { PoolClient } from "pg";
import { z } from "zod";
import type { DbContext } from "@/lib/db/pool";

export const PRACTICE_KINDS = [
  { key: "hcc", label: "HCC risk adjustment", short: "HCC", color: "#0B7A5A", blurb: "Chronic conditions in office notes. Find every condition with MEAT support." },
  { key: "em", label: "E/M visit levels", short: "E/M", color: "#C28A12", blurb: "Office and ED visits. Pick the level from medical decision making." },
  { key: "surgery", label: "Surgery", short: "Surgery", color: "#5E6880", blurb: "Operative reports. Procedure, side and post-operative diagnosis." },
] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number]["key"];
const OPEN = ["assigned", "in_progress", "on_hold", "query_raised", "rework_required"];
const DONE = ["submitted", "under_audit", "resubmitted", "approved", "completed"];

export const ListInput = z.object({
  kind: z.enum(["hcc", "em", "surgery"]).catch("hcc"),
  level: z.enum(["all", "beginner", "intermediate", "advanced"]).catch("all"),
  show: z.enum(["all", "new", "mine"]).catch("all"),
  page: z.coerce.number().int().min(1).max(500).catch(1),
});

export async function practiceStats(c: PoolClient, userId: string) {
  const { rows } = await c.query(
    `select m.project_kind kind, count(distinct m.id)::int library,
       count(distinct a.case_id) filter (where a.status = any($3))::int done,
       count(distinct a.case_id) filter (where a.status = any($2))::int open,
       round(avg((s.auto_score->>'accuracyPct')::numeric) filter (where s.state = 'submitted'))::int avg
     from medical_cases m
     left join case_allocations a on a.case_id = m.id and a.assigned_to = $1
     left join coding_submissions s on s.allocation_id = a.id
     where m.project_kind in ('hcc','em','surgery') group by 1`, [userId, OPEN, DONE]);
  const empty = { library: 0, done: 0, open: 0, avg: null as number | null };
  const out: Record<PracticeKind, typeof empty> = { hcc: { ...empty }, em: { ...empty }, surgery: { ...empty } };
  for (const r of rows) out[r.kind as PracticeKind] = { library: r.library, done: r.done, open: r.open, avg: r.avg };
  return out;
}

export async function practiceList(c: PoolClient, userId: string, raw: unknown, advanced: boolean) {
  const f = ListInput.parse(raw);
  const pageSize = 24;
  const where = ["m.project_kind = $1"]; const args: unknown[] = [f.kind, userId];
  if (!advanced) where.push("m.difficulty = 'beginner'");
  else if (f.level !== "all") { args.push(f.level); where.push(`m.difficulty = $${args.length}`); }
  if (f.show === "new") where.push("mine.id is null");
  if (f.show === "mine") where.push("mine.id is not null");
  const sql = `
    from medical_cases m
    left join lateral (select a.id, a.status, (select (s.auto_score->>'accuracyPct')::numeric from coding_submissions s where s.allocation_id = a.id and s.state = 'submitted' order by s.attempt_no desc limit 1) score
                       from case_allocations a where a.case_id = m.id and a.assigned_to = $2 order by a.created_at desc limit 1) mine on true
    where ${where.join(" and ")}`;
  const [list, count] = await inOrder([
    () => c.query(`select m.id, m.case_code, m.encounter_type, m.difficulty, m.patient_age, m.patient_sex, m.specialty, m.has_query_opportunity,
               mine.id alloc_id, mine.status, mine.score ${sql} order by m.case_code limit ${pageSize} offset ${(f.page - 1) * pageSize}`, args),
    () => c.query(`select count(*)::int n ${sql}`, args),
  ]);
  return { filter: f, rows: list.rows, total: count.rows[0].n as number, pageSize, advancedLocked: !advanced };
}

export class PracticeError extends Error {}

/** Open a chart for self-practice: reuse the learner's open allocation, or create one assigned to themselves. */
export async function startPractice(c: PoolClient, ctx: DbContext, caseId: string, advanced: boolean): Promise<string> {
  const id = z.string().uuid().parse(caseId);
  if (!ctx.userId || !ctx.institutionId) throw new PracticeError("Sign in again.");
  const m = (await c.query(`select id, project_kind, difficulty from medical_cases where id = $1`, [id])).rows[0];
  if (!m) throw new PracticeError("Chart not found.");
  if (m.difficulty !== "beginner" && !advanced) throw new PracticeError("Student accounts practise beginner charts. Ask your trainer to unlock more.");
  const existing = (await c.query(`select id from case_allocations where case_id = $1 and assigned_to = $2 and status = any($3) order by created_at desc limit 1`, [id, ctx.userId, OPEN])).rows[0];
  if (existing) return existing.id;
  const project = (await c.query(`select id from projects where kind = $1 and status = 'active' order by institution_id nulls last limit 1`, [m.project_kind])).rows[0];
  if (!project) throw new PracticeError("This specialty is not open yet.");
  const r = await c.query(
    `insert into case_allocations(institution_id, project_id, case_id, assigned_to, assigned_by, priority, status, assigned_at, due_at, ai_mode)
     values ($1,$2,$3,$4,$4,'normal','assigned', now(), null, $5) returning id`,
    [ctx.institutionId, project.id, id, ctx.userId, m.difficulty === "beginner" ? "learning" : "practice"]);
  return r.rows[0].id;
}

/** Pick a chart the learner has not tried yet, at the requested level. */
export async function randomNewChart(c: PoolClient, userId: string, kind: PracticeKind, advanced: boolean, level: string) {
  const lv = !advanced ? "beginner" : ["beginner", "intermediate", "advanced"].includes(level) ? level : null;
  const r = await c.query(
    `select m.id from medical_cases m where m.project_kind = $1 ${lv ? "and m.difficulty = $3" : ""}
       and not exists (select 1 from case_allocations a where a.case_id = m.id and a.assigned_to = $2)
     order by random() limit 1`, lv ? [kind, userId, lv] : [kind, userId]);
  return (r.rows[0]?.id as string) ?? null;
}
