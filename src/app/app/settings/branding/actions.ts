"use server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requirePermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { saveBranding, resetInstitutionBranding } from "@/lib/branding/service";

export type SaveState = { ok: boolean; message: string } | null;

export async function saveBrandingAction(raw: unknown): Promise<SaveState> {
  const s = await requirePermission("branding.manage");
  const scope = hasPermission(s, "platform.admin") ? "platform" : "institution";
  try {
    await withContext(dbContext(s), (c) => saveBranding(c, dbContext(s), scope, raw));
    revalidatePath("/", "layout");
    return { ok: true, message: scope === "platform" ? "Saved. Every page now uses the new branding." : "Saved for your institution." };
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, message: e.issues.map((i) => i.message).join(" ") };
    console.error("branding save failed", e);
    return { ok: false, message: "Could not save. Check the values and try again." };
  }
}

export async function resetBrandingAction(): Promise<SaveState> {
  const s = await requirePermission("branding.manage");
  if (hasPermission(s, "platform.admin")) return { ok: false, message: "The platform default cannot be removed; edit it instead." };
  await withContext(dbContext(s), (c) => resetInstitutionBranding(c, dbContext(s)));
  revalidatePath("/", "layout");
  return { ok: true, message: "Your institution now uses the platform branding." };
}
