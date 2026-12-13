"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { requirePermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { createProject, setProjectStatus } from "@/lib/services/projects";

export interface FormState { error?: string }

export async function createProjectAction(_prev: FormState, form: FormData): Promise<FormState> {
  const s = await requirePermission("projects.manage");
  let code: string;
  try {
    const ctx = dbContext(s);
    code = (await withContext(ctx, (c) => createProject(c, ctx, Object.fromEntries(form)))).code;
  } catch (e) {
    if (e instanceof ZodError) return { error: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" ") };
    if ((e as { code?: string }).code === "23505") return { error: "A project with this code already exists." };
    throw e;
  }
  revalidatePath("/app/projects");
  redirect(`/app/projects/${code}`);
}

export async function setProjectStatusAction(form: FormData) {
  const s = await requirePermission("projects.manage");
  const ctx = dbContext(s);
  const res = await withContext(ctx, (c) => setProjectStatus(c, ctx, String(form.get("id")), form.get("status")));
  revalidatePath("/app/projects", "layout");
  if (!res.ok) redirect(`/app/projects/${encodeURIComponent(String(form.get("code")))}?error=${res.reason}`);
}
