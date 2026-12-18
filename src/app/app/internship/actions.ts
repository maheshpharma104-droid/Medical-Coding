"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requirePermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { enrol, takeTodaysCharts, logToday, InternshipError } from "@/lib/services/internship";

const fail = (e: unknown) => {
  if (e instanceof InternshipError) return e.message;
  if (e instanceof ZodError) return e.issues[0]?.message ?? "Check the form.";
  console.error("internship action failed", e);
  return "Something went wrong. Please try again.";
};

export async function enrolAction(formData: FormData) {
  const s = await requirePermission("internship.participate");
  let err: string | null = null;
  try { await withContext(dbContext(s), (c) => enrol(c, dbContext(s), String(formData.get("programId") ?? ""))); } catch (e) { err = fail(e); }
  redirect(err ? `/app/internship?error=${encodeURIComponent(err)}` : "/app/internship?started=1");
}

export async function todaysChartsAction() {
  const s = await requirePermission("internship.participate");
  let msg: string;
  try {
    const n = await withContext(dbContext(s), (c) => takeTodaysCharts(c, dbContext(s), hasPermission(s, "cases.view_advanced")));
    msg = n > 0 ? `ok=${n}` : "ok=0";
  } catch (e) { msg = `error=${encodeURIComponent(fail(e))}`; }
  revalidatePath("/app/internship");
  redirect(`/app/internship?${msg}`);
}

export async function logAction(formData: FormData) {
  const s = await requirePermission("internship.participate");
  let q = "logged=1";
  try { await withContext(dbContext(s), (c) => logToday(c, dbContext(s), { summary: String(formData.get("summary") ?? "") })); } catch (e) { q = `error=${encodeURIComponent(fail(e))}`; }
  redirect(`/app/internship?${q}`);
}
