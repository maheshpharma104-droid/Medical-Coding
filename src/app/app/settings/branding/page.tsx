import type { Metadata } from "next";
import { requirePermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { readBranding } from "@/lib/branding/service";
import { PageHeader } from "@/components/ui/page";
import { BrandingForm } from "./form";

export const metadata: Metadata = { title: "Branding" };

export default async function BrandingPage() {
  const s = await requirePermission("branding.manage");
  const platform = hasPermission(s, "platform.admin");
  const r = await withContext(dbContext(s), (c) => readBranding(c, platform ? null : s.institutionId));
  return (
    <div className="max-w-5xl">
      <PageHeader title="Branding" description={platform
        ? "Platform default: used on the public home page, sign-in page and by every institution without its own branding."
        : "Your institution's branding: used on your dashboards, certificates and reports. Leave it unset to use the platform default."} />
      <BrandingForm initial={platform ? r.platform : (r.override ?? r.platform)} scope={platform ? "platform" : "institution"} hasOverride={!!r.override} />
    </div>
  );
}
