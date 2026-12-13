import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { loadWorkspace, WorkflowError } from "@/lib/services/workspace";
import { ErrorState } from "@/components/ui/page";
import { WorkspaceClient } from "./client";

export const metadata: Metadata = { title: "Coding workspace" };

export default async function WorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireAnyPermission(["worklist.own", "worklist.view_team"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  try {
    const data = await withContext(dbContext(s), (c) => loadWorkspace(c, dbContext(s), id, { viewTeam: hasPermission(s, "worklist.view_team"), advanced: hasPermission(s, "cases.view_advanced") }));
    return <WorkspaceClient initial={data} />;
  } catch (e) {
    if (e instanceof WorkflowError && e.code === "not_found") notFound();
    if (e instanceof WorkflowError) return <ErrorState title="You cannot open this case." body={e.message} />;
    throw e;
  }
}
