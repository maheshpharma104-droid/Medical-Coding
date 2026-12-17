import "server-only";
import { cache } from "react";
import type { PoolClient } from "pg";
import { withContext, recordAudit, ANONYMOUS, type DbContext } from "../db/pool";
import { DEFAULT_BRANDING, BrandingInput, type Branding } from "./config";

const COLS = `app_name, company_name, tagline, logo_data_url, primary_color, primary_hover, accent_color, highlight_color,
  login_headline, login_subtext, certificate_signatory, certificate_title, report_footer, email_footer`;
const fromRow = (r: Record<string, string | null>): Branding => ({
  appName: r.app_name!, companyName: r.company_name, tagline: r.tagline, logoDataUrl: r.logo_data_url,
  primaryColor: r.primary_color!, primaryHover: r.primary_hover!, accentColor: r.accent_color!, highlightColor: r.highlight_color!,
  loginHeadline: r.login_headline, loginSubtext: r.login_subtext, certificateSignatory: r.certificate_signatory,
  certificateTitle: r.certificate_title, reportFooter: r.report_footer, emailFooter: r.email_footer,
});

export async function readBranding(c: PoolClient, institutionId: string | null): Promise<{ effective: Branding; platform: Branding; override: Branding | null }> {
  const rows = (await c.query(`select institution_id, ${COLS} from branding_settings where institution_id is null or institution_id = $1`, [institutionId])).rows;
  const platformRow = rows.find((r) => r.institution_id === null);
  const overRow = institutionId ? rows.find((r) => r.institution_id === institutionId) : undefined;
  const platform = platformRow ? fromRow(platformRow) : DEFAULT_BRANDING;
  const override = overRow ? fromRow(overRow) : null;
  return { effective: override ?? platform, platform, override };
}

/** Branding for the current request: the institution's override if it has one, else the platform default. */
export const getBranding = cache(async (institutionId: string | null = null): Promise<Branding> => {
  try { return (await withContext({ ...ANONYMOUS, institutionId }, (c) => readBranding(c, institutionId))).effective; }
  catch { return DEFAULT_BRANDING; } // database unavailable: fall back to defaults rather than break every page
});

/** scope "platform" needs platform.admin; scope "institution" writes the caller's institution override. */
export async function saveBranding(c: PoolClient, ctx: DbContext, scope: "platform" | "institution", raw: unknown) {
  const b = BrandingInput.parse(raw);
  const inst = scope === "platform" ? null : ctx.institutionId;
  if (scope === "institution" && !inst) throw new Error("No institution in context");
  const vals = [b.appName, b.companyName, b.tagline, b.logoDataUrl, b.primaryColor, b.primaryHover, b.accentColor, b.highlightColor,
    b.loginHeadline, b.loginSubtext, b.certificateSignatory, b.certificateTitle, b.reportFooter, b.emailFooter];
  const upd = (await c.query(`update branding_settings set (${COLS}, updated_at, updated_by) = ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, now(), $15)
    where institution_id is not distinct from $16 returning id`, [...vals, ctx.userId, inst])).rowCount;
  if (!upd) await c.query(`insert into branding_settings(${COLS}, updated_by, institution_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`, [...vals, ctx.userId, inst]);
  await recordAudit(c, { institutionId: inst, actorId: ctx.userId, action: "branding.update", entityType: "branding_settings", entityId: inst ?? undefined, after: { scope, appName: b.appName } });
  return b;
}

export async function resetInstitutionBranding(c: PoolClient, ctx: DbContext) {
  if (!ctx.institutionId) return;
  await c.query("delete from branding_settings where institution_id = $1", [ctx.institutionId]);
  await recordAudit(c, { institutionId: ctx.institutionId, actorId: ctx.userId, action: "branding.reset", entityType: "branding_settings", entityId: ctx.institutionId });
}
