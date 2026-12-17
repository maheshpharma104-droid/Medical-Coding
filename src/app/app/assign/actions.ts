"use server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requirePermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { assignCharts, AssignError, type AssignResult } from "@/lib/services/specialties";

export type AssignState = { ok: true; result: AssignResult } | { ok: false; error: string } | null;

export async function assignAction(payload: unknown): Promise<AssignState> {
  const s = await requirePermission("worklist.allocate");
  try {
    const result = await withContext(dbContext(s), (c) => assignCharts(c, dbContext(s), payload));
    revalidatePath("/app/assign");
    return { ok: true, result };
  } catch (e) {
    if (e instanceof AssignError) return { ok: false, error: e.message };
    if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => i.message).join(" ") };
    console.error("assign failed", e);
    return { ok: false, error: "Could not assign the charts. Nothing was changed." };
  }
}
