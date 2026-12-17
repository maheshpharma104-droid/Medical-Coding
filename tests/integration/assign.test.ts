import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { withContext, type DbContext } from "@/lib/db/pool";
import { assignCharts, assignmentData, specialtyDetail, specialtyOverview } from "@/lib/services/specialties";
import { appPool, ownerPool, userCtx } from "../helpers";

const started = new Date();
let app: Pool, owner: Pool, lead: DbContext, student: DbContext, intern: DbContext, coder: DbContext, other: DbContext;
const caseId = async (code: string) => (await owner.query("select id from medical_cases where case_code = $1", [code])).rows[0].id as string;
const cases = async (kind: string, level?: string) => (await owner.query(
  `select id, case_code from medical_cases where project_kind = $1 and case_code not like 'TST-%' and generator_version = 'handwritten-demo-v1' ${level ? "and difficulty = $2" : ""} order by case_code`, level ? [kind, level] : [kind])).rows;

beforeAll(async () => {
  app = appPool(); owner = ownerPool();
  const ctx = async (e: string) => { const u = await userCtx(owner, e); return { userId: u.userId, institutionId: u.institutionId }; };
  lead = await ctx("lead@lumenridge.demo.medcodeiq.test");
  student = await ctx("student@lumenridge.demo.medcodeiq.test");
  intern = await ctx("intern@lumenridge.demo.medcodeiq.test");
  coder = await ctx("coder@lumenridge.demo.medcodeiq.test");
  other = await ctx("student@harbourline.demo.medcodeiq.test");
});
afterAll(async () => {
  await owner.query("delete from case_allocations where assigned_by = $1 and assigned_to = any($2) and created_at >= $3", [lead.userId, [intern.userId, student.userId], started]);
  await owner.query("delete from notifications where user_id = any($1) and kind = 'assignment' and created_at >= $2", [[intern.userId, student.userId], started]);
  await app.end(); await owner.end();
});

describe("specialties", () => {
  it("lists every specialty with live counts; HCC, E/M and Surgery are open", async () => {
    const list = await withContext(coder, (c) => specialtyOverview(c, coder.userId!), app);
    expect(list.filter((x) => x.active).map((x) => x.key)).toEqual(expect.arrayContaining(["em", "hcc", "surgery"]));
    const hcc = list.find((x) => x.key === "hcc")!;
    expect(hcc.todo + hcc.done).toBeGreaterThanOrEqual(3);
  });
  it("specialty page shows courses, my charts and nothing from other users", async () => {
    const d = (await withContext(student, (c) => specialtyDetail(c, "hcc", student.userId!), app))!;
    expect(d.courses.map((c) => c.slug)).toContain("hcc-risk-adjustment");
    expect(d.mine.every((m) => m.difficulty === "beginner")).toBe(true);
    expect(await withContext(student, (c) => specialtyDetail(c, "nope", student.userId!), app)).toBeNull();
  });
});

describe("assign charts", () => {
  it("offers only own-institution people who can code charts, and the demo batch", async () => {
    const d = await withContext(lead, (c) => assignmentData(c, lead, "PRJ-HCC-01"), app);
    const emails = d.learners.map((l) => l.email);
    expect(emails).toContain("intern@lumenridge.demo.medcodeiq.test");
    expect(emails).not.toContain("student@harbourline.demo.medcodeiq.test");
    expect(emails).not.toContain("provider@lumenridge.demo.medcodeiq.test");
    expect(emails).not.toContain("billing@lumenridge.demo.medcodeiq.test");
    expect(d.batches.some((b) => b.name.startsWith("Batch A"))).toBe(true);
    expect(d.charts.length).toBeGreaterThan(0);
  });
  it("assigns, notifies, audits and skips duplicates", async () => {
    const hcc = await cases("hcc");
    const input = { projectCode: "PRJ-HCC-01", caseIds: hcc.map((k) => k.id), userIds: [intern.userId], mode: "everyone", dueDays: 5, aiMode: "learning", priority: "high" };
    const r1 = await withContext(lead, (c) => assignCharts(c, lead, input), app);
    expect(r1.created).toBe(hcc.length);
    const n = await owner.query("select title from notifications where user_id = $1 and kind = 'assignment'", [intern.userId]);
    expect(n.rows[0].title).toMatch(/new HCC Risk Adjustment chart/);
    const a = await owner.query("select 1 from audit_trail where actor_id = $1 and action = 'allocation.assign'", [lead.userId]);
    expect(a.rowCount).toBeGreaterThan(0);
    const r2 = await withContext(lead, (c) => assignCharts(c, lead, input), app);
    expect(r2.created).toBe(0);
    expect(r2.skipped.every((x) => x.reason === "already has this chart open")).toBe(true);
  });
  it("gives students beginner charts only", async () => {
    const adv = (await cases("surgery")).filter(Boolean);
    const r = await withContext(lead, (c) => assignCharts(c, lead, { projectCode: "PRJ-SURG-01", caseIds: adv.map((k) => k.id), userIds: [student.userId], mode: "everyone", dueDays: 3, aiMode: "practice", priority: "normal" }), app);
    expect(r.skipped.some((x) => /beginner charts only/.test(x.reason))).toBe(true);
  });
  it("refuses people from another institution and charts from another specialty", async () => {
    const em = await cases("em");
    await expect(withContext(lead, (c) => assignCharts(c, lead, { projectCode: "PRJ-HCC-01", caseIds: [em[0].id], userIds: [intern.userId], mode: "share", dueDays: 3, aiMode: "practice", priority: "normal" }), app)).rejects.toThrow(/specialty/);
    const hcc = await cases("hcc");
    await expect(withContext(lead, (c) => assignCharts(c, lead, { projectCode: "PRJ-HCC-01", caseIds: [hcc[0].id], userIds: [other.userId], mode: "share", dueDays: 3, aiMode: "practice", priority: "normal" }), app)).rejects.toThrow(/institution/);
  });
  it("rejects bad input", async () => {
    await expect(withContext(lead, (c) => assignCharts(c, lead, { projectCode: "PRJ-HCC-01", caseIds: [], userIds: [intern.userId], mode: "share", dueDays: 3, aiMode: "practice", priority: "normal" }), app)).rejects.toThrow();
    void caseId;
  });
});
