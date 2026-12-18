import "server-only";
import { inOrder } from "@/lib/db/in-order";
import type { PoolClient } from "pg";
import { z } from "zod";
import { recordAudit, type DbContext } from "@/lib/db/pool";
import { SPECIALTIES, findSpecialty } from "@/lib/specialties";
import { permissionsFor } from "@/lib/auth/rbac";

const OPEN = ["assigned", "in_progress", "on_hold", "query_raised", "rework_required"];

/** One card per specialty with live counts for the signed-in user. */
export async function specialtyOverview(c: PoolClient, userId: string) {
  const { rows } = await c.query(
    `select p.kind, max(p.code) filter (where p.status = 'active') project_code, bool_or(p.status = 'active') active,
       (select count(*)::int from medical_cases m where m.project_kind = p.kind) charts,
       (select count(*)::int from case_allocations a join projects q on q.id = a.project_id where q.kind = p.kind and a.assigned_to = $1 and a.status = any($2)) todo,
       (select count(*)::int from case_allocations a join projects q on q.id = a.project_id where q.kind = p.kind and a.assigned_to = $1 and a.status not in ('unassigned') and a.status <> all($2)) done,
       (select round(avg((s.auto_score->>'accuracyPct')::numeric))::int from coding_submissions s join case_allocations a on a.id = s.allocation_id join projects q on q.id = a.project_id
          where q.kind = p.kind and s.submitted_by = $1 and s.state = 'submitted') avg_score
     from projects p group by p.kind`, [userId, OPEN]);
  const byKind = new Map(rows.map((r) => [r.kind as string, r]));
  return SPECIALTIES.map((s) => {
    const r = byKind.get(s.key);
    return { ...s, active: !!r?.active, projectCode: (r?.project_code as string) ?? null, charts: r?.charts ?? 0, todo: r?.todo ?? 0, done: r?.done ?? 0, avgScore: (r?.avg_score as number | null) ?? null };
  });
}

export async function specialtyDetail(c: PoolClient, key: string, userId: string) {
  const sp = findSpecialty(key);
  if (!sp) return null;
  const [project, courses, mine, tests, scores, pool] = await inOrder([
    () => c.query(`select code, name, status, description, productivity_target_per_day, quality_target_pct, tat_target_hours from projects where kind = $1 order by (status = 'active') desc, institution_id nulls last limit 1`, [key]),
    () => c.query(`select c.slug, c.title, c.level, c.summary, c.status, (select count(*)::int from lessons l where l.course_id = c.id and l.status = 'published') lessons
             from courses c where c.track = any($1) order by array_position($1::text[], c.track), c.sort_order`, [sp.tracks]),
    () => c.query(`select a.id, a.status, a.priority, a.due_at, a.ai_mode, m.case_code, m.encounter_type, m.difficulty, u.full_name assigned_by,
               (select (s.auto_score->>'accuracyPct')::numeric from coding_submissions s where s.allocation_id = a.id and s.state = 'submitted' order by attempt_no desc limit 1) score
             from case_allocations a join medical_cases m on m.id = a.case_id join projects p on p.id = a.project_id left join users u on u.id = a.assigned_by
             where p.kind = $1 and a.assigned_to = $2
             order by case when a.status = any($3) then 0 else 1 end, a.due_at nulls last, m.case_code`, [key, userId, OPEN]),
    () => c.query(`select t.title, t.status from assessments t join projects p on p.id = t.project_id where p.kind = $1 order by t.title`, [key]),
    () => c.query(`select m.case_code, s.attempt_no, s.submitted_at, (s.auto_score->>'accuracyPct')::numeric pct
             from coding_submissions s join case_allocations a on a.id = s.allocation_id join medical_cases m on m.id = a.case_id join projects p on p.id = a.project_id
             where p.kind = $1 and s.submitted_by = $2 and s.state = 'submitted' order by s.submitted_at desc limit 50`, [key, userId]),
    () => c.query(`select count(*)::int n from medical_cases where project_kind = $1`, [key]),
  ]);
  return { specialty: sp, project: project.rows[0] ?? null, courses: courses.rows, mine: mine.rows, tests: tests.rows, scores: scores.rows, chartPool: pool.rows[0].n as number };
}

/* ---------------- Assign charts (trainer / team leader / admin) ---------------- */

/** Everything the Assign charts screen needs, scoped to the caller's institution by RLS. */
export async function assignmentData(c: PoolClient, ctx: DbContext, projectCode: string | null) {
  const order = SPECIALTIES.map((s) => s.key);
  const projects = (await c.query(`select id, code, name, kind from projects where status = 'active' order by code`)).rows
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const project = projects.find((p) => p.code === projectCode) ?? projects[0] ?? null;
  const [charts, learners, batches, recent] = await inOrder([
    () => project ? c.query(
      `select m.id, m.case_code, m.encounter_type, m.difficulty, m.patient_name,
         (select count(*)::int from case_allocations a where a.case_id = m.id and a.institution_id = $2 and a.status = any($3)) open_count
       from medical_cases m where m.project_kind = $1 order by m.difficulty, m.case_code`, [project.kind, ctx.institutionId, OPEN]) : { rows: [] },
    () => c.query(
      `select u.id, u.full_name, u.email, array_agg(r.role_key order by r.role_key) roles,
         (select count(*)::int from case_allocations a where a.assigned_to = u.id and a.status = any($2)) open_count
       from users u join user_roles r on r.user_id = u.id
       where u.institution_id = $1 and u.status = 'active'
       group by u.id order by u.full_name`, [ctx.institutionId, OPEN]),
    () => c.query(`select b.id, b.name, array_agg(m.user_id) members from batches b join batch_members m on m.batch_id = b.id where b.institution_id = $1 and b.status = 'active' group by b.id order by b.name`, [ctx.institutionId]),
    () => c.query(
      `select a.id, m.case_code, p.code project_code, u.full_name assignee, b.full_name assigned_by, a.status, a.due_at, a.assigned_at, a.ai_mode
       from case_allocations a join medical_cases m on m.id = a.case_id join projects p on p.id = a.project_id
         left join users u on u.id = a.assigned_to left join users b on b.id = a.assigned_by
       where a.institution_id = $1 order by a.assigned_at desc nulls last limit 30`, [ctx.institutionId]),
  ]);
  // Only people who can work charts are offered as learners.
  const workers = learners.rows
    .map((u) => ({ ...u, perms: permissionsFor(u.roles) }))
    .filter((u) => u.perms.has("worklist.own"))
    .map(({ perms, ...u }) => ({ ...u, advanced: perms.has("cases.view_advanced") }));
  return { projects, project, charts: charts.rows, learners: workers, batches: batches.rows, recent: recent.rows };
}

export const AssignInput = z.object({
  projectCode: z.string().regex(/^[A-Z0-9-]{3,20}$/),
  caseIds: z.array(z.string().uuid()).min(1, "Pick at least one chart.").max(50),
  userIds: z.array(z.string().uuid()).min(1, "Pick at least one person.").max(100),
  mode: z.enum(["everyone", "share"]),
  dueDays: z.coerce.number().int().min(1).max(60),
  aiMode: z.enum(["learning", "practice", "assessment"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
});

export class AssignError extends Error {}

export interface AssignResult { created: number; skipped: { caseCode: string; person: string; reason: string }[] }

export async function assignCharts(c: PoolClient, ctx: DbContext, raw: unknown): Promise<AssignResult> {
  const input = AssignInput.parse(raw);
  if (!ctx.institutionId || !ctx.userId) throw new AssignError("Your account has no institution.");
  const project = (await c.query(`select id, kind from projects where code = $1 and status = 'active'`, [input.projectCode])).rows[0];
  if (!project) throw new AssignError("That project is not active.");
  const cases = (await c.query(`select id, case_code, difficulty from medical_cases where id = any($1) and project_kind = $2`, [input.caseIds, project.kind])).rows;
  if (cases.length !== new Set(input.caseIds).size) throw new AssignError("Some charts do not belong to this specialty.");
  const people = (await c.query(
    `select u.id, u.full_name, array_agg(r.role_key) roles from users u join user_roles r on r.user_id = u.id
     where u.id = any($1) and u.institution_id = $2 and u.status = 'active' group by u.id`, [input.userIds, ctx.institutionId])).rows;
  if (people.length !== new Set(input.userIds).size) throw new AssignError("Some people are not active members of your institution.");

  // Build the (case, person) pairs.
  const pairs: { k: (typeof cases)[number]; p: (typeof people)[number] }[] = [];
  if (input.mode === "everyone") for (const k of cases) for (const p of people) pairs.push({ k, p });
  else cases.forEach((k, i) => pairs.push({ k, p: people[i % people.length] }));

  const result: AssignResult = { created: 0, skipped: [] };
  const notify = new Map<string, number>();
  for (const { k, p } of pairs) {
    const perms = permissionsFor(p.roles);
    if (!perms.has("worklist.own")) { result.skipped.push({ caseCode: k.case_code, person: p.full_name, reason: "this role does not code charts" }); continue; }
    if (k.difficulty !== "beginner" && !perms.has("cases.view_advanced")) { result.skipped.push({ caseCode: k.case_code, person: p.full_name, reason: `${k.difficulty} chart, student accounts get beginner charts only` }); continue; }
    const open = await c.query(`select 1 from case_allocations where case_id = $1 and assigned_to = $2 and status = any($3)`, [k.id, p.id, OPEN]);
    if (open.rowCount) { result.skipped.push({ caseCode: k.case_code, person: p.full_name, reason: "already has this chart open" }); continue; }
    await c.query(
      `insert into case_allocations(institution_id, project_id, case_id, assigned_to, assigned_by, priority, status, assigned_at, due_at, ai_mode)
       values ($1,$2,$3,$4,$5,$6,'assigned', now(), now() + make_interval(days => $7), $8)`,
      [ctx.institutionId, project.id, k.id, p.id, ctx.userId, input.priority, input.dueDays, input.aiMode]);
    result.created++;
    notify.set(p.id, (notify.get(p.id) ?? 0) + 1);
  }
  const label = findSpecialty(project.kind)?.label ?? input.projectCode;
  for (const [uid, n] of notify) {
    await c.query(`insert into notifications(institution_id, user_id, kind, title, body, link) values ($1,$2,'assignment',$3,$4,'/app/worklist')`,
      [ctx.institutionId, uid, `${n} new ${label} chart${n === 1 ? "" : "s"}`, `You have ${n} new fictional chart${n === 1 ? "" : "s"} to code, due in ${input.dueDays} day${input.dueDays === 1 ? "" : "s"}.`]);
  }
  await recordAudit(c, { institutionId: ctx.institutionId, actorId: ctx.userId, action: "allocation.assign", entityType: "project", entityId: project.id,
    after: { projectCode: input.projectCode, cases: cases.map((k) => k.case_code), people: people.length, mode: input.mode, created: result.created, skipped: result.skipped.length } });
  return result;
}
