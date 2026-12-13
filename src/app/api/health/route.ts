import { NextResponse } from "next/server";
import { ANONYMOUS, withContext } from "@/lib/db/pool";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const migrations = await withContext(ANONYMOUS, async (c) => (await c.query("select count(*)::int n from code_systems")).rows[0].n);
    return NextResponse.json({ status: "ok", db: "ok", codeSystems: migrations });
  } catch {
    return NextResponse.json({ status: "degraded", db: "unreachable" }, { status: 503 });
  }
}
