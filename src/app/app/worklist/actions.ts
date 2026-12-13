"use server";
import { ZodError } from "zod";
import { requireAnyPermission, requirePermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import * as ws from "@/lib/services/workspace";
import type { ApiResult } from "@/components/workspace/workspace";

async function wrap<T>(fn: () => Promise<T>): Promise<ApiResult<T>> {
  try { return { ok: true, data: await fn() }; }
  catch (e) {
    if (e instanceof ws.WorkflowError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: "Some input is not valid: " + e.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ") };
    if ((e as Error).message?.includes("invalid allocation transition")) return { ok: false, error: "That action is not allowed in the case's current status." };
    console.error("workspace action failed", e);
    return { ok: false, error: "Something went wrong. Your last saved draft is safe." };
  }
}

export async function searchCodesAction(q: string, system: "ICD10CM" | "SYNTH_CPT" | "all", onDate: string) {
  const s = await requirePermission("encoder.use");
  return wrap(() => withContext(dbContext(s), (c) => ws.searchCodes(c, q, onDate, system)));
}
export async function loadAction(allocationId: string) {
  const s = await requireAnyPermission(["worklist.own", "worklist.view_team"]);
  return wrap(() => withContext(dbContext(s), (c) => ws.loadWorkspace(c, dbContext(s), allocationId, { viewTeam: hasPermission(s, "worklist.view_team"), advanced: hasPermission(s, "cases.view_advanced") })));
}
export async function saveAction(allocationId: string, payload: unknown) {
  const s = await requirePermission("worklist.own");
  return wrap(async () => { await withContext(dbContext(s), (c) => ws.saveDraft(c, dbContext(s), allocationId, payload)); return { savedAt: new Date().toISOString() }; });
}
export async function validateAction(allocationId: string, payload: unknown) {
  const s = await requirePermission("worklist.own");
  return wrap(() => withContext(dbContext(s), async (c) => {
    const r = await ws.validateDraft(c, dbContext(s), allocationId, payload);
    const parsed = ws.SaveInput.parse(payload);
    const enc = (await c.query("select m.encounter_date::text d from case_allocations a join medical_cases m on m.id = a.case_id where a.id = $1", [allocationId])).rows[0].d;
    const lk = await ws.buildLookup(c, parsed.lines, enc);
    const codeInfo = Object.fromEntries(parsed.lines.map((l) => [`${l.system}:${l.code}`, lk(l.system, l.code)]).filter(([, v]) => v));
    return { alerts: r.alerts, codeInfo };
  }));
}
export async function submitAction(allocationId: string, payload: unknown) {
  const s = await requirePermission("worklist.own");
  return wrap(async () => { const r = await withContext(dbContext(s), (c) => ws.submitCase(c, dbContext(s), allocationId, payload)); return { submitted: r.ok, alerts: r.alerts, score: r.ok ? r.score : null }; });
}
export async function holdAction(allocationId: string, reason: string) {
  const s = await requirePermission("worklist.own");
  return wrap(async () => { await withContext(dbContext(s), (c) => ws.holdCase(c, dbContext(s), allocationId, reason)); return null; });
}
export async function resumeAction(allocationId: string) {
  const s = await requirePermission("worklist.own");
  return wrap(async () => { await withContext(dbContext(s), (c) => ws.resumeCase(c, dbContext(s), allocationId)); return null; });
}
export async function queryAction(allocationId: string, type: string, question: string) {
  const s = await requirePermission("worklist.own");
  return wrap(async () => { await withContext(dbContext(s), (c) => ws.raiseQuery(c, dbContext(s), allocationId, { type, question })); return null; });
}
export async function suggestAction(allocationId: string) {
  const s = await requireAnyPermission(["worklist.own", "worklist.view_team"]);
  return wrap(() => withContext(dbContext(s), (c) => ws.suggestForCase(c, dbContext(s), allocationId, { viewTeam: hasPermission(s, "worklist.view_team"), advanced: hasPermission(s, "cases.view_advanced") })));
}
