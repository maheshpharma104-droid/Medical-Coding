import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

/**
 * Server-rendered data table. Search, sort, filter and pagination are carried in the URL,
 * so they work without client JavaScript and every view is linkable.
 */
export interface Column<T> { key: string; label: string; sortable?: boolean; className?: string; render: (row: T) => React.ReactNode }

export interface TableParams { q: string; sort: string; dir: "asc" | "desc"; page: number; pageSize: number; filters: Record<string, string> }

export function parseTableParams(sp: Record<string, string | string[] | undefined>, opts: { sortable: string[]; defaultSort: string; filterKeys?: string[]; pageSize?: number }): TableParams {
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const sort = opts.sortable.includes(one("sort")) ? one("sort") : opts.defaultSort;
  const dir = one("dir") === "desc" ? "desc" : "asc";
  const page = Math.max(1, Math.min(10_000, parseInt(one("page"), 10) || 1));
  const filters: Record<string, string> = {};
  for (const k of opts.filterKeys ?? []) if (one(k)) filters[k] = one(k).slice(0, 60);
  return { q: one("q").slice(0, 80), sort, dir, page, pageSize: opts.pageSize ?? 25, filters };
}

function href(base: string, p: TableParams, over: Partial<TableParams>) {
  const m = { ...p, ...over };
  const u = new URLSearchParams();
  if (m.q) u.set("q", m.q);
  u.set("sort", m.sort); u.set("dir", m.dir);
  if (m.page > 1) u.set("page", String(m.page));
  for (const [k, v] of Object.entries(m.filters)) if (v) u.set(k, v);
  return `${base}?${u.toString()}`;
}

export function DataTable<T>({ base, columns, rows, total, params, rowKey, empty, caption }: {
  base: string; columns: Column<T>[]; rows: T[]; total: number; params: TableParams; rowKey: (r: T) => string; empty: React.ReactNode; caption: string;
}) {
  const pages = Math.max(1, Math.ceil(total / params.pageSize));
  const from = total === 0 ? 0 : (params.page - 1) * params.pageSize + 1;
  const to = Math.min(total, params.page * params.pageSize);
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-subtle/60 text-left">
              {columns.map((c) => {
                const activeSort = params.sort === c.key;
                const Icon = !activeSort ? ArrowUpDown : params.dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <th key={c.key} scope="col" className={`px-3 h-9 font-medium text-xs text-muted whitespace-nowrap ${c.className ?? ""}`}
                    aria-sort={activeSort ? (params.dir === "asc" ? "ascending" : "descending") : undefined}>
                    {c.sortable ? (
                      <Link href={href(base, params, { sort: c.key, dir: activeSort && params.dir === "asc" ? "desc" : "asc", page: 1 })} className="inline-flex items-center gap-1 hover:text-ink">
                        {c.label}<Icon size={12} aria-hidden />
                      </Link>
                    ) : c.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length}>{empty}</td></tr>
            ) : rows.map((r) => (
              <tr key={rowKey(r)} className="border-b border-line last:border-0 hover:bg-subtle/50">
                {columns.map((c) => <td key={c.key} className={`px-3 py-2 align-top ${c.className ?? ""}`}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-3 h-10 border-t border-line text-xs text-muted">
        <span className="tabular">{from}–{to} of {total}</span>
        <div className="flex items-center gap-1">
          <PageLink disabled={params.page <= 1} href={href(base, params, { page: params.page - 1 })}>Previous</PageLink>
          <span className="px-2 tabular">Page {params.page} of {pages}</span>
          <PageLink disabled={params.page >= pages} href={href(base, params, { page: params.page + 1 })}>Next</PageLink>
        </div>
      </div>
    </div>
  );
}

function PageLink({ disabled, href, children }: { disabled: boolean; href: string; children: React.ReactNode }) {
  if (disabled) return <span className="px-2 h-7 grid place-items-center rounded border border-line opacity-40" aria-disabled>{children}</span>;
  return <Link href={href} className="px-2 h-7 grid place-items-center rounded border border-line hover:bg-subtle">{children}</Link>;
}

export function TableToolbar({ base, params, filters }: { base: string; params: TableParams; filters?: { key: string; label: string; options: { value: string; label: string }[] }[] }) {
  return (
    <form action={base} method="get" className="flex flex-wrap items-center gap-2 p-3 border-b border-line">
      <input type="search" name="q" defaultValue={params.q} placeholder="Search…" aria-label="Search table"
        className="h-8 w-64 rounded-md border border-line bg-panel px-2.5" />
      {filters?.map((f) => (
        <select key={f.key} name={f.key} defaultValue={params.filters[f.key] ?? ""} aria-label={f.label} className="h-8 rounded-md border border-line bg-panel px-2">
          <option value="">{f.label}: all</option>
          {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ))}
      <input type="hidden" name="sort" value={params.sort} />
      <input type="hidden" name="dir" value={params.dir} />
      <button className="h-8 px-3 rounded-md bg-navy text-white text-xs font-medium dark:bg-teal dark:text-navy-900">Apply</button>
      {(params.q || Object.keys(params.filters).length > 0) && <Link href={base} className="text-xs text-muted hover:underline">Clear</Link>}
    </form>
  );
}
