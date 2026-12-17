import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { withContext, type DbContext } from "@/lib/db/pool";
import { appPool, ownerPool, userCtx } from "../helpers";

let app: Pool, owner: Pool;
let lumenStudent: DbContext, harbourStudent: DbContext, lumenAdmin: DbContext, superAdmin: DbContext, auditor: DbContext;
let lumenInst: string, harbourInst: string;

beforeAll(async () => {
  app = appPool(); owner = ownerPool();
  const ls = await userCtx(owner, "student@lumenridge.demo.medcodeiq.test");
  const hs = await userCtx(owner, "student@harbourline.demo.medcodeiq.test");
  const la = await userCtx(owner, "admin@lumenridge.demo.medcodeiq.test");
  const sa = await userCtx(owner, "superadmin@demo.medcodeiq.test");
  const au = await userCtx(owner, "auditor@lumenridge.demo.medcodeiq.test");
  lumenInst = ls.institutionId; harbourInst = hs.institutionId;
  lumenStudent = { userId: ls.userId, institutionId: ls.institutionId };
  harbourStudent = { userId: hs.userId, institutionId: hs.institutionId };
  lumenAdmin = { userId: la.userId, institutionId: la.institutionId };
  superAdmin = { userId: sa.userId, institutionId: sa.institutionId, isPlatformAdmin: true };
  auditor = { userId: au.userId, institutionId: au.institutionId, answerAccess: true };
});
afterAll(async () => { await app.end(); await owner.end(); });

describe("database role", () => {
  it("runtime role cannot bypass RLS and does not own tables", async () => {
    const { rows } = await app.query(`select rolbypassrls, rolsuper from pg_roles where rolname = current_user`);
    expect(rows[0]).toEqual({ rolbypassrls: false, rolsuper: false });
    const own = await app.query(`select count(*)::int n from pg_tables where schemaname = 'public' and tableowner = current_user`);
    expect(own.rows[0].n).toBe(0);
  });
  it("without request context, tenant tables return nothing", async () => {
    const r = await withContext({ userId: null, institutionId: null }, (c) => c.query("select count(*)::int n from users"), app);
    expect(r.rows[0].n).toBe(0);
  });
});

describe("tenant isolation (row-level security)", () => {
  it("a tenant sees only its own users", async () => {
    const r = await withContext(lumenStudent, (c) => c.query("select distinct institution_id from users"), app);
    expect(r.rows.map((x) => x.institution_id)).toEqual([lumenInst]);
    const h = await withContext(harbourStudent, (c) => c.query("select count(*)::int n from users"), app);
    expect(h.rows[0].n).toBe(1);
  });
  it("cannot read another tenant's notifications by id", async () => {
    const other = await owner.query("select id from notifications where institution_id = $1 limit 1", [harbourInst]);
    const r = await withContext(lumenStudent, (c) => c.query("select * from notifications where id = $1", [other.rows[0].id]), app);
    expect(r.rowCount).toBe(0);
  });
  it("cannot insert rows into another tenant", async () => {
    await expect(withContext(lumenStudent, (c) => c.query(
      `insert into notifications(institution_id, user_id, kind, title, body) values ($1,$2,'x','x','x')`, [harbourInst, harbourStudent.userId]), app))
      .rejects.toThrow(/row-level security/);
  });
  it("cannot move a row into another tenant via update", async () => {
    await expect(withContext(lumenAdmin, (c) => c.query(`update batches set institution_id = $1`, [harbourInst]).then(() =>
      c.query(`insert into batches(institution_id, name) values ($1, 'x')`, [harbourInst])), app)).rejects.toThrow(/row-level security/);
  });
  it("super admin (platform context) sees every tenant", async () => {
    const r = await withContext(superAdmin, (c) => c.query("select count(distinct institution_id)::int n from users"), app);
    expect(r.rows[0].n).toBe(3);
  });
  it("shared platform projects are readable by all tenants but not writable by tenant admins", async () => {
    const r = await withContext(lumenAdmin, (c) => c.query("select count(*)::int n from projects where institution_id is null"), app);
    expect(r.rows[0].n).toBe(14);
    const u = await withContext(lumenAdmin, (c) => c.query("update projects set status = 'archived' where code = 'PRJ-HCC-01' and institution_id is null"), app);
    expect(u.rowCount).toBe(0);
  });
  it("a tenant project is invisible to other tenants", async () => {
    await withContext(lumenAdmin, (c) => c.query(
      `insert into projects(institution_id, code, name, fictional_client, specialty, kind, description, scope_of_work)
       values ($1,'PRJ-LUM-01','Lumen only','Test Client (fictional)','x','hcc','desc text','scope text')`, [lumenInst]), app);
    const h = await withContext(harbourStudent, (c) => c.query("select count(*)::int n from projects where code = 'PRJ-LUM-01'"), app);
    expect(h.rows[0].n).toBe(0);
    const l = await withContext(lumenStudent, (c) => c.query("select count(*)::int n from projects where code = 'PRJ-LUM-01'"), app);
    expect(l.rows[0].n).toBe(1);
  });
});

describe("answer-key protection", () => {
  beforeAll(async () => {
    const { rows } = await owner.query(
      `insert into medical_cases(case_code, project_kind, specialty, encounter_type, place_of_service, difficulty, synthetic_patient_id, patient_name, patient_sex, patient_age, encounter_date, provider_specialty)
       values ('TST-0001','hcc','Internal medicine','office','11','beginner','SYN-PT-000001','Test Patient (fictional)','F',67,'2026-03-02','Internal medicine') returning id`);
    await owner.query(`insert into reference_answers(case_id, code_system, code, sequence, is_primary, rationale) values ($1,'ICD10CM','E11.9',1,true,'test')`, [rows[0].id]);
  });
  it("coders cannot read reference answers even with a direct query", async () => {
    const r = await withContext(lumenStudent, (c) => c.query("select * from reference_answers"), app);
    expect(r.rowCount).toBe(0);
  });
  it("auditor context with verified answer access can read them", async () => {
    const r = await withContext(auditor, (c) => c.query("select code from reference_answers"), app);
    expect(r.rows.map((x) => x.code)).toContain("E11.9");
  });
  it("nobody but the platform can write answer keys", async () => {
    await expect(withContext(auditor, (c) => c.query(`update reference_answers set code = 'Z00.00'`).then((r) => { if (r.rowCount) throw new Error("updated"); return c.query(`insert into reference_answers(case_id, code_system, code, sequence, rationale) select case_id,'ICD10CM','Z00.00',2,'x' from reference_answers limit 1`); }), app))
      .rejects.toThrow(/row-level security/);
  });
  it("the public question view exposes no answer columns", async () => {
    const r = await app.query(`select column_name from information_schema.columns where table_name = 'assessment_questions_public'`);
    const cols = r.rows.map((x) => x.column_name);
    expect(cols).not.toContain("answer"); expect(cols).not.toContain("explanation");
  });
});

describe("integrity constraints", () => {
  it("rejects storing a CPT release without a licence", async () => {
    await expect(owner.query(`insert into code_set_releases(code_system, version_label, source_name, effective_date, licence_status) values ('CPT','2026','AMA','2026-01-01','unlicensed')`))
      .rejects.toThrow(/check constraint/);
  });
  it("rejects non-fictional medical cases", async () => {
    await expect(owner.query(`insert into medical_cases(case_code, project_kind, specialty, encounter_type, place_of_service, difficulty, synthetic_patient_id, patient_name, patient_sex, patient_age, encounter_date, provider_specialty, is_fictional)
      values ('TST-0002','em','x','office','11','beginner','SYN','n','M',40,'2026-01-01','x', false)`)).rejects.toThrow(/check constraint/);
  });
  it("audit trail is append-only, even for the owner", async () => {
    await owner.query(`insert into audit_trail(action) values ('test.event')`);
    await expect(owner.query(`update audit_trail set action = 'tampered'`)).rejects.toThrow(/append-only/);
    await expect(owner.query(`delete from audit_trail`)).rejects.toThrow(/append-only/);
  });
  it("runtime role has no update/delete privilege on the audit trail", async () => {
    await expect(withContext(superAdmin, (c) => c.query(`delete from audit_trail`), app)).rejects.toThrow(/permission denied/);
  });
});

describe("branding settings isolation", () => {
  const input = (name: string) => ({ appName: name, companyName: null, tagline: null, logoDataUrl: null, primaryColor: "#14365C", primaryHover: "#0E2845",
    accentColor: "#0B7A70", highlightColor: "#F4A259", loginHeadline: null, loginSubtext: null, certificateSignatory: null, certificateTitle: null, reportFooter: null, emailFooter: null });
  it("anyone can read the platform default; an institution admin cannot change it", async () => {
    const { readBranding, saveBranding } = await import("@/lib/branding/service");
    const r = await withContext({ userId: null, institutionId: null }, (c) => readBranding(c, null), app);
    expect(r.platform.appName).toBe("Medical Coding Platform");
    await expect(withContext(lumenAdmin, (c) => saveBranding(c, lumenAdmin, "platform", input("Hijacked")), app)).rejects.toThrow();
    const after = await withContext({ userId: null, institutionId: null }, (c) => readBranding(c, null), app);
    expect(after.platform.appName).toBe("Medical Coding Platform");
  });
  it("an institution override is visible only to that institution", async () => {
    const { readBranding, saveBranding, resetInstitutionBranding } = await import("@/lib/branding/service");
    await withContext(lumenAdmin, (c) => saveBranding(c, lumenAdmin, "institution", input("Lumenridge Academy")), app);
    const mine = await withContext(lumenAdmin, (c) => readBranding(c, lumenInst), app);
    expect(mine.effective.appName).toBe("Lumenridge Academy");
    const other = await withContext(harbourStudent, (c) => readBranding(c, lumenInst), app);
    expect(other.effective.appName).toBe("Medical Coding Platform");
    await withContext(lumenAdmin, (c) => resetInstitutionBranding(c, lumenAdmin), app);
    expect((await withContext(lumenAdmin, (c) => readBranding(c, lumenInst), app)).override).toBeNull();
  });
});
