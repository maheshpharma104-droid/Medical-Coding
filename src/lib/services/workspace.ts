/* Coding workspace business logic: worklist, case loading, code search, drafts, validation,
 * hold/query, submission and preliminary scoring. No Next.js imports (testable directly).
 * Callers must already hold worklist.own (or worklist.view_team for read-only access). */
import { z } from "zod";
import type { PoolClient } from "pg";
import { recordAudit, type DbContext } from "../db/pool";
import type { CodeInfo, CodeLine, CodeSystem, Alert } from "../coding/types";
import { validateCoding, hasBlockingErrors } from "../coding/validate";
import { scoreSubmission, type RefLine, type ScoreResult } from "../coding/score";
import { suggestCodes, type AiMode, type SuggestCandidate, type SuggestResult } from "../coding/suggest";

export const CodeLineInput = z.object({
  system: z.enum(["ICD10CM", "SYNTH_CPT"]),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9.\-]{2,16}$/),
  primary: z.boolean(),
  modifiers: z.array(z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2}$/)).max(4).default([]),
  units: z.number().int().min(1).max(99).default(1),
  evidence: z.string().max(500).default(""),
});
export const SaveInput = z.object({
  lines: z.array(CodeLineInput).max(40),
  notes: z.string().max(4000).default(""),
  elapsedSec: z.number().int().min(0).max(3600).default(0),
});

export class WorkflowError extends Error { constructor(message: string, public code = "workflow") { super(message); } }

export interface WorkspaceCase {
  allocation: { id: string; status: string; priority: string; dueAt: string | null; timeSpentSec: number; aiMode: string; projectCode: string; projectName: string; assignedTo: string | null; assigneeName: string | null };
  case: { id: string; code: string; kind: string; specialty: string; encounterType: string; pos: string; difficulty: string; patientId: string; patient: string; sex: string; age: number; date: string; provider: string; hasQueryOpportunity: boolean };
  documents: { id: string; type: string; title: string; date: string; sections: { heading: string; text: string }[] }[];
  lines: CodeLine[]; notes: string; attempt: number;
  validation: Alert[] | null; score: ScoreResult | null;
  history: { status: string; at: string; by: string | null }[];
  queries: { id: string; type: string; question: string; status: string; at: string }[];
  readOnly: boolean;
  isMine: boolean;
  codeInfo: Record<string, CodeInfo>;
}

const EDITABLE = new Set(["assigned", "in_progress", "rework_required"]);

export async function listWorklist(c: PoolClient, ctx: DbContext, opts: { team: boolean }) {
  const { rows } = await c.query(
    `select a.id, a.status, a.priority, a.assigned_at, a.due_at, a.time_spent_sec, m.case_code, m.specialty, m.encounter_type, m.difficulty,
       p.code project_code, p.name project_name, u.full_name assignee,
       (select (s.auto_score->>'accuracyPct')::numeric from coding_submissions s where s.allocation_id = a.id and s.state = 'submitted' order by attempt_no desc limit 1) score
     from case_allocations a join medical_cases m on m.id = a.case_id join projects p on p.id = a.project_id left join users u on u.id = a.assigned_to
     where ${opts.team ? "true" : "a.assigned_to = $1"}
     order by case a.status when 'rework_required' then 0 when 'in_progress' then 1 when 'assigned' then 2 else 3 end, a.due_at nulls last, m.case_code`,
    opts.team ? [] : [ctx.userId]);
  return rows;
}

async function getAllocation(c: PoolClient, id: string) {
  const r = await c.query(
    `select a.*, p.code project_code, p.name project_name, u.full_name assignee_name from case_allocations a
     join projects p on p.id = a.project_id left join users u on u.id = a.assigned_to where a.id = $1`, [id]);
  return r.rows[0] ?? null;
}

function assertAccess(alloc: { assigned_to: string } | null, ctx: DbContext, canViewTeam: boolean, mustOwn: boolean) {
  if (!alloc) throw new WorkflowError("Case not found.", "not_found");
  const own = alloc.assigned_to === ctx.userId;
  if (mustOwn && !own) throw new WorkflowError("Only the assigned coder can change this case.", "forbidden");
  if (!own && !canViewTeam) throw new WorkflowError("Case not found.", "not_found");
}

export async function loadWorkspace(c: PoolClient, ctx: DbContext, allocationId: string, perms: { viewTeam: boolean; advanced: boolean }): Promise<WorkspaceCase> {
  const id = z.string().uuid().parse(allocationId);
  const a = await getAllocation(c, id);
  assertAccess(a, ctx, perms.viewTeam, false);
  const m = (await c.query("select * from medical_cases where id = $1", [a.case_id])).rows[0];
  if (m.difficulty !== "beginner" && !perms.advanced) throw new WorkflowError("Your plan or role gives access to beginner cases only.", "forbidden");
  const docs = (await c.query("select id, doc_type, title, authored_on, sections from clinical_documents where case_id = $1 order by sort_order", [m.id])).rows;
  const sub = (await c.query("select * from coding_submissions where allocation_id = $1 order by attempt_no desc limit 1", [id])).rows[0];
  const lines = sub ? (await c.query("select code_system, code, is_primary, modifiers, units, evidence from submitted_codes where submission_id = $1 order by sequence", [sub.id])).rows : [];
  const history = (await c.query(`select h.to_status, h.changed_at, u.full_name from allocation_status_history h left join users u on u.id = h.changed_by where allocation_id = $1 order by h.id`, [id])).rows;
  const queries = (await c.query(`select id, query_type, question, status, created_at from provider_queries where allocation_id = $1 order by created_at`, [id])).rows;
  const lk = await buildLookup(c, lines.map((l) => ({ system: l.code_system, code: l.code, primary: l.is_primary, modifiers: l.modifiers, units: l.units, evidence: "" })), String(m.encounter_date).slice(0, 10));
  const codeInfo: Record<string, CodeInfo> = {};
  for (const l of lines) { const i = lk(l.code_system, l.code); if (i) codeInfo[`${l.code_system}:${l.code}`] = i; }
  const iso = (d: Date | string | null) => (d ? new Date(d).toISOString() : null);
  const day = (d: Date | string) => (d instanceof Date ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : String(d).slice(0, 10));
  return {
    allocation: { id, status: a.status, priority: a.priority, dueAt: iso(a.due_at), timeSpentSec: a.time_spent_sec, aiMode: a.ai_mode, projectCode: a.project_code, projectName: a.project_name, assignedTo: a.assigned_to, assigneeName: a.assignee_name },
    case: { id: m.id, code: m.case_code, kind: m.project_kind, specialty: m.specialty, encounterType: m.encounter_type, pos: m.place_of_service, difficulty: m.difficulty, patientId: m.synthetic_patient_id, patient: m.patient_name, sex: m.patient_sex, age: m.patient_age, date: day(m.encounter_date), provider: m.provider_specialty, hasQueryOpportunity: m.has_query_opportunity },
    documents: docs.map((d) => ({ id: d.id, type: d.doc_type, title: d.title, date: day(d.authored_on), sections: d.sections })),
    lines: lines.map((l) => ({ system: l.code_system, code: l.code, primary: l.is_primary, modifiers: l.modifiers, units: l.units, evidence: l.evidence ?? "" })),
    notes: sub?.coder_notes ?? "", attempt: sub?.attempt_no ?? 0,
    validation: sub?.validation ?? null,
    score: sub?.state === "submitted" ? sub.auto_score : null,
    history: history.map((h) => ({ status: h.to_status, at: iso(h.changed_at)!, by: h.full_name })),
    queries: queries.map((q) => ({ id: q.id, type: q.query_type, question: q.question, status: q.status, at: iso(q.created_at)! })),
    readOnly: a.assigned_to !== ctx.userId || !EDITABLE.has(a.status),
    isMine: a.assigned_to === ctx.userId,
    codeInfo,
  };
}

// ---------------------------------------------------------------- reference data
function rowToInfo(r: Record<string, unknown>, notes: Map<number, { type: string; text: string; refs: string[] }[]>): CodeInfo {
  return {
    system: r.code_system as CodeSystem, code: r.code as string, desc: r.long_desc as string, billable: r.is_billable as boolean, parent: (r.parent_code as string) ?? null,
    notes: notes.get(Number(r.id)) ?? [], attrs: (r.attributes as Record<string, unknown>) ?? {},
    release: { id: r.release_id as string, version: r.version_label as string, effective: String(r.eff), expires: (r.exp as string) ?? null, demo: r.is_demo_subset as boolean, licence: r.licence_status as string, source: r.source_name as string },
  };
}

const CODE_SELECT = `select c.id, c.code, c.long_desc, c.parent_code, c.is_billable, c.attributes, c.release_id, r.code_system, r.version_label,
  to_char(r.effective_date,'YYYY-MM-DD') eff, to_char(r.expiration_date,'YYYY-MM-DD') exp, r.is_demo_subset, r.licence_status, r.source_name
  from codes c join code_set_releases r on r.id = c.release_id
  where r.validation_status = 'validated' and r.effective_date <= $1 and (r.expiration_date is null or r.expiration_date > $1)`;

async function attachNotes(c: PoolClient, rows: Record<string, unknown>[]) {
  const ids = rows.map((r) => Number(r.id));
  const notes = new Map<number, { type: string; text: string; refs: string[] }[]>();
  if (ids.length) for (const n of (await c.query("select code_id, note_type, text, ref_codes from code_notes where code_id = any($1) order by id", [ids])).rows) {
    const list = notes.get(Number(n.code_id)) ?? []; list.push({ type: n.note_type, text: n.text, refs: n.ref_codes }); notes.set(Number(n.code_id), list);
  }
  return rows.map((r) => rowToInfo(r, notes));
}

export async function searchCodes(c: PoolClient, q: string, onDate: string, system: "ICD10CM" | "SYNTH_CPT" | "all" = "all"): Promise<CodeInfo[]> {
  const term = z.string().trim().min(1).max(60).parse(q);
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(onDate);
  const sys = system === "all" ? ["ICD10CM", "SYNTH_CPT"] : [system];
  const like = `%${term.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
  const rows = (await c.query(
    `${CODE_SELECT} and r.code_system = any($2) and (
        c.code ilike $3 || '%' or c.long_desc ilike $4
        or exists (select 1 from code_synonyms s where s.code_id = c.id and s.term ilike $4)
        or c.search_tsv @@ plainto_tsquery('english', $5))
     order by (upper(c.code) = upper($3)) desc, (c.code ilike $3 || '%') desc, c.is_billable desc, length(c.code), c.code limit 30`,
    [date, sys, term.replace(/[\\%_]/g, (m) => "\\" + m), like, term])).rows;
  return attachNotes(c, rows);
}

export interface CodeDetail { code: CodeInfo; lineage: CodeInfo[]; children: CodeInfo[]; synonyms: string[] }
/** Full encoder view of one code on a date of service: hierarchy, child codes, notes, synonyms, provenance. */
export async function codeDetail(c: PoolClient, system: string, code: string, onDate: string): Promise<CodeDetail | null> {
  const sys = z.enum(["ICD10CM", "SYNTH_CPT"]).parse(system);
  const cd = z.string().trim().min(1).max(20).parse(code);
  const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(onDate);
  const lk = await buildLookup(c, [{ system: sys, code: cd, primary: false, modifiers: [], units: 1, evidence: "" }], date);
  const self = lk(sys, cd);
  if (!self) return null;
  const lineage: CodeInfo[] = [];
  let p = self.parent ? lk(sys, self.parent) : null;
  while (p && lineage.length < 8) { lineage.unshift(p); p = p.parent ? lk(sys, p.parent) : null; }
  const kids = await attachNotes(c, (await c.query(`${CODE_SELECT} and r.code_system = $2 and c.parent_code = $3 order by c.code`, [date, sys, cd])).rows);
  const syn = (await c.query(`select s.term from code_synonyms s join codes x on x.id = s.code_id join code_set_releases r on r.id = x.release_id
    where r.code_system = $1 and x.code = $2 and r.validation_status = 'validated' and r.effective_date <= $3 and (r.expiration_date is null or r.expiration_date > $3) order by s.term`, [sys, cd, date])).rows.map((r) => r.term as string);
  return { code: self, lineage, children: kids, synonyms: syn };
}

/** Date range covered by validated ICD-10-CM releases, for the encoder's date-of-service default. */
export async function encoderCoverage(c: PoolClient) {
  const r = (await c.query(`select to_char(min(effective_date),'YYYY-MM-DD') f, to_char(max(coalesce(expiration_date, '9999-12-31'::date)) - 1,'YYYY-MM-DD') t
    from code_set_releases where code_system = 'ICD10CM' and validation_status = 'validated'`)).rows[0];
  return { from: r.f as string | null, to: r.t as string | null };
}

/** Loads the codes needed to validate a set of lines: each code, its ancestors and the HCPCS modifiers. */
export async function buildLookup(c: PoolClient, lines: CodeLine[], onDate: string) {
  const map = new Map<string, CodeInfo>();
  let want = new Set(lines.map((l) => `${l.system}:${l.code}`));
  for (const m of lines.flatMap((l) => l.modifiers)) want.add(`HCPCS:${m}`);
  for (let depth = 0; depth < 6 && want.size; depth++) {
    const pairs = [...want].map((w) => w.split(":") as [string, string]);
    const rows = (await c.query(`${CODE_SELECT} and (r.code_system, c.code) in (select * from unnest($2::text[], $3::text[]))`, [onDate, pairs.map((p) => p[0]), pairs.map((p) => p[1])])).rows;
    const infos = await attachNotes(c, rows);
    const next = new Set<string>();
    for (const i of infos) { map.set(`${i.system}:${i.code}`, i); if (i.parent && !map.has(`${i.system}:${i.parent}`)) next.add(`${i.system}:${i.parent}`); }
    want = next;
  }
  return (system: CodeSystem, code: string) => map.get(`${system}:${code}`) ?? null;
}

/** Educational keyword-based suggestions for a case. Reads only the note and the loaded code set,
 * never the reference answer. Refused in Assessment mode. */
export async function suggestForCase(c: PoolClient, ctx: DbContext, allocationId: string, perms: { viewTeam: boolean; advanced: boolean }): Promise<SuggestResult> {
  const w = await loadWorkspace(c, ctx, allocationId, perms);
  const mode = (["learning", "practice", "assessment"].includes(w.allocation.aiMode) ? w.allocation.aiMode : "practice") as AiMode;
  if (mode === "assessment") return suggestCodes([], [], "assessment");
  const rows = (await c.query(
    `${CODE_SELECT} and r.code_system = any($2) and c.is_billable`, [w.case.date, ["ICD10CM", "SYNTH_CPT"]])).rows;
  const syn = new Map<number, string[]>();
  if (rows.length) for (const r of (await c.query("select code_id, term from code_synonyms where code_id = any($1)", [rows.map((r) => Number(r.id))])).rows) {
    const l = syn.get(Number(r.code_id)) ?? []; l.push(r.term); syn.set(Number(r.code_id), l);
  }
  const candidates: SuggestCandidate[] = rows.map((r) => ({ system: r.code_system, code: r.code, desc: r.long_desc, billable: r.is_billable, synonyms: syn.get(Number(r.id)) ?? [] }));
  const sections = w.documents.flatMap((d) => d.sections.map((s) => ({ document: d.title, heading: s.heading, text: s.text })));
  return suggestCodes(sections, candidates, mode, new Set(w.lines.map((l) => `${l.system}:${l.code}`)));
}

// ---------------------------------------------------------------- mutations
async function transition(c: PoolClient, id: string, to: string) {
  await c.query("update case_allocations set status = $2 where id = $1", [id, to]);
}

async function currentDraft(c: PoolClient, ctx: DbContext, alloc: { id: string; institution_id: string }) {
  const last = (await c.query("select * from coding_submissions where allocation_id = $1 order by attempt_no desc limit 1", [alloc.id])).rows[0];
  if (last && last.state === "draft") return last;
  const attempt = (last?.attempt_no ?? 0) + 1;
  return (await c.query(`insert into coding_submissions(allocation_id, institution_id, submitted_by, attempt_no, state) values ($1,$2,$3,$4,'draft') returning *`,
    [alloc.id, alloc.institution_id, ctx.userId, attempt])).rows[0];
}

export async function saveDraft(c: PoolClient, ctx: DbContext, allocationId: string, raw: unknown) {
  const id = z.string().uuid().parse(allocationId);
  const input = SaveInput.parse(raw);
  const a = await getAllocation(c, id);
  assertAccess(a, ctx, false, true);
  if (!EDITABLE.has(a.status)) throw new WorkflowError(`This case is ${a.status.replace(/_/g, " ")} and cannot be edited.`);
  if (a.status === "assigned") { await transition(c, id, "in_progress"); await c.query("update case_allocations set started_at = coalesce(started_at, now()) where id = $1", [id]); }
  const sub = await currentDraft(c, ctx, a);
  const enc = (await c.query("select to_char(encounter_date,'YYYY-MM-DD') d from medical_cases where id = $1", [a.case_id])).rows[0].d as string;
  const lookup = await buildLookup(c, input.lines as CodeLine[], enc);
  await c.query("delete from submitted_codes where submission_id = $1", [sub.id]);
  for (const [i, l] of input.lines.entries()) {
    await c.query(`insert into submitted_codes(submission_id, institution_id, code_system, code, release_id, sequence, is_primary, modifiers, units, evidence)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (submission_id, code_system, code) do nothing`,
      [sub.id, a.institution_id, l.system, l.code, lookup(l.system, l.code)?.release.id ?? null, i + 1, l.primary, l.modifiers, l.units, l.evidence || null]);
  }
  await c.query("update coding_submissions set coder_notes = $2, updated_at = now() where id = $1", [sub.id, input.notes]);
  await c.query("update case_allocations set time_spent_sec = time_spent_sec + $2, last_saved_at = now() where id = $1", [id, input.elapsedSec]);
  return { submissionId: sub.id as string, attempt: sub.attempt_no as number, encounterDate: enc, lookup, lines: input.lines as CodeLine[], alloc: a };
}

export async function validateDraft(c: PoolClient, ctx: DbContext, allocationId: string, raw: unknown) {
  const s = await saveDraft(c, ctx, allocationId, raw);
  const age = (await c.query("select patient_age from medical_cases where id = $1", [s.alloc.case_id])).rows[0].patient_age;
  const alerts = validateCoding({ lines: s.lines, encounterDate: s.encounterDate, patientAge: age, lookup: s.lookup });
  await c.query("update coding_submissions set validation = $2, validated_at = now() where id = $1", [s.submissionId, JSON.stringify(alerts)]);
  return { alerts, submissionId: s.submissionId };
}

export async function submitCase(c: PoolClient, ctx: DbContext, allocationId: string, raw: unknown) {
  const { alerts, submissionId } = await validateDraft(c, ctx, allocationId, raw);
  if (hasBlockingErrors(alerts)) return { ok: false as const, alerts };
  const a = await getAllocation(c, allocationId);
  await c.query("update coding_submissions set state = 'submitted', submitted_at = now() where id = $1", [submissionId]);
  await transition(c, allocationId, a.status === "rework_required" ? "resubmitted" : "submitted");

  // Preliminary score. The answer key is read inside this server transaction only; the coder
  // never receives the key itself, only per-code feedback after submitting.
  await c.query("select set_config('app.answer_access', 'on', true)");
  const ref = (await c.query(`select answer_set, code_system, code, is_primary, modifiers, rationale, evidence from reference_answers where case_id = $1 order by answer_set, sequence`, [a.case_id])).rows;
  await c.query("select set_config('app.answer_access', '', true)");
  const lines = (await c.query("select code_system, code, is_primary, modifiers, units, evidence from submitted_codes where submission_id = $1 order by sequence", [submissionId])).rows
    .map((l) => ({ system: l.code_system, code: l.code, primary: l.is_primary, modifiers: l.modifiers, units: l.units, evidence: l.evidence ?? "" }));
  const refLines: RefLine[] = ref.map((r) => ({ answerSet: r.answer_set, system: r.code_system, code: r.code, primary: r.is_primary, modifiers: r.modifiers, rationale: r.rationale, evidence: r.evidence }));
  const score = refLines.length ? scoreSubmission(lines, refLines) : null;
  await c.query("update coding_submissions set auto_score = $2 where id = $1", [submissionId, JSON.stringify(score)]);
  await recordAudit(c, { institutionId: ctx.institutionId, actorId: ctx.userId, action: "case.submitted", entityType: "case_allocation", entityId: allocationId, after: { accuracy: score?.accuracyPct } });
  return { ok: true as const, alerts, score };
}

export async function holdCase(c: PoolClient, ctx: DbContext, allocationId: string, reason: string) {
  const a = await getAllocation(c, z.string().uuid().parse(allocationId));
  assertAccess(a, ctx, false, true);
  if (a.status !== "in_progress") throw new WorkflowError("Only a case in progress can be put on hold.");
  await transition(c, a.id, "on_hold");
  await c.query("update allocation_status_history set reason = $2 where id = (select max(id) from allocation_status_history where allocation_id = $1)", [a.id, z.string().trim().min(3).max(500).parse(reason)]);
}

export async function resumeCase(c: PoolClient, ctx: DbContext, allocationId: string) {
  const a = await getAllocation(c, z.string().uuid().parse(allocationId));
  assertAccess(a, ctx, false, true);
  if (!["on_hold", "query_raised"].includes(a.status)) throw new WorkflowError("Only a held or queried case can be resumed.");
  if (a.status === "query_raised") await c.query("update provider_queries set status = 'closed' where allocation_id = $1 and status = 'open'", [a.id]);
  await transition(c, a.id, "in_progress");
}

export const QueryInput = z.object({
  type: z.enum(["clarification", "specificity", "conflicting", "clinical_validation", "meat_support"]),
  question: z.string().trim().min(15).max(2000),
});

export async function raiseQuery(c: PoolClient, ctx: DbContext, allocationId: string, raw: unknown) {
  const q = QueryInput.parse(raw);
  const a = await getAllocation(c, z.string().uuid().parse(allocationId));
  assertAccess(a, ctx, false, true);
  if (a.status !== "in_progress") throw new WorkflowError("Open the case (save a draft) before raising a query.");
  await c.query(`insert into provider_queries(allocation_id, institution_id, raised_by, query_type, question) values ($1,$2,$3,$4,$5)`, [a.id, a.institution_id, ctx.userId, q.type, q.question]);
  await transition(c, a.id, "query_raised");
}
