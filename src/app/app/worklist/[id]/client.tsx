"use client";
import { useMemo } from "react";
import { Workspace, type WorkspaceApi } from "@/components/workspace/workspace";
import type { WorkspaceCase } from "@/lib/services/workspace";
import { holdAction, loadAction, queryAction, resumeAction, saveAction, searchCodesAction, submitAction, suggestAction, validateAction } from "../actions";

export function WorkspaceClient({ initial }: { initial: WorkspaceCase }) {
  const id = initial.allocation.id;
  const api = useMemo<WorkspaceApi>(() => ({
    search: (q, sys) => searchCodesAction(q, sys, initial.case.date),
    save: (p) => saveAction(id, p),
    validate: (p) => validateAction(id, p),
    submit: (p) => submitAction(id, p),
    hold: (r) => holdAction(id, r),
    resume: () => resumeAction(id),
    query: (t, q) => queryAction(id, t, q),
    reload: () => loadAction(id),
    suggest: () => suggestAction(id),
    worklistHref: "/app/worklist",
  }), [id, initial.case.date]);
  return <Workspace initial={initial} api={api} />;
}
