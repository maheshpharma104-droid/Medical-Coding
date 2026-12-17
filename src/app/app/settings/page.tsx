import type { Metadata } from "next";
import Link from "next/link";
import { requireAnyPermission, dbContext, hasPermission } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { Badge, PageHeader, Panel } from "@/components/ui/page";
import { roleLabel } from "@/lib/roles";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const s = await requireAnyPermission(["dashboard.view"]);
  const { sub, plans, payments } = await withContext(dbContext(s), async (c) => ({
    sub: (await c.query(`select s.*, p.name plan_name from subscriptions s join plans p on p.key = s.plan_key where s.institution_id = $1 and (s.user_id is null or s.user_id = $2) order by current_period_end desc limit 1`, [s.institutionId, s.userId])).rows[0],
    plans: (await c.query("select key, name, trial_days, seat_based, entitlements, monthly_price_inr from plans where is_active order by trial_days, key")).rows,
    payments: (await c.query("select count(*)::int n from payments")).rows[0].n as number,
  }));
  return (
    <div className="max-w-5xl space-y-4">
      <PageHeader title="Settings" actions={hasPermission(s, "branding.manage") ? <Link href="/app/settings/branding" className="h-9 px-4 inline-flex items-center rounded-lg bg-iris text-white text-sm font-medium shadow-card hover:bg-iris-600">Branding</Link> : null} />
      <div className="grid md:grid-cols-2 gap-4">
        <Panel title="Profile">
          <dl className="p-4 grid grid-cols-[120px_1fr] gap-y-2">
            <dt className="text-muted">Name</dt><dd>{s.fullName}</dd>
            <dt className="text-muted">Email</dt><dd>{s.email}</dd>
            <dt className="text-muted">Roles</dt><dd>{s.roles.map(roleLabel).join(", ")}</dd>
            <dt className="text-muted">Theme</dt><dd className="text-muted">Use the sun/moon button in the top bar. Saved in this browser.</dd>
          </dl>
          <p className="px-4 pb-4 text-xs text-muted">Profile editing, password change and email verification arrive in Phase 2.</p>
        </Panel>
        <Panel title="Current subscription">
          {sub ? (
            <dl className="p-4 grid grid-cols-[120px_1fr] gap-y-2">
              <dt className="text-muted">Plan</dt><dd>{sub.plan_name}</dd>
              <dt className="text-muted">Status</dt><dd><Badge tone={sub.status === "active" ? "success" : "warning"}>{sub.status}</Badge></dd>
              <dt className="text-muted">Period ends</dt><dd className="tabular">{new Date(sub.current_period_end).toISOString().slice(0, 10)}</dd>
              <dt className="text-muted">Payments</dt><dd className="tabular">{payments} recorded</dd>
            </dl>
          ) : <p className="p-4 text-muted">No subscription on record.</p>}
          <p className="px-4 pb-4 text-xs text-muted">Checkout, invoices, coupons and renewals use Razorpay in test mode from Phase 6. No payment is taken today.{hasPermission(s, "subscription.manage") ? " Seat management arrives in Phase 6." : ""}</p>
        </Panel>
      </div>
      <Panel title="Plans (configuration)">
        <table className="w-full text-[13px]">
          <caption className="sr-only">Subscription plans</caption>
          <thead><tr className="text-left text-xs text-muted border-b border-line bg-subtle/60"><th className="px-3 h-9 font-medium">Plan</th><th className="px-3 font-medium">Trial</th><th className="px-3 font-medium">Seats</th><th className="px-3 font-medium">Price</th><th className="px-3 font-medium">Entitlements</th></tr></thead>
          <tbody>{plans.map((p) => (
            <tr key={p.key} className="border-b border-line last:border-0">
              <td className="px-3 py-2 font-medium">{p.name}</td><td className="px-3 tabular">{p.trial_days} days</td><td className="px-3">{p.seat_based ? "Per seat" : "Individual"}</td>
              <td className="px-3 text-muted">{p.monthly_price_inr == null ? "Not set" : `₹${p.monthly_price_inr}/mo`}</td>
              <td className="px-3 py-2 text-xs text-muted">{p.entitlements.join(", ")}</td>
            </tr>
          ))}</tbody>
        </table>
      </Panel>
    </div>
  );
}
