"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Bell, ChevronsLeft, ChevronsRight, LogOut, Moon, Search, Sun, Keyboard, ChevronRight } from "lucide-react";
import { ICONS } from "./icons";
import { CommandPalette } from "./command-palette";
import { logoutAction } from "@/app/login/actions";
import { selectProjectAction } from "@/app/app/shell-actions";
import { roleLabel } from "@/lib/roles";
import { BrandMark } from "@/components/brand/brand-mark";
import { findSpecialty } from "@/lib/specialties";

export interface ShellModule { key: string; label: string; href: string; icon: string; group: string; status: string; phase: number; shortcut?: string }
export interface ShellProps {
  brand: { name: string; logo: string | null };
  modules: ShellModule[];
  /** Specialties that are open now, shown as direct links in the sidebar. */
  specialties?: { key: string; label: string }[];
  todo?: number;
  user: { name: string; email: string; roles: string[]; institution: string; isDemo: boolean };
  unread: number;
  projects: { id: string; code: string; name: string }[];
  selectedProject: string | null;
  children: React.ReactNode;
}


export function AppShell({ brand, modules, specialties = [], todo = 0, user, unread, projects, selectedProject, children }: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [, startTransition] = useTransition();
  const seq = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    setCollapsed(localStorage.getItem("mcq-sidebar") === "collapsed");
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleSidebar = useCallback(() => {
    setCollapsed((c) => { localStorage.setItem("mcq-sidebar", c ? "open" : "collapsed"); return !c; });
  }, []);
  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mcq-theme", next ? "dark" : "light");
    setDark(next);
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+K or "/" search, "[" sidebar, "?" help, "g <key>" navigation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen(true); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/") { e.preventDefault(); setPaletteOpen(true); return; }
      if (e.key === "?") { setHelpOpen((v) => !v); return; }
      if (e.key === "[") { toggleSidebar(); return; }
      if (e.key === "Escape") { setHelpOpen(false); return; }
      const now = Date.now();
      if (seq.current?.key === "g" && now - seq.current.at < 1200) {
        const m = modules.find((m) => m.shortcut === `g ${e.key.toLowerCase()}`);
        seq.current = null;
        if (m) { e.preventDefault(); router.push(m.href); }
        return;
      }
      if (e.key === "g") seq.current = { key: "g", at: now };
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modules, router, toggleSidebar]);

  const active = [...modules].sort((a, b) => b.href.length - a.href.length).find((m) => pathname === m.href || pathname.startsWith(m.href + "/"));
  const crumbs = buildCrumbs(pathname, active, brand.name);

  // Projects is a manager tool: learners reach a project's SOP from its specialty page.
  const manages = modules.some((m) => m.key === "assign");
  const primary = modules.filter((m) => m.status !== "planned" && m.group !== "Account" && (manages || m.key !== "projects"));
  const account = modules.filter((m) => m.status !== "planned" && m.group === "Account");
  const planned = modules.filter((m) => m.status === "planned");
  const allSpecialties = primary.find((m) => m.key === "specialties");
  const specialtyItems: ShellModule[] = allSpecialties ? [
    ...specialties.map((sp) => ({ key: `sp-${sp.key}`, label: sp.label, href: `/app/specialties/${sp.key}`, icon: "", group: "Specialties", status: "partial", phase: 2 })),
    allSpecialties,
  ] : [];
  const sections: [string, ShellModule[]][] = [
    ["Work", primary.filter((m) => m.group === "Work" && m.key !== "specialties")],
    ["Specialties", specialtyItems],
    ["Team", primary.filter((m) => m.group === "Team")],
    ["Learn", primary.filter((m) => !["Work", "Team"].includes(m.group))],
  ];
  const spActive = pathname.startsWith("/app/specialties/") ? `sp-${pathname.split("/")[3]}` : null;

  return (
    <div className="flex h-dvh overflow-hidden bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-panel focus:px-3 focus:py-2">Skip to content</a>
      <aside className={`${collapsed ? "w-[60px]" : "w-[232px]"} shrink-0 flex flex-col bg-side border-r border-line transition-[width] duration-150`} aria-label="Primary">
        <div className="h-14 flex items-center px-3.5">
          <Link href="/app" className="flex items-center gap-2.5 min-w-0" aria-label={`${brand.name} home`}>
            <BrandMark logo={brand.logo} size={32} />
            {!collapsed && <span className="font-semibold tracking-tight text-[14px] leading-tight line-clamp-2">{brand.name}</span>}
          </Link>
        </div>
        <div className="px-2.5 pb-2">
          <Link href="/app/encoder" title="Look up a code" className={`flex items-center gap-2 h-9 rounded-lg border border-line bg-panel shadow-card text-muted hover:text-ink hover:border-iris/50 ${collapsed ? "justify-center" : "px-2.5"}`}>
            <Search size={15} aria-hidden />{!collapsed && <><span className="text-sm flex-1">Look up a code</span><kbd className="text-[10px] rounded border border-line px-1">g e</kbd></>}
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto py-1">
          {sections.map(([g, items]) => items.length > 0 && (
            <div key={g} className="mb-3">
              {!collapsed && <p className="px-4 pt-1 pb-1 text-[11px] font-medium text-muted/80">{g}</p>}
              <ul className="space-y-px">{items.map((m) => <NavItem key={m.key} m={m} active={spActive && specialties.some((x) => `sp-${x.key}` === spActive) ? m.key === spActive : active?.key === m.key} collapsed={collapsed} badge={m.key === "worklist" ? todo : 0} />)}</ul>
            </div>
          ))}
          {!collapsed && planned.length > 0 && (
            <details className="mt-1 group" open={planned.some((m) => active?.key === m.key) || undefined}>
              <summary className="mx-2 px-2 h-8 flex items-center gap-2 rounded-md cursor-pointer list-none text-muted hover:text-ink hover:bg-subtle">
                <ChevronRight size={14} className="transition-transform group-open:rotate-90" aria-hidden />
                <span className="text-[13px]">Coming soon</span>
                <span className="ml-auto text-[11px] tabular text-muted">{planned.length}</span>
              </summary>
              <p className="px-4 py-1 text-[11px] text-muted">Not built yet. Each page says which phase delivers it.</p>
              <ul className="space-y-px opacity-75">{planned.map((m) => <NavItem key={m.key} m={m} active={active?.key === m.key} collapsed={false} badge={0} />)}</ul>
            </details>
          )}
        </nav>
        <div className="border-t border-line py-2">
          <ul className="space-y-px">{account.map((m) => <NavItem key={m.key} m={m} active={active?.key === m.key} collapsed={collapsed} badge={m.key === "notifications" ? unread : 0} />)}</ul>
          <button onClick={toggleSidebar} className={`mt-1 mx-2 h-8 flex items-center gap-2 rounded-md px-2 text-muted hover:text-ink hover:bg-subtle ${collapsed ? "justify-center w-[44px]" : "w-[216px]"}`} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronsRight size={15} /> : <><ChevronsLeft size={15} /><span className="text-[13px]">Collapse</span><kbd className="ml-auto text-[10px] border border-line rounded px-1">[</kbd></>}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 shrink-0 flex items-center gap-3 px-5 border-b border-line bg-panel/80 backdrop-blur">
          <nav aria-label="Breadcrumb" className="text-sm text-muted min-w-0 flex-1">
            <ol className="flex items-center gap-1.5">
              {crumbs.map((c, i) => (
                <li key={c.href} className="flex items-center gap-1.5 min-w-0">
                  {i > 0 && <ChevronRight size={13} className="shrink-0" aria-hidden />}
                  {i === crumbs.length - 1 ? <span aria-current="page" className="text-ink font-medium truncate">{c.label}</span> : <Link href={c.href} className="hover:text-ink truncate">{c.label}</Link>}
                </li>
              ))}
            </ol>
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setPaletteOpen(true)} className="hidden lg:flex items-center gap-2 h-8 w-48 rounded-md border border-line bg-bg px-2.5 text-muted hover:border-iris/50" aria-label="Search (Ctrl+K)">
              <Search size={14} /> <span className="truncate text-[13px]">Search…</span>
              <kbd className="ml-auto text-[10px] rounded border border-line px-1">Ctrl K</kbd>
            </button>
            <select value={selectedProject ?? ""} aria-label="Project filter"
              onChange={(e) => startTransition(() => selectProjectAction(e.target.value))}
              className="h-8 max-w-[200px] rounded-md border border-line bg-panel px-2 text-[13px] text-ink">
              <option value="">All projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
            </select>
            {user.isDemo && <span className="hidden xl:inline whitespace-nowrap text-[11px] font-medium rounded-full bg-warning/10 text-warning-ink px-2 py-0.5">Demo · fictional data</span>}
            <button onClick={() => setHelpOpen(true)} className="h-8 w-8 grid place-items-center rounded-md text-muted hover:text-ink hover:bg-subtle" aria-label="Keyboard shortcuts"><Keyboard size={16} /></button>
            <button onClick={toggleTheme} className="h-8 w-8 grid place-items-center rounded-md text-muted hover:text-ink hover:bg-subtle" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
            <Link href="/app/notifications" className="relative h-8 w-8 grid place-items-center rounded-md text-muted hover:text-ink hover:bg-subtle" aria-label={`Notifications, ${unread} unread`}>
              <Bell size={16} />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-iris ring-2 ring-panel" />}
            </Link>
            <div className="flex items-center gap-2 pl-2 ml-1 border-l border-line">
              <div className="h-7 w-7 rounded-full bg-iris-50 text-iris-600 dark:bg-iris/30 dark:text-teal-bright grid place-items-center text-[11px] font-semibold" aria-hidden>{initials(user.name)}</div>
              <div className="hidden 2xl:block leading-tight whitespace-nowrap">
                <p className="text-[13px] font-medium">{user.name}</p>
                <p className="text-[11px] text-muted">{user.roles.map(roleLabel).join(", ")}</p>
              </div>
              <form action={logoutAction}><button className="h-8 w-8 grid place-items-center rounded-md text-muted hover:text-ink hover:bg-subtle" aria-label="Sign out" title="Sign out"><LogOut size={16} /></button></form>
            </div>
          </div>
        </header>
        <main id="main" className="flex-1 overflow-y-auto px-6 py-5 fade-in">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} modules={modules} />
      {helpOpen && <ShortcutHelp modules={modules} onClose={() => setHelpOpen(false)} />}
    </div>
  );
}

function NavItem({ m, active, collapsed, badge }: { m: ShellModule; active: boolean; collapsed: boolean; badge: number }) {
  const Icon = ICONS[m.icon];
  return (
    <li>
      <Link href={m.href} title={collapsed ? m.label : undefined} aria-current={active ? "page" : undefined}
        className={`relative mx-2 flex items-center gap-2.5 rounded-md px-2 h-8 text-[13.5px] ${active ? "bg-panel text-ink font-medium shadow-card ring-1 ring-line before:absolute before:-left-2 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-highlight" : "text-muted hover:text-ink hover:bg-subtle"}`}>
        {Icon ? <Icon size={16} strokeWidth={active ? 2.2 : 1.8} className={active ? "text-iris dark:text-teal-bright" : ""} aria-hidden />
          : <span className="w-4 grid place-items-center" aria-hidden><span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-highlight" : "bg-muted/50"}`} /></span>}
        {!collapsed && <span className="truncate flex-1">{m.label}</span>}
        {!collapsed && m.status === "planned" && <span className="text-[10px] tabular text-muted">P{m.phase}</span>}
        {!collapsed && badge > 0 && <span className={`text-[10px] rounded-full px-1.5 font-semibold tabular ${m.key === "notifications" ? "bg-iris text-white" : "bg-subtle text-ink ring-1 ring-line"}`}>{badge}</span>}
      </Link>
    </li>
  );
}

function ShortcutHelp({ modules, onClose }: { modules: ShellModule[]; onClose: () => void }) {
  const rows: [string, string][] = [["Ctrl K or /", "Search"], ["[", "Collapse or expand sidebar"], ["?", "Show this help"], ["Esc", "Close dialogs"],
    ...modules.filter((m) => m.shortcut).map((m) => [m.shortcut!, `Go to ${m.label}`] as [string, string])];
  return (
    <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] grid place-items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="w-[420px] rounded-xl bg-panel border border-line p-5 shadow-pop fade-in" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-semibold mb-3">Keyboard shortcuts</h2>
        <table className="w-full text-xs"><tbody>
          {rows.map(([k, v]) => <tr key={k} className="border-t border-line"><td className="py-1.5 pr-4"><kbd className="rounded border border-line px-1.5 py-0.5 bg-subtle">{k}</kbd></td><td>{v}</td></tr>)}
        </tbody></table>
        <p className="mt-3 text-[11px] text-muted">In the coding screen: Ctrl+S save draft, Ctrl+Enter validate, / search codes, Alt+↑/↓ reorder codes.</p>
      </div>
    </div>
  );
}

function buildCrumbs(pathname: string, active: ShellModule | undefined, appName: string) {
  const crumbs = [{ label: appName, href: "/app" }];
  if (active && active.href !== "/app") crumbs.push({ label: active.key === "specialties" ? "Specialties" : active.label, href: active.href });
  if (active && pathname !== active.href && pathname.startsWith(active.href + "/")) {
    const rest = decodeURIComponent(pathname.slice(active.href.length + 1)).split("/")[0];
    crumbs.push({ label: active.key === "specialties" ? (findSpecialty(rest)?.label ?? rest) : rest, href: pathname });
  }
  if (!active || active.href === "/app") crumbs[0] = { label: "Home", href: "/app" };
  return crumbs;
}

function initials(n: string) { return n.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase(); }

