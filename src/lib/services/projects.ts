/* Project business logic. Authorization: callers must hold projects.manage; RLS limits
 * which rows can be written (tenants cannot modify platform template projects). */
import { z } from "zod";
import type { PoolClient } from "pg";
import { recordAudit, type DbContext } from "../db/pool";

export const PROJECT_KINDS = ["hcc","em","surgery","ed","inpatient","outpatient","radiology","anesthesia","pathology","oncology","cardiology","orthopaedics","denials","auditing"] as const;

export const CreateProjectInput = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,20}$/, "Use 3-20 letters, digits or hyphens."),
  name: z.string().trim().min(3).max(120),
  fictionalClient: z.string().trim().min(3).max(120).refine((v) => /fictional/i.test(v), "Client name must be labelled (fictional)."),
  specialty: z.string().trim().min(2).max(80),
  kind: z.enum(PROJECT_KINDS),
  description: z.string().trim().min(10).max(2000),
  scope: z.string().trim().min(10).max(4000),
  productivity: z.coerce.number().min(0).max(500).optional(),
  quality: z.coerce.number().min(0).max(100).optional(),
  tatHours: z.coerce.number().int().min(1).max(2000).optional(),
});

export async function createProject(c: PoolClient, ctx: DbContext, raw: unknown) {
  const v = CreateProjectInput.parse(raw);
  if (!ctx.institutionId) throw new Error("tenant required");
  const { rows } = await c.query(
    `insert into projects(institution_id, code, name, fictional_client, specialty, kind, description, scope_of_work, status,
        productivity_target_per_day, quality_target_pct, tat_target_hours, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'draft',$9,$10,$11,$12) returning id, code`,
    [ctx.institutionId, v.code, v.name, v.fictionalClient, v.specialty, v.kind, v.description, v.scope, v.productivity ?? null, v.quality ?? null, v.tatHours ?? null, ctx.userId],
  );
  await recordAudit(c, { institutionId: ctx.institutionId, actorId: ctx.userId, action: "project.created", entityType: "project", entityId: rows[0].id, after: v });
  return rows[0] as { id: string; code: string };
}

export const ProjectStatus = z.enum(["draft", "active", "archived"]);

export async function setProjectStatus(c: PoolClient, ctx: DbContext, projectId: string, status: unknown) {
  const st = ProjectStatus.parse(status);
  const id = z.string().uuid().parse(projectId);
  const before = await c.query("select status from projects where id = $1", [id]);
  if (!before.rowCount) return { ok: false as const, reason: "not_found" };
  const res = await c.query("update projects set status = $2 where id = $1 returning id", [id, st]);
  if (!res.rowCount) return { ok: false as const, reason: "read_only" }; // RLS: platform template, tenant user
  await recordAudit(c, { institutionId: ctx.institutionId, actorId: ctx.userId, action: "project.status_changed", entityType: "project", entityId: id, before: before.rows[0], after: { status: st } });
  return { ok: true as const };
}
