"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";

export async function markReadAction(form: FormData) {
  const s = await requirePermission("dashboard.view");
  const id = form.get("id");
  await withContext(dbContext(s), async (c) => {
    if (id === "all") await c.query("update notifications set read_at = now() where user_id = $1 and read_at is null", [s.userId]);
    else await c.query("update notifications set read_at = now() where id = $1 and user_id = $2", [z.string().uuid().parse(id), s.userId]);
  });
  revalidatePath("/app", "layout");
}
