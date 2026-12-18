"use server";
import { redirect } from "next/navigation";
import { requirePermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { startPractice, randomNewChart, PracticeError, type PracticeKind } from "@/lib/services/practice";

export async function startPracticeAction(formData: FormData) {
  const s = await requirePermission("worklist.own");
  const advanced = hasPermission(s, "cases.view_advanced");
  const kindRaw = String(formData.get("kind") ?? "hcc");
  const kind: PracticeKind = kindRaw === "em" || kindRaw === "surgery" ? kindRaw : "hcc";
  let target: string;
  try {
    target = await withContext(dbContext(s), async (c) => {
      let caseId = String(formData.get("caseId") ?? "");
      if (caseId === "random") {
        const found = await randomNewChart(c, s.userId, kind, advanced, String(formData.get("level") ?? "all"));
        if (!found) throw new PracticeError("You have already tried every chart at this level.");
        caseId = found;
      }
      return startPractice(c, dbContext(s), caseId, advanced);
    });
  } catch (e) {
    const msg = e instanceof PracticeError ? e.message : "Could not open that chart.";
    if (!(e instanceof PracticeError)) console.error("practice start failed", e);
    redirect(`/app/practice?kind=${kind}&error=${encodeURIComponent(msg)}`);
  }
  redirect(`/app/worklist/${target}`);
}
