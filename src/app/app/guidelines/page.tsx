import type { Metadata } from "next";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { Badge, PageHeader, Panel } from "@/components/ui/page";

export const metadata: Metadata = { title: "Coding Guidelines" };
const fmt = (d: string | Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "—");

export default async function Guidelines() {
  const s = await requireAnyPermission(["learning.view", "encoder.use"]);
  const { systems, releases, cpt } = await withContext(dbContext(s), async (c) => ({
    systems: (await c.query("select * from code_systems order by key")).rows,
    releases: (await c.query("select * from code_set_releases order by code_system, effective_date desc")).rows,
    cpt: (await c.query("select status, provider from licensed_data_sources where code_system = 'CPT'")).rows[0],
  }));
  return (
    <div className="max-w-6xl space-y-4">
      <PageHeader title="Coding Guidelines and Reference Data" badge={<Badge tone="info">Foundation</Badge>}
        description="Every coding reference in this platform identifies its source, release version and effective date. Releases are unusable until validated. Official file import and guideline reader arrive in Phase 3." />
      <Panel title="Release registry">
        <div className="overflow-x-auto"><table className="w-full text-[13px]">
          <caption className="sr-only">Reference data releases</caption>
          <thead><tr className="text-left text-xs text-muted border-b border-line bg-subtle/60">
            {["System", "Version", "Source", "Effective", "Expires", "Records", "Validation", "Licence"].map((h) => <th key={h} scope="col" className="px-3 h-9 font-medium">{h}</th>)}
          </tr></thead>
          <tbody>{releases.map((r) => (
            <tr key={r.id} className="border-b border-line last:border-0 align-top">
              <td className="px-3 py-2 font-mono text-xs">{r.code_system}</td>
              <td className="px-3 py-2">{r.version_label}{r.is_demo_subset && <> <Badge tone="warning">demo subset</Badge></>}</td>
              <td className="px-3 py-2"><p>{r.source_name}</p>{r.source_url && <a className="text-xs text-accent underline break-all" href={r.source_url} rel="noopener noreferrer" target="_blank">{r.source_url}</a>}<p className="text-xs text-muted mt-0.5">{r.notes}</p></td>
              <td className="px-3 py-2 tabular whitespace-nowrap">{fmt(r.effective_date)}</td>
              <td className="px-3 py-2 tabular whitespace-nowrap">{fmt(r.expiration_date)}</td>
              <td className="px-3 py-2 tabular">{r.record_count}</td>
              <td className="px-3 py-2"><Badge tone={r.validation_status === "validated" ? "success" : r.validation_status === "rejected" ? "error" : "warning"}>{r.validation_status}</Badge></td>
              <td className="px-3 py-2"><Badge tone={r.licence_status === "synthetic_demo" ? "warning" : "neutral"}>{r.licence_status.replace("_", " ")}</Badge></td>
            </tr>
          ))}</tbody>
        </table></div>
      </Panel>
      <div className="grid md:grid-cols-2 gap-4">
        <Panel title="Code systems">
          <ul className="divide-y divide-line">{systems.map((x) => (
            <li key={x.key} className="px-4 py-2.5"><p className="font-medium">{x.name} <span className="text-xs text-muted">· {x.steward}</span></p><p className="text-xs text-muted">{x.notes}</p></li>
          ))}</ul>
        </Panel>
        <Panel title="CPT licensing">
          <div className="p-4 space-y-2 leading-relaxed">
            <p>CPT is copyrighted by the American Medical Association. The platform stores no CPT codes or descriptors. A database constraint rejects any CPT release that is not recorded as licensed.</p>
            <p>Licensed connector status: <Badge tone="warning">{cpt?.status?.replace("_", " ") ?? "not configured"}</Badge></p>
            <p className="text-muted text-xs">Until a licence is in place, procedure training uses synthetic identifiers in the form SYN-P0000. These are not CPT codes and cannot be billed.</p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
