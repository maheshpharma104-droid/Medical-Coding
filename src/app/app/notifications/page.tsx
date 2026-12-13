import type { Metadata } from "next";
import { requireAnyPermission, dbContext } from "@/lib/auth/session";
import { withContext } from "@/lib/db/pool";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/ui/page";
import { markReadAction } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function Notifications() {
  const s = await requireAnyPermission(["dashboard.view"]);
  const rows = await withContext(dbContext(s), async (c) => (await c.query(
    `select id, kind, title, body, link, read_at, created_at from notifications where user_id = $1 order by created_at desc limit 100`, [s.userId])).rows);
  const unread = rows.filter((r) => !r.read_at).length;
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="Notifications" description={`${unread} unread`} actions={unread > 0 && (
        <form action={markReadAction}><input type="hidden" name="id" value="all" /><button className="h-8 px-3 rounded-md border border-line text-xs hover:bg-subtle">Mark all as read</button></form>
      )} />
      <Panel>
        {rows.length === 0 ? <EmptyState title="No notifications." /> : (
          <ul className="divide-y divide-line">
            {rows.map((n) => (
              <li key={n.id} className={`px-4 py-3 flex gap-3 ${n.read_at ? "" : "bg-teal/5"}`}>
                <div className="flex-1">
                  <p className="font-medium flex items-center gap-2">{n.title}<Badge>{n.kind}</Badge>{!n.read_at && <Badge tone="teal">new</Badge>}</p>
                  <p className="text-muted mt-0.5">{n.body}</p>
                  <p className="text-[11px] text-muted mt-1 tabular">{new Date(n.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                {!n.read_at && <form action={markReadAction}><input type="hidden" name="id" value={n.id} /><button className="text-xs underline text-muted">Mark read</button></form>}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
