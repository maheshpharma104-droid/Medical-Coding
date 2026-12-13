import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { withContext, type DbContext } from "@/lib/db/pool";
import { login, resolveSession, logout } from "@/lib/auth/service";
import { createProject, setProjectStatus } from "@/lib/services/projects";
import { appPool, ownerPool, userCtx, DEMO_PW } from "../helpers";

let app: Pool, owner: Pool, lead: DbContext, coderId: string, allocationId: string;

beforeAll(async () => {
  app = appPool(); owner = ownerPool();
  const l = await userCtx(owner, "lead@lumenridge.demo.medcodeiq.test");
  coderId = (await userCtx(owner, "coder@lumenridge.demo.medcodeiq.test")).userId;
  lead = { userId: l.userId, institutionId: l.institutionId };
});
afterAll(async () => { await app.end(); await owner.end(); });

describe("case allocation workflow (database-enforced)", () => {
  it("creates an allocation and records initial status history", async () => {
    const caseId = (await owner.query(
      `insert into medical_cases(case_code, project_kind, specialty, encounter_type, place_of_service, difficulty, synthetic_patient_id, patient_name, patient_sex, patient_age, encounter_date, provider_specialty)
       values ('TST-0100','em','Family medicine','office','11','beginner','SYN-PT-000100','Workflow Patient (fictional)','M',52,'2026-05-04','Family medicine') returning id`)).rows[0].id;
    const projectId = (await owner.query(`select id from projects where code = 'PRJ-EM-01'`)).rows[0].id;
    allocationId = await withContext(lead, async (c) => (await c.query(
      `insert into case_allocations(institution_id, project_id, case_id, assigned_to, assigned_by, status, assigned_at) values ($1,$2,$3,$4,$5,'assigned',now()) returning id`,
      [lead.institutionId, projectId, caseId, coderId, lead.userId])).rows[0].id, app);
    const h = await withContext(lead, (c) => c.query(`select from_status, to_status, changed_by from allocation_status_history where allocation_id = $1`, [allocationId]), app);
    expect(h.rows).toEqual([{ from_status: null, to_status: "assigned", changed_by: lead.userId }]);
  });
  it("allows valid transitions and logs each one", async () => {
    for (const st of ["in_progress", "submitted", "under_audit", "rework_required", "resubmitted", "under_audit", "approved", "completed"]) {
      await withContext(lead, (c) => c.query(`update case_allocations set status = $2 where id = $1`, [allocationId, st]), app);
    }
    const h = await withContext(lead, (c) => c.query(`select to_status from allocation_status_history where allocation_id = $1 order by id`, [allocationId]), app);
    expect(h.rows.map((r) => r.to_status)).toEqual(["assigned", "in_progress", "submitted", "under_audit", "rework_required", "resubmitted", "under_audit", "approved", "completed"]);
  });
  it("rejects an invalid transition (completed -> in_progress)", async () => {
    await expect(withContext(lead, (c) => c.query(`update case_allocations set status = 'in_progress' where id = $1`, [allocationId]), app)).rejects.toThrow(/invalid allocation transition/);
  });
  it("rejects an assigned status without an assignee", async () => {
    await expect(withContext(lead, (c) => c.query(`update case_allocations set assigned_to = null where id = $1`, [allocationId]), app)).rejects.toThrow(/check constraint/);
  });
});

describe("authentication service", () => {
  const meta = { ip: "203.0.113.10", userAgent: "vitest" };
  it("signs in with correct credentials and resolves the session", async () => {
    const r = await login({ email: "Coder@Lumenridge.demo.medcodeiq.test ", password: DEMO_PW }, meta, app);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const s = await resolveSession(r.token, app);
    expect(s.roles).toEqual(["professional_coder"]);
    await logout(r.token, app);
    expect(await resolveSession(r.token, app)).toBeNull();
  });
  it("returns the same generic error for unknown email and wrong password", async () => {
    expect(await login({ email: "nobody@example.test", password: "x" }, meta, app)).toEqual({ ok: false, error: "invalid" });
    expect(await login({ email: "trainer@lumenridge.demo.medcodeiq.test", password: "wrong" }, meta, app)).toEqual({ ok: false, error: "invalid" });
  });
  it("rejects malformed input", async () => {
    expect(await login({ email: "not-an-email", password: "" }, meta, app)).toEqual({ ok: false, error: "validation" });
  });
  it("locks the account after 5 failed attempts, even with the right password", async () => {
    const email = "auditor@lumenridge.demo.medcodeiq.test";
    for (let i = 0; i < 5; i++) await login({ email, password: "wrong-" + i }, { ...meta, ip: "203.0.113.20" }, app);
    expect(await login({ email, password: DEMO_PW }, { ...meta, ip: "203.0.113.20" }, app)).toEqual({ ok: false, error: "locked" });
  });
  it("rate-limits repeated attempts on one account", async () => {
    const email = "student@harbourline.demo.medcodeiq.test";
    const results = [];
    for (let i = 0; i < 11; i++) results.push((await login({ email, password: "nope" }, { ...meta, ip: `198.51.100.${i}` }, app)));
    expect(results.at(-1)).toEqual({ ok: false, error: "rate_limited" });
  });
  it("stores only a hash of the session token", async () => {
    const r = await login({ email: "trainer@lumenridge.demo.medcodeiq.test", password: DEMO_PW }, { ...meta, ip: "203.0.113.30" }, app);
    if (!r.ok) throw new Error("login failed");
    const found = await owner.query(`select count(*)::int n from sessions where token_hash = convert_to($1, 'UTF8')`, [r.token]);
    expect(found.rows[0].n).toBe(0);
  });
  it("writes an audit-trail entry on sign-in", async () => {
    const n = await owner.query(`select count(*)::int n from audit_trail where action = 'auth.login'`);
    expect(n.rows[0].n).toBeGreaterThanOrEqual(2);
  });
});

describe("project service", () => {
  it("requires the client name to be labelled fictional", async () => {
    await expect(withContext(lead, (c) => createProject(c, lead, { code: "PRJ-X-01", name: "Real client", fictionalClient: "Acme Hospital", specialty: "x", kind: "em", description: "long enough desc", scope: "long enough scope" }), app))
      .rejects.toThrow(/fictional/);
  });
  it("creates a draft tenant project and audits it", async () => {
    const p = await withContext(lead, (c) => createProject(c, lead, { code: "prj-lead-01", name: "Lead project", fictionalClient: "Oakline Clinic (fictional)", specialty: "Cardiology", kind: "cardiology", description: "A test project", scope: "Scope for testing", quality: "95" }), app);
    expect(p.code).toBe("PRJ-LEAD-01");
    const a = await owner.query(`select count(*)::int n from audit_trail where action = 'project.created' and entity_id = $1`, [p.id]);
    expect(a.rows[0].n).toBe(1);
    expect(await withContext(lead, (c) => setProjectStatus(c, lead, p.id, "active"), app)).toEqual({ ok: true });
  });
  it("reports read_only when a tenant tries to change a platform template", async () => {
    const id = (await owner.query(`select id from projects where code = 'PRJ-SURG-01' and institution_id is null`)).rows[0].id;
    expect(await withContext(lead, (c) => setProjectStatus(c, lead, id, "archived"), app)).toEqual({ ok: false, reason: "read_only" });
  });
});
