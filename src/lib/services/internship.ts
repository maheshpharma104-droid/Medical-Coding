import "server-only";
import { inOrder } from "@/lib/db/in-order";
import type { PoolClient } from "pg";
import { z } from "zod";
import { recordAudit, type DbContext } from "@/lib/db/pool";

/* Simulated educational internship. Not employment, not clinical experience, not externally accredited. */

export const PHASES = [
  { key: "onboarding", label: "Onboarding", until: 0.07, what: "Meet your (fictional) project, read the SOP and set up." },
  { key: "guidelines", label: "Guidelines", until: 0.2, what: "Lessons and quizzes on the guidelines for your project." },
  { key: "training", label: "Training", until: 0.45, what: "Beginner charts with full AI hints and fast feedback." },
  { key: "assessment", label: "Assessment", until: 0.55, what: "Charts with hints off. Your accuracy is checked against the target." },
  { key: "production", label: "Production", until: 0.93, what: "Daily chart targets across specialties, like a coding team." },
  { key: "final_evaluation", label: "Final evaluation", until: 1, what: "Review of accuracy, productivity, attendance and logs." },
] as const;

const DONE = ["submitted", "under_audit", "resubmitted", "approved", "completed"];
const OPEN = ["assigned", "in_progress", "on_hold", "query_raised", "rework_required"];

export function phaseFor(start: Date, end: Date, today = new Date()) {
  const total = (end.getTime() - start.getTime()) / 86400000;
  const day = Math.min(Math.max(1, Math.floor((today.getTime() - start.getTime()) / 86400000) + 1), Math.round(total));
  const frac = day / total;
  const phase = PHASES.find((p) => frac <= p.until) ?? PHASES[PHASES.length - 1];
  return { day, total: Math.round(total), phase };
}

export async function internshipOverview(c: PoolClient, userId: string) {
  const programs = (await c.query(`select id, name, duration_days, description, min_cases, min_accuracy_pct, min_attendance_pct, disclaimer from internship_programs order by duration_days`)).rows;
  const e = (await c.query(
    `select e.*, p.name program, p.duration_days, p.min_cases, p.min_accuracy_pct, p.min_attendance_pct, p.disclaimer, t.full_name trainer
     from internship_enrollments e join internship_programs p on p.id = e.program_id left join users t on t.id = e.trainer_id
     where e.intern_id = $1 and e.phase not in ('completed','withdrawn') order by e.created_at desc limit 1`, [userId])).rows[0] ?? null;
  if (!e) return { programs, enrollment: null };
  const start = new Date(e.starts_on); const end = new Date(e.ends_on);
  const [work, today, logs, att] = await inOrder([
    () => c.query(`select count(*) filter (where a.status = any($3))::int done, count(*) filter (where a.status = any($4))::int open,
               round(avg((select (s.auto_score->>'accuracyPct')::numeric from coding_submissions s where s.allocation_id = a.id and s.state = 'submitted' order by s.attempt_no desc limit 1)))::int accuracy
             from case_allocations a where a.assigned_to = $1 and a.created_at >= $2::date`, [userId, e.starts_on, DONE, OPEN]),
    () => c.query(`select a.id, a.status, m.case_code, m.project_kind, m.encounter_type, m.difficulty,
               (select (s.auto_score->>'accuracyPct')::numeric from coding_submissions s where s.allocation_id = a.id and s.state = 'submitted' order by s.attempt_no desc limit 1) score
             from case_allocations a join medical_cases m on m.id = a.case_id
             where a.assigned_to = $1 and a.assigned_at::date = current_date order by a.assigned_at`, [userId]),
    () => c.query(`select day, summary, mentor_feedback from internship_daily_logs where enrollment_id = $1 order by day desc limit 10`, [e.id]),
    () => c.query(`select count(*) filter (where status = 'present')::int present, count(*)::int days from internship_attendance where enrollment_id = $1`, [e.id]),
  ]);
  const p = phaseFor(start, end);
  const target = Math.max(1, Math.ceil(Number(e.min_cases) / Number(e.duration_days)));
  return {
    programs,
    enrollment: {
      id: e.id as string, program: e.program as string, startsOn: e.starts_on as Date, endsOn: e.ends_on as Date, trainer: e.trainer as string | null,
      disclaimer: e.disclaimer as string, minCases: Number(e.min_cases), minAccuracy: Number(e.min_accuracy_pct), minAttendance: Number(e.min_attendance_pct),
      ...p, target, done: work.rows[0].done as number, open: work.rows[0].open as number, accuracy: work.rows[0].accuracy as number | null,
      today: today.rows, logs: logs.rows, present: att.rows[0].present as number, attendanceDays: att.rows[0].days as number,
      loggedToday: logs.rows.some((l) => new Date(l.day).toDateString() === new Date().toDateString()),
    },
  };
}

export class InternshipError extends Error {}

export async function enrol(c: PoolClient, ctx: DbContext, programId: string) {
  const id = z.string().uuid().parse(programId);
  if (!ctx.userId || !ctx.institutionId) throw new InternshipError("Sign in again.");
  const active = await c.query(`select 1 from internship_enrollments where intern_id = $1 and phase not in ('completed','withdrawn')`, [ctx.userId]);
  if (active.rowCount) throw new InternshipError("You already have an internship in progress.");
  const p = (await c.query(`select id, duration_days from internship_programs where id = $1`, [id])).rows[0];
  if (!p) throw new InternshipError("Programme not found.");
  const r = await c.query(
    `insert into internship_enrollments(program_id, institution_id, intern_id, phase, starts_on, ends_on)
     values ($1,$2,$3,'onboarding', current_date, current_date + $4::int) returning id`, [p.id, ctx.institutionId, ctx.userId, p.duration_days]);
  await recordAudit(c, { institutionId: ctx.institutionId, actorId: ctx.userId, action: "internship.enrol", entityType: "internship_enrollment", entityId: r.rows[0].id });
  return r.rows[0].id as string;
}

/** Hand out today's charts up to the daily target. Level follows the phase; students stay on beginner charts. */
export async function takeTodaysCharts(c: PoolClient, ctx: DbContext, advanced: boolean) {
  if (!ctx.userId || !ctx.institutionId) throw new InternshipError("Sign in again.");
  const e = (await c.query(
    `select e.id, e.starts_on, e.ends_on, p.min_cases, p.duration_days from internship_enrollments e join internship_programs p on p.id = e.program_id
     where e.intern_id = $1 and e.phase not in ('completed','withdrawn') limit 1`, [ctx.userId])).rows[0];
  if (!e) throw new InternshipError("Start an internship first.");
  const { phase } = phaseFor(new Date(e.starts_on), new Date(e.ends_on));
  if (phase.key === "onboarding" || phase.key === "guidelines") throw new InternshipError(`Charts start in the Training phase. During ${phase.label.toLowerCase()}, finish the lessons in Learn.`);
  const target = Math.max(1, Math.ceil(Number(e.min_cases) / Number(e.duration_days)));
  const already = (await c.query(`select count(*)::int n from case_allocations where assigned_to = $1 and assigned_at::date = current_date`, [ctx.userId])).rows[0].n as number;
  const need = target - already;
  if (need <= 0) return 0;
  const level = !advanced || phase.key === "training" ? ["beginner"] : phase.key === "assessment" ? ["intermediate"] : ["intermediate", "advanced"];
  const aiMode = phase.key === "training" ? "learning" : phase.key === "assessment" ? "assessment" : "practice";
  const picks = (await c.query(
    `select m.id, m.project_kind from medical_cases m
     where m.project_kind in ('hcc','em','surgery') and m.difficulty = any($2)
       and not exists (select 1 from case_allocations a where a.case_id = m.id and a.assigned_to = $1)
     order by random() limit $3`, [ctx.userId, level, need])).rows;
  for (const m of picks) {
    const project = (await c.query(`select id from projects where kind = $1 and status = 'active' order by institution_id nulls last limit 1`, [m.project_kind])).rows[0];
    if (!project) continue;
    await c.query(
      `insert into case_allocations(institution_id, project_id, case_id, assigned_to, assigned_by, priority, status, assigned_at, due_at, ai_mode)
       values ($1,$2,$3,$4,$4,'normal','assigned', now(), date_trunc('day', now()) + interval '1 day' - interval '1 second', $5)`,
      [ctx.institutionId, project.id, m.id, ctx.userId, aiMode]);
  }
  await c.query(`update internship_enrollments set phase = $2 where id = $1`, [e.id, phase.key]);
  return picks.length;
}

export const LogInput = z.object({ summary: z.string().trim().min(10, "Write at least a sentence about your day.").max(1500) });

export async function logToday(c: PoolClient, ctx: DbContext, raw: unknown) {
  const { summary } = LogInput.parse(raw);
  const e = (await c.query(`select id from internship_enrollments where intern_id = $1 and phase not in ('completed','withdrawn') limit 1`, [ctx.userId])).rows[0];
  if (!e) throw new InternshipError("Start an internship first.");
  const upd = await c.query(`update internship_daily_logs set summary = $2 where enrollment_id = $1 and day = current_date`, [e.id, summary]);
  if (!upd.rowCount) await c.query(`insert into internship_daily_logs(enrollment_id, institution_id, day, summary) values ($1,$2,current_date,$3)`, [e.id, ctx.institutionId, summary]);
  await c.query(`insert into internship_attendance(enrollment_id, institution_id, day, status) select $1,$2,current_date,'present'
                 where not exists (select 1 from internship_attendance where enrollment_id = $1 and day = current_date)`, [e.id, ctx.institutionId]);
}
