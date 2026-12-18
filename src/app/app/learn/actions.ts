"use server";
import { ZodError } from "zod";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { gradeLesson } from "@/lib/services/learning";

type R<T> = { ok: true; data: T } | { ok: false; error: string };

export async function gradeLessonAction(payload: unknown): Promise<R<Awaited<ReturnType<typeof gradeLesson>>>> {
  const s = await requireAnyPermission(["learning.view", "learning.author"]);
  try {
    return { ok: true, data: await withContext(dbContext(s), (c) => gradeLesson(c, payload)) };
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, error: "Answer every question first." };
    if ((e as Error).message?.includes("lesson not found")) return { ok: false, error: "This lesson is not available." };
    console.error("grade failed", e);
    return { ok: false, error: "Could not check your answers. Please try again." };
  }
}
