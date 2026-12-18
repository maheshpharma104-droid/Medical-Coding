/* Seeds the demo code subset, fictional cases and demo worklist allocations. Idempotent. */
import type { Client } from "pg";
import { ICD10CM_DEMO, ICD10CM_DEMO_RELEASE, SYNTHETIC_PROCEDURES, HCPCS_MODIFIERS, type DemoCode } from "./demo-codes";
import { DEMO_CASES, demoAiMode } from "./demo-cases";
import { generateCharts, GENERATOR_VERSION } from "./chart-generator";

async function upsertRelease(c: Client, r: { system: string; version: string; source: string; url: string | null; effective: string; expires: string | null; licence: string; notes: string }) {
  const { rows } = await c.query(
    `insert into code_set_releases(code_system, version_label, source_name, source_url, effective_date, expiration_date, validation_status, licence_status, is_demo_subset, notes)
     values ($1,$2,$3,$4,$5,$6,'validated',$7,true,$8)
     on conflict (code_system, version_label) do update set source_name=excluded.source_name, notes=excluded.notes, effective_date=excluded.effective_date, expiration_date=excluded.expiration_date
     returning id`, [r.system, r.version, r.source, r.url, r.effective, r.expires, r.licence, r.notes]);
  return rows[0].id as string;
}

async function loadCodes(c: Client, releaseId: string, codes: DemoCode[]) {
  await c.query("delete from codes where release_id = $1", [releaseId]);
  for (const x of codes) {
    const { rows } = await c.query(
      `insert into codes(release_id, code, long_desc, parent_code, is_billable, attributes) values ($1,$2,$3,$4,$5,$6) returning id`,
      [releaseId, x.code, x.desc, x.parent ?? null, x.billable, JSON.stringify(x.attrs ?? {})]);
    for (const n of x.notes ?? []) await c.query(`insert into code_notes(code_id, note_type, text, ref_codes) values ($1,$2,$3,$4)`, [rows[0].id, n.type, n.text, n.refs ?? []]);
    for (const s of x.synonyms ?? []) await c.query(`insert into code_synonyms(code_id, term) values ($1,$2)`, [rows[0].id, s]);
  }
  await c.query("update code_set_releases set record_count = $2, imported_at = now() where id = $1", [releaseId, codes.length]);
}

export async function seedDemoCoding(c: Client, tenantIds: Record<string, string>) {
  const icd = await upsertRelease(c, { system: "ICD10CM", version: ICD10CM_DEMO_RELEASE.version, source: ICD10CM_DEMO_RELEASE.source, url: "https://www.cms.gov/medicare/coding-billing/icd-10-codes", effective: ICD10CM_DEMO_RELEASE.effective, expires: ICD10CM_DEMO_RELEASE.expires, licence: "public_domain", notes: ICD10CM_DEMO_RELEASE.notes });
  await loadCodes(c, icd, ICD10CM_DEMO);
  const syn = (await c.query(`select id from code_set_releases where code_system='SYNTH_CPT' and version_label='Synthetic demo set v1'`)).rows[0].id;
  await loadCodes(c, syn, SYNTHETIC_PROCEDURES);
  const hcpcs = await upsertRelease(c, { system: "HCPCS", version: "Anatomic modifiers demo subset", source: "CMS HCPCS Level II modifiers (RT, LT) entered manually", url: null, effective: "2025-01-01", expires: null, licence: "public_domain", notes: "Two modifiers only, for laterality exercises. Full HCPCS import in Phase 3." });
  await loadCodes(c, hcpcs, HCPCS_MODIFIERS);

  const library = [...DEMO_CASES.map((k) => ({ k, gen: 'handwritten-demo-v1' })), ...generateCharts().map((k) => ({ k, gen: GENERATOR_VERSION }))];
  for (const { k, gen } of library) {
    const { rows } = await c.query(
      `insert into medical_cases(case_code, project_kind, specialty, encounter_type, place_of_service, difficulty, synthetic_patient_id, patient_name, patient_sex, patient_age, encounter_date, provider_specialty, teaching_points, has_query_opportunity, review_status, generator_version)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'draft',$15)
       on conflict (case_code) do update set specialty=excluded.specialty, encounter_type=excluded.encounter_type, place_of_service=excluded.place_of_service, difficulty=excluded.difficulty,
         patient_name=excluded.patient_name, patient_age=excluded.patient_age, encounter_date=excluded.encounter_date, teaching_points=excluded.teaching_points, has_query_opportunity=excluded.has_query_opportunity, project_kind=excluded.project_kind, synthetic_patient_id=excluded.synthetic_patient_id, patient_sex=excluded.patient_sex, provider_specialty=excluded.provider_specialty, generator_version=excluded.generator_version
       returning id`,
      [k.code, k.kind, k.specialty, k.encounterType, k.pos, k.difficulty, k.patientId, k.patient, k.sex, k.age, k.date, k.provider, k.teaching, k.query, gen]);
    const caseId = rows[0].id;
    await c.query("delete from clinical_documents where case_id = $1", [caseId]);
    for (const [i, d] of k.docs.entries()) await c.query(`insert into clinical_documents(case_id, doc_type, title, authored_on, sections, sort_order) values ($1,$2,$3,$4,$5,$6)`, [caseId, d.type, d.title, d.date, JSON.stringify(d.sections), i]);
    await c.query("delete from reference_answers where case_id = $1", [caseId]);
    const sets = [k.answer, ...(k.alternatives ?? [])];
    for (const [si, set] of sets.entries()) for (const [i, a] of set.entries())
      await c.query(`insert into reference_answers(case_id, answer_set, code_system, code, sequence, is_primary, modifiers, evidence, rationale) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [caseId, si + 1, a.system, a.code, i + 1, !!a.primary, a.modifiers ?? [], a.evidence ?? null, a.rationale]);
  }

  // Demo allocations: every case to the demo coder; beginner cases to the demo students.
  const assign = async (email: string, filter: (k: typeof DEMO_CASES[number]) => boolean) => {
    const u = (await c.query("select id, institution_id from users where email = $1", [email])).rows[0];
    if (!u) return 0;
    const lead = (await c.query(`select u.id from users u join user_roles r on r.user_id = u.id where u.institution_id = $1 and r.role_key in ('team_lead','institution_admin') order by r.role_key desc limit 1`, [u.institution_id])).rows[0]?.id ?? null;
    let n = 0;
    for (const [i, k] of DEMO_CASES.filter(filter).entries()) {
      const caseId = (await c.query("select id from medical_cases where case_code = $1", [k.code])).rows[0].id;
      const projectId = (await c.query("select id from projects where code = $1 and institution_id is null", [k.projectCode])).rows[0].id;
      const exists = await c.query("select 1 from case_allocations where case_id = $1 and assigned_to = $2", [caseId, u.id]);
      if (exists.rowCount) { await c.query("update case_allocations set ai_mode = $3 where case_id = $1 and assigned_to = $2", [caseId, u.id, demoAiMode(k)]); continue; }
      await c.query(
        `insert into case_allocations(institution_id, project_id, case_id, assigned_to, assigned_by, priority, status, assigned_at, due_at, ai_mode)
         values ($1,$2,$3,$4,$5,$6,'assigned', now(), now() + make_interval(days => $7), $8)`,
        [u.institution_id, projectId, caseId, u.id, lead, i % 4 === 0 ? "high" : "normal", 2 + (i % 3), demoAiMode(k)]);
      n++;
    }
    return n;
  };
  // Simulated internship programmes (platform-wide) and a demo intern part-way through a 30-day programme.
  const PROGRAMS = [
    { name: "Foundation internship", days: 30, cases: 75, desc: "Four weeks on HCC, E/M and surgery charts: guidelines, training, an accuracy check and two weeks of production." },
    { name: "Professional internship", days: 60, cases: 180, desc: "Eight weeks with a longer production phase and harder charts. Builds speed and consistency." },
    { name: "Advanced internship", days: 90, cases: 300, desc: "Twelve weeks at production pace across all three specialties, ending with a full evaluation." },
  ];
  for (const pg of PROGRAMS) {
    await c.query(
      `insert into internship_programs(institution_id, name, duration_days, description, min_cases, min_accuracy_pct, min_attendance_pct)
       select null, $1, $2, $3, $4, 90, 80 where not exists (select 1 from internship_programs where institution_id is null and name = $1)`, [pg.name, pg.days, pg.desc, pg.cases]);
  }
  const intern = (await c.query(`select id, institution_id from users where email = 'intern@lumenridge.demo.medcodeiq.test'`)).rows[0];
  if (intern && !(await c.query(`select 1 from internship_enrollments where intern_id = $1`, [intern.id])).rowCount) {
    const prog = (await c.query(`select id from internship_programs where institution_id is null and duration_days = 30 limit 1`)).rows[0];
    const trainer = (await c.query(`select id from users where email = 'trainer@lumenridge.demo.medcodeiq.test'`)).rows[0]?.id ?? null;
    const en = (await c.query(
      `insert into internship_enrollments(program_id, institution_id, intern_id, trainer_id, phase, starts_on, ends_on)
       values ($1,$2,$3,$4,'training', current_date - 11, current_date + 19) returning id`, [prog.id, intern.institution_id, intern.id, trainer])).rows[0].id;
    const LOGS = [
      [10, "Read the HCC project SOP and the MEAT lesson. Set up my workspace.", "Good start. Keep the SOP open while you code this week."],
      [9, "Finished the body systems lessons. The heart diagram helped with heart failure types.", null],
      [7, "Guidelines quizzes: missed the I12.9 question at first, now clear.", "Correct: hypertension plus CKD always goes to I12.9 or I13.0."],
      [4, "First 3 training charts. Forgot Z79.4 on one diabetes chart.", "Medication list check: add it to your routine."],
      [2, "3 charts, 100% on two. E/M levels still slow.", null],
    ] as const;
    for (const [ago, summary, fb] of LOGS) {
      await c.query(`insert into internship_daily_logs(enrollment_id, institution_id, day, summary, mentor_feedback) values ($1,$2,current_date - $3::int,$4,$5)`, [en, intern.institution_id, ago, summary, fb]);
    }
    for (let ago = 11; ago >= 1; ago--) {
      const dow = new Date(Date.now() - ago * 86400000).getDay();
      if (dow === 0 || dow === 6) continue;
      await c.query(`insert into internship_attendance(enrollment_id, institution_id, day, status) values ($1,$2,current_date - $3::int,$4)`, [en, intern.institution_id, ago, ago === 6 ? "leave" : "present"]);
    }
  }

  const a = await assign("coder@lumenridge.demo.medcodeiq.test", () => true);
  const b = await assign("student@lumenridge.demo.medcodeiq.test", (k) => k.difficulty === "beginner");
  const d = await assign("student@harbourline.demo.medcodeiq.test", (k) => k.difficulty === "beginner");
  return { codes: ICD10CM_DEMO.length + SYNTHETIC_PROCEDURES.length + HCPCS_MODIFIERS.length, cases: library.length, allocations: a + b + d, tenants: Object.keys(tenantIds).length };
}
