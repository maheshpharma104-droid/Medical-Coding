import { NextResponse } from "next/server";
import { apiHandler } from "@/lib/http/api";
import { dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";

export const GET = apiHandler("projects.view", async (_req, s) => {
  const rows = await withContext(dbContext(s), async (c) => (await c.query(
    `select id, code, name, fictional_client, specialty, kind, status, productivity_target_per_day, quality_target_pct, tat_target_hours
     from projects order by code`)).rows);
  return NextResponse.json({ projects: rows });
});
