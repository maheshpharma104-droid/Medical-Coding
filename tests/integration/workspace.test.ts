import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { withContext, type DbContext } from "@/lib/db/pool";
import * as ws from "@/lib/services/workspace";
import { appPool, ownerPool, userCtx } from "../helpers";

let app: Pool, owner: Pool, coder: DbContext, student: DbContext, otherStudent: DbContext;
const alloc = async (ctx: DbContext, caseCode: string) =>
  (await owner.query(`select a.id from case_allocations a join medical_cases m on m.id = a.case_id where m.case_code = $1 and a.assigned_to = $2`, [caseCode, ctx.userId])).rows[0]?.id as string;
const L = (code: string, primary = false, system: "ICD10CM" | "SYNTH_CPT" = "ICD10CM", modifiers: string[] = []) => ({ system, code, primary, modifiers, units: 1, evidence: "" });

beforeAll(async () => {
  app = appPool(); owner = ownerPool();
  const c = await userCtx(owner, "coder@lumenridge.demo.medcodeiq.test");
  const s = await userCtx(owner, "student@lumenridge.demo.medcodeiq.test");
  const h = await userCtx(owner, "student@harbourline.demo.medcodeiq.test");
  coder = { userId: c.userId, institutionId: c.institutionId };
  student = { userId: s.userId, institutionId: s.institutionId };
  otherStudent = { userId: h.userId, institutionId: h.institutionId };
});
afterAll(async () => { await app.end(); await owner.end(); });

describe("demo seed", () => {
  it("assigns all 9 cases to the coder and only beginner cases to students", async () => {
    const list = (await withContext(coder, (c) => ws.listWorklist(c, coder, { team: false }), app)).filter((r) => !r.case_code.startsWith("TST-"));
    expect(list).toHaveLength(9);
    const sl = await withContext(student, (c) => ws.listWorklist(c, student, { team: false }), app);
    expect(sl.map((r) => r.difficulty)).toEqual(["beginner", "beginner", "beginner"]);
  });
});

describe("code search", () => {
  it("finds codes by synonym, term and code prefix, with release provenance", async () => {
    const r = await withContext(coder, (c) => ws.searchCodes(c, "CKD", "2026-03-11"), app);
    expect(r.map((x) => x.code)).toContain("E11.22");
    const p = await withContext(coder, (c) => ws.searchCodes(c, "N18.3", "2026-03-11", "ICD10CM"), app);
    expect(p[0].code).toBe("N18.3");
    expect(p[0].release).toMatchObject({ version: "FY2026 demo subset", demo: true });
    const s = await withContext(coder, (c) => ws.searchCodes(c, "lap chole", "2026-01-22", "SYNTH_CPT"), app);
    expect(s.map((x) => x.code)).toContain("SYN-P1201");
  });
  it("returns nothing for an encounter date outside the loaded release", async () => {
    const r = await withContext(coder, (c) => ws.searchCodes(c, "hypertension", "2027-01-05", "ICD10CM"), app);
    expect(r).toHaveLength(0);
  });
});

describe("AI suggestions", () => {
  it("suggest from the note without reading the reference answer, and respect the AI mode", async () => {
    const id = await alloc(coder, "EM-0001");
    const r = await withContext(coder, async (c) => {
      const out = await ws.suggestForCase(c, coder, id, { viewTeam: false, advanced: true });
      const access = (await c.query("select current_setting('app.answer_access', true) v")).rows[0].v;
      return { out, access };
    }, app);
    expect(r.out.mode).toBe("learning");
    expect(r.out.suggestions.map((s) => s.code)).toContain("J06.9");
    expect(r.access === "on").toBe(false);
    const adv = await alloc(coder, "SRG-0003");
    const p = await withContext(coder, (c) => ws.suggestForCase(c, coder, adv, { viewTeam: false, advanced: true }), app);
    expect(p.mode).toBe("practice");
    expect(p.suggestions.length).toBeLessThanOrEqual(3);
    await owner.query("update case_allocations set ai_mode = 'assessment' where id = $1", [adv]);
    const off = await withContext(coder, (c) => ws.suggestForCase(c, coder, adv, { viewTeam: false, advanced: true }), app);
    expect(off.suggestions).toHaveLength(0);
    await owner.query("update case_allocations set ai_mode = 'practice' where id = $1", [adv]);
  });
  it("refuses another tenant's case", async () => {
    const id = await alloc(coder, "EM-0001");
    await expect(withContext(otherStudent, (c) => ws.suggestForCase(c, otherStudent, id, { viewTeam: false, advanced: false }), app)).rejects.toThrow();
  });
});

describe("code lookup", () => {
  it("returns hierarchy, inherited-note parents, children and synonyms", async () => {
    const d = await withContext(coder, (c) => ws.codeDetail(c, "ICD10CM", "E11.22", "2026-03-11"), app);
    expect(d?.lineage.map((x) => x.code)).toEqual(["E11", "E11.2"]);
    expect(d?.code.notes.some((n) => n.type === "use_additional")).toBe(true);
    expect(d?.lineage[0].notes.some((n) => n.type === "excludes1")).toBe(true);
    expect(d?.synonyms).toContain("diabetic CKD");
    const h = await withContext(coder, (c) => ws.codeDetail(c, "ICD10CM", "N18.3", "2026-03-11"), app);
    expect(h?.children.map((x) => x.code)).toContain("N18.32");
    expect(await withContext(coder, (c) => ws.codeDetail(c, "ICD10CM", "E11.22", "2027-01-05"), app)).toBeNull();
  });
  it("reports the covered date range", async () => {
    const r = await withContext(coder, (c) => ws.encoderCoverage(c), app);
    expect(r).toEqual({ from: "2025-10-01", to: "2026-09-30" });
  });
});

describe("coding workflow", () => {
  it("save moves the case to in progress and stores the draft", async () => {
    const id = await alloc(coder, "HCC-0001");
    await withContext(coder, (c) => ws.saveDraft(c, coder, id, { lines: [L("E11.22", true), L("I10")], notes: "first pass", elapsedSec: 120 }), app);
    const w = await withContext(coder, (c) => ws.loadWorkspace(c, coder, id, { viewTeam: false, advanced: true }), app);
    expect(w.allocation.status).toBe("in_progress");
    expect(w.lines.map((l) => l.code)).toEqual(["E11.22", "I10"]);
    expect(w.allocation.timeSpentSec).toBe(120);
    expect(w.codeInfo["ICD10CM:E11.22"].desc).toMatch(/diabetic chronic kidney disease/);
  });
  it("submission is refused while validation has errors", async () => {
    const id = await alloc(coder, "HCC-0001");
    const r = await withContext(coder, (c) => ws.submitCase(c, coder, id, { lines: [L("E11.22", true), L("I10"), L("N18.32")], notes: "" }), app);
    expect(r.ok).toBe(false);
    expect(r.alerts.some((a) => a.message.includes("I12"))).toBe(true);
  });
  it("a correct submission scores 100% and the case becomes submitted", async () => {
    const id = await alloc(coder, "HCC-0001");
    const r = await withContext(coder, (c) => ws.submitCase(c, coder, id, { lines: [L("E11.22", true), L("I12.9"), L("N18.32"), L("Z79.4")], notes: "" }), app);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.score).toMatchObject({ accuracyPct: 100, casePass: true });
    const w = await withContext(coder, (c) => ws.loadWorkspace(c, coder, id, { viewTeam: false, advanced: true }), app);
    expect(w.allocation.status).toBe("submitted");
    expect(w.readOnly).toBe(true);
    expect(w.history.map((h) => h.status)).toEqual(["assigned", "in_progress", "submitted"]);
  });
  it("a submitted case cannot be edited", async () => {
    const id = await alloc(coder, "HCC-0001");
    await expect(withContext(coder, (c) => ws.saveDraft(c, coder, id, { lines: [] }), app)).rejects.toThrow(/cannot be edited/);
  });
  it("partial answers get partial credit with per-code feedback", async () => {
    const id = await alloc(coder, "SRG-0003");
    const r = await withContext(coder, (c) => ws.submitCase(c, coder, id, { lines: [L("SYN-P1401", true, "SYNTH_CPT", ["LT"]), L("M17.11")], notes: "" }), app);
    // LT with a right-knee diagnosis is only a warning, so it submits; scoring flags the modifier.
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.score?.accuracyPct).toBe(50);
    expect(r.score?.items.find((i) => i.code === "SYN-P1401")?.status).toBe("modifier_mismatch");
  });
  it("hold, resume and provider query follow the workflow", async () => {
    const id = await alloc(coder, "HCC-0003");
    await withContext(coder, (c) => ws.saveDraft(c, coder, id, { lines: [L("K70.30", true)] }), app);
    await withContext(coder, (c) => ws.holdCase(c, coder, id, "Waiting for lab results"), app);
    await withContext(coder, (c) => ws.resumeCase(c, coder, id), app);
    await withContext(coder, (c) => ws.raiseQuery(c, coder, id, { type: "conflicting", question: "History lists diabetes but the assessment states prediabetes with HbA1c 6.1%. Please clarify: diabetes, prediabetes, other, or unable to determine." }), app);
    const w = await withContext(coder, (c) => ws.loadWorkspace(c, coder, id, { viewTeam: false, advanced: true }), app);
    expect(w.allocation.status).toBe("query_raised");
    expect(w.queries).toHaveLength(1);
    await expect(withContext(coder, (c) => ws.saveDraft(c, coder, id, { lines: [] }), app)).rejects.toThrow(/cannot be edited/);
  });
});

describe("workspace access control", () => {
  it("a student cannot open an advanced case even by id", async () => {
    const id = await alloc(coder, "HCC-0003");
    await expect(withContext(student, (c) => ws.loadWorkspace(c, student, id, { viewTeam: false, advanced: false }), app)).rejects.toThrow(/not found|beginner/i);
  });
  it("another tenant's student cannot see or change the coder's case", async () => {
    const id = await alloc(coder, "EM-0001");
    await expect(withContext(otherStudent, (c) => ws.loadWorkspace(c, otherStudent, id, { viewTeam: true, advanced: true }), app)).rejects.toThrow(/not found/i);
    await expect(withContext(otherStudent, (c) => ws.saveDraft(c, otherStudent, id, { lines: [] }), app)).rejects.toThrow(/not found/i);
  });
  it("a colleague in the same tenant cannot edit someone else's case", async () => {
    const id = await alloc(coder, "EM-0001");
    await expect(withContext(student, (c) => ws.saveDraft(c, student, id, { lines: [] }), app)).rejects.toThrow(/Only the assigned coder/);
  });
  it("coders still cannot read the answer key directly after scoring", async () => {
    const r = await withContext(coder, (c) => c.query("select count(*)::int n from reference_answers"), app);
    expect(r.rows[0].n).toBe(0);
  });
});
