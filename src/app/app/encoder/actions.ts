"use server";
import { ZodError } from "zod";
import { requirePermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import * as ws from "@/lib/services/workspace";
import type { ApiResult } from "@/components/workspace/workspace";

async function wrap<T>(fn: () => Promise<T>): Promise<ApiResult<T>> {
  try { return { ok: true, data: await fn() }; }
  catch (e) {
    if (e instanceof ZodError) return { ok: false, error: "That search is not valid." };
    console.error("encoder action failed", e);
    return { ok: false, error: "The lookup failed. Try again." };
  }
}
export async function encoderSearchAction(q: string, system: "ICD10CM" | "SYNTH_CPT" | "all", onDate: string) {
  const s = await requirePermission("encoder.use");
  return wrap(() => withContext(dbContext(s), (c) => ws.searchCodes(c, q, onDate, system)));
}
export async function encoderDetailAction(system: string, code: string, onDate: string) {
  const s = await requirePermission("encoder.use");
  return wrap(() => withContext(dbContext(s), (c) => ws.codeDetail(c, system, code, onDate)));
}
