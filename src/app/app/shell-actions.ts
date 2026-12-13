"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";

export async function selectProjectAction(projectId: string) {
  const s = await requireSession();
  const id = z.string().uuid().or(z.literal("")).parse(projectId);
  if (id) {
    // Only accept projects visible to this tenant (RLS applies).
    const ok = await withContext(dbContext(s), async (c) => (await c.query("select 1 from projects where id = $1", [id])).rowCount);
    if (!ok) throw new Error("Project not found");
  }
  const jar = await cookies();
  if (id) jar.set("mcq_project", id, { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
  else jar.delete("mcq_project");
  revalidatePath("/app", "layout");
}
