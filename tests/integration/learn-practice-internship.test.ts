import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { withContext, type DbContext } from "@/lib/db/pool";
import { practiceList, startPractice, randomNewChart, PracticeError } from "@/lib/services/practice";
import { enrol, takeTodaysCharts, logToday, internshipOverview, phaseFor, InternshipError } from "@/lib/services/internship";
import { gradeLesson, lessonForPlayer } from "@/lib/services/learning";
import { appPool, ownerPool, userCtx } from "../helpers";

const started = new Date();
let app: Pool, owner: Pool, student: DbContext, intern: DbContext, coder: DbContext;
const firstCase = async (kind: string, level: string) =>
  (await owner.query(`select id from medical_cases where project_kind = $1 and difficulty = $2 and generator_version = 'chartgen-v1' order by case_code limit 1`, [kind, level])).rows[0].id as string;

beforeAll(async () => {
  app = appPool(); owner = ownerPool();
  const ctx = async (e: string) => { const u = await userCtx(owner, e); return { userId: u.userId, institutionId: u.institutionId }; };
  student = await ctx("student@lumenridge.demo.medcodeiq.test");
  intern = await ctx("intern@lumenridge.demo.medcodeiq.test");
  coder = await ctx("coder@lumenridge.demo.medcodeiq.test");
});
afterAll(async () => {
  const who = [student.userId, intern.userId, coder.userId];
  await owner.query("delete from case_allocations where assigned_to = any($1) and assigned_by = assigned_to and created_at >= $2", [who, started]);
  await owner.query("delete from internship_enrollments where intern_id = $1 and created_at >= $2", [student.userId, started]);
  await owner.query("delete from lesson_progress where user_id = $1 and updated_at >= $2", [student.userId, started]);
  await app.end(); await owner.end();
});

describe("practice", () => {
  it("students only see beginner charts, even when they ask for advanced", async () => {
    const r = await withContext(student, (c) => practiceList(c, student.userId!, { kind: "hcc", level: "advanced" }, false), app);
    expect(r.advancedLocked).toBe(true);
    expect(r.total).toBeGreaterThan(100);
    expect(r.rows.every((x) => x.difficulty === "beginner")).toBe(true);
  });
  it("coders can filter by level across the 1,000-chart HCC library", async () => {
    const all = await withContext(coder, (c) => practiceList(c, coder.userId!, { kind: "hcc" }, true), app);
    expect(all.total).toBeGreaterThanOrEqual(1000);
    const adv = await withContext(coder, (c) => practiceList(c, coder.userId!, { kind: "hcc", level: "advanced" }, true), app);
    expect(adv.rows.every((x) => x.difficulty === "advanced")).toBe(true);
  });
  it("a student cannot open an advanced chart", async () => {
    const id = await firstCase("hcc", "advanced");
    await expect(withContext(student, (c) => startPractice(c, student, id, false), app)).rejects.toBeInstanceOf(PracticeError);
  });
  it("opening a chart creates one self-assigned allocation in learning mode and reuses it", async () => {
    const id = await firstCase("em", "beginner");
    const a = await withContext(student, (c) => startPractice(c, student, id, false), app);
    const b = await withContext(student, (c) => startPractice(c, student, id, false), app);
    expect(b).toBe(a);
    const row = (await owner.query("select assigned_to, assigned_by, ai_mode, status from case_allocations where id = $1", [a])).rows[0];
    expect(row).toMatchObject({ assigned_to: student.userId, assigned_by: student.userId, ai_mode: "learning", status: "assigned" });
  });
  it("random chart picks one the learner has not tried, at the allowed level", async () => {
    const id = await withContext(student, (c) => randomNewChart(c, student.userId!, "surgery", false, "advanced"), app);
    expect(id).toBeTruthy();
    const m = (await owner.query("select difficulty, project_kind from medical_cases where id = $1", [id])).rows[0];
    expect(m).toMatchObject({ difficulty: "beginner", project_kind: "surgery" });
  });
});

describe("simulated internship", () => {
  it("phases run from onboarding to final evaluation", () => {
    const s = new Date("2026-01-01T00:00:00Z"), e = new Date("2026-01-31T00:00:00Z");
    expect(phaseFor(s, e, s).phase.key).toBe("onboarding");
    expect(phaseFor(s, e, new Date("2026-01-12T00:00:00Z")).phase.key).toBe("training");
    expect(phaseFor(s, e, new Date("2026-01-25T00:00:00Z")).phase.key).toBe("production");
    expect(phaseFor(s, e, new Date("2026-03-01T00:00:00Z")).phase.key).toBe("final_evaluation");
  });
  it("a learner can enrol once, and gets no charts during onboarding", async () => {
    const programs = (await owner.query("select id from internship_programs order by duration_days")).rows;
    expect(programs.length).toBe(3);
    await withContext(student, (c) => enrol(c, student, programs[0].id), app);
    await expect(withContext(student, (c) => enrol(c, student, programs[1].id), app)).rejects.toBeInstanceOf(InternshipError);
    await expect(withContext(student, (c) => takeTodaysCharts(c, student, false), app)).rejects.toThrow(/Training phase/);
  });
  it("in the training phase the intern gets today's target of beginner charts, once", async () => {
    const o = await withContext(intern, (c) => internshipOverview(c, intern.userId!), app);
    expect(o.enrollment?.phase.key).toBe("training");
    const before = o.enrollment!.today.length;
    const n = await withContext(intern, (c) => takeTodaysCharts(c, intern, true), app);
    expect(n).toBe(Math.max(0, o.enrollment!.target - before));
    const rows = (await owner.query(
      `select m.difficulty, a.ai_mode from case_allocations a join medical_cases m on m.id = a.case_id
       where a.assigned_to = $1 and a.assigned_by = $1 and a.created_at >= $2`, [intern.userId, started])).rows;
    expect(rows.length).toBe(n);
    expect(rows.every((r) => r.difficulty === "beginner" && r.ai_mode === "learning")).toBe(true);
    expect(await withContext(intern, (c) => takeTodaysCharts(c, intern, true), app)).toBe(0);
  });
  it("the daily log needs a real sentence and marks attendance", async () => {
    await expect(withContext(intern, (c) => logToday(c, intern, { summary: "ok" }), app)).rejects.toThrow();
    await withContext(intern, (c) => logToday(c, intern, { summary: "Coded three HCC charts and reviewed MEAT for CKD." }), app);
    const att = (await owner.query(
      `select a.status from internship_attendance a join internship_enrollments e on e.id = a.enrollment_id where e.intern_id = $1 and a.day = current_date`, [intern.userId])).rows[0];
    expect(att?.status).toBe("present");
  });
});

describe("lesson quizzes", () => {
  it("learners read questions without answers, and cannot read the answer table", async () => {
    const d = await withContext(student, (c) => lessonForPlayer(c, "terms", "word-building", student.userId!), app);
    expect(d?.checks.length).toBeGreaterThan(0);
    expect(Object.keys(d!.checks[0]).sort()).toEqual(["choices", "id", "prompt"]);
    const direct = await withContext(student, (c) => c.query("select count(*)::int n from lesson_checks"), app);
    expect(direct.rows[0].n).toBe(0);
  });
  it("grading returns the result, records progress and keeps the best score", async () => {
    const d = await withContext(student, (c) => lessonForPlayer(c, "terms", "word-building", student.userId!), app);
    const key = (await owner.query("select id, answer_index from lesson_checks where lesson_id = $1", [d!.lessonId])).rows;
    const right = Object.fromEntries(key.map((k) => [k.id, k.answer_index]));
    const wrong = Object.fromEntries(key.map((k) => [k.id, (k.answer_index + 1) % 3]));
    const r1 = await withContext(student, (c) => gradeLesson(c, { lessonId: d!.lessonId, answers: right }), app);
    expect(r1.every((x) => x.isCorrect)).toBe(true);
    const r2 = await withContext(student, (c) => gradeLesson(c, { lessonId: d!.lessonId, answers: wrong }), app);
    expect(r2.every((x) => !x.isCorrect)).toBe(true);
    const p = (await owner.query("select status, score from lesson_progress where user_id = $1 and lesson_id = $2", [student.userId, d!.lessonId])).rows[0];
    expect(p.status).toBe("completed");
    expect(Number(p.score)).toBe(100);
  });
  it("rejects answers that are not for real question ids", async () => {
    const d = await withContext(student, (c) => lessonForPlayer(c, "terms", "word-building", student.userId!), app);
    await expect(withContext(student, (c) => gradeLesson(c, { lessonId: d!.lessonId, answers: { "not-a-uuid": 0 } }), app)).rejects.toThrow();
  });
});
