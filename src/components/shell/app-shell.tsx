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

export interface ShellModule { key: string; label: string; href: string; icon: string; group: string; status: string; phase: number; shortcut?: string }
export interface ShellProps {
  modules: ShellModule[];
  user: { name: string; email: string; roles: string[]; institution: string; isDemo: boolean };
  unread: number;
  projects: { id: string; code: string; name: string }[];
  selectedProject: string | null;
  children: React.ReactNode;
}

const GROUPS = ["Work", "Learn", "Quality", "Reference", "Account"];

export function AppShell({ modules, user, unread, projects, selectedProject, children }: ShellProps) {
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
  const crumbs = buildCrumbs(pathname, active);

  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-panel focus:px-3 focus:py-2">Skip to content</a>
      <aside className={`${collapsed ? "w-14" : "w-60"} shrink-0 flex flex-col bg-navy text-[#C9D4E3] transition-[width] duration-150`} aria-label="Primary">
        <div className="h-12 flex items-center px-3 border-b border-white/10">
          <Link href="/app" className="flex items-center gap-2 min-w-0" aria-label="MedCodeIQ overview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/medcodeiq-icon-dark.svg" alt="" className="h-7 w-7 shrink-0" />
            {!collapsed && <span className="font-semibold text-white tracking-tight">MedCode<span className="text-teal-bright">IQ</span></span>}
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {GROUPS.map((g) => {
            const items = modules.filter((m) => m.group === g && m.status !== "planned");
            if (!items.length) return null;
            return (
              <div key={g} className="mb-2">
                {!collapsed && <p className="px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7F93AE]">{g}</p>}
                <ul>{items.map((m) => <NavItem key={m.key} m={m} active={active?.key === m.key} collapsed={collapsed} unread={unread} />)}</ul>
              </div>
            );
          })}
          {!collapsed && modules.some((m) => m.status === "planned") && (
            <details className="mt-2 border-t border-white/10 pt-2 group" open={modules.some((m) => m.status === "planned" && active?.key === m.key) || undefined}>
              <summary className="mx-2 px-2 h-8 flex items-center gap-2 rounded-md cursor-pointer list-none text-[#7F93AE] hover:text-white hover:bg-white/5">
                <ChevronsRight size={14} className="transition-transform group-open:rotate-90" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-wider">Coming soon</span>
                <span className="ml-auto text-[10px] rounded px-1 border border-white/15">{modules.filter((m) => m.status === "planned").length}</span>
              </summary>
              <p className="px-4 py-1 text-[11px] text-[#7F93AE]">Not built yet. Each page says which phase delivers it.</p>
              <ul className="opacity-80">{modules.filter((m) => m.status === "planned").map((m) => <NavItem key={m.key} m={m} active={active?.key === m.key} collapsed={false} unread={0} />)}</ul>
            </details>
          )}
        </nav>
        <button onClick={toggleSidebar} className="h-10 flex items-center gap-2 px-4 border-t border-white/10 hover:text-white" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /><span className="text-xs">Collapse</span><kbd className="ml-auto text-[10px] text-[#7F93AE]">[</kbd></>}
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-12 shrink-0 flex items-center gap-3 px-4 border-b border-line bg-panel">
          <button onClick={() => setPaletteOpen(true)} className="flex items-center gap-2 h-8 w-72 max-w-[40vw] rounded-md border border-line bg-bg px-2.5 text-muted hover:border-royal/60" aria-label="Search (Ctrl+K)">
            <Search size={14} /> <span className="truncate">Search modules, projects, courses…</span>
            <kbd className="ml-auto text-[10px] rounded border border-line px-1">Ctrl K</kbd>
          </button>
          <label className="flex items-center gap-2 text-xs text-muted">
            <span className="hidden md:inline">Project</span>
            <select value={selectedProject ?? ""} aria-label="Project selector"
              onChange={(e) => startTransition(() => selectProjectAction(e.target.value))}
              className="h-8 max-w-[220px] rounded-md border border-line bg-panel px-2 text-ink">
              <option value="">All projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
            </select>
          </label>
          <div className="ml-auto flex items-center gap-1">
            {user.isDemo && <span className="hidden md:inline text-[10px] font-medium uppercase tracking-wide rounded border border-warning/40 text-warning-ink px-1.5 py-0.5 mr-2">Demo account · fictional data</span>}
            <button onClick={() => setHelpOpen(true)} className="h-8 w-8 grid place-items-center rounded-md hover:bg-subtle" aria-label="Keyboard shortcuts"><Keyboard size={16} /></button>
            <button onClick={toggleTheme} className="h-8 w-8 grid place-items-center rounded-md hover:bg-subtle" aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
            <Link href="/app/notifications" className="relative h-8 w-8 grid place-items-center rounded-md hover:bg-subtle" aria-label={`Notifications, ${unread} unread`}>
              <Bell size={16} />
              {unread > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-teal" />}
            </Link>
            <div className="flex items-center gap-2 pl-2 ml-1 border-l border-line">
              <div className="h-7 w-7 rounded-full bg-navy text-white grid place-items-center text-[11px] font-semibold dark:bg-teal dark:text-navy-900" aria-hidden>{initials(user.name)}</div>
              <div className="hidden lg:block leading-tight">
                <p className="text-xs font-medium">{user.name}</p>
                <p className="text-[11px] text-muted">{user.roles.map(roleLabel).join(", ")} · {user.institution}</p>
              </div>
              <form action={logoutAction}><button className="h-8 w-8 grid place-items-center rounded-md hover:bg-subtle" aria-label="Sign out" title="Sign out"><LogOut size={16} /></button></form>
            </div>
          </div>
        </header>
        <nav aria-label="Breadcrumb" className="px-6 pt-3 text-xs text-muted">
          <ol className="flex items-center gap-1">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-1">
                {i > 0 && <ChevronRight size={12} aria-hidden />}
                {i === crumbs.length - 1 ? <span aria-current="page" className="text-ink">{c.label}</span> : <Link href={c.href} className="hover:underline">{c.label}</Link>}
              </li>
            ))}
          </ol>
        </nav>
        <main id="main" className="flex-1 overflow-y-auto px-6 py-4">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} modules={modules} />
      {helpOpen && <ShortcutHelp modules={modules} onClose={() => setHelpOpen(false)} />}
    </div>
  );
}

function NavItem({ m, active, collapsed, unread }: { m: ShellModule; active: boolean; collapsed: boolean; unread: number }) {
  const Icon = ICONS[m.icon];
  return (
    <li>
      <Link href={m.href} title={collapsed ? m.label : undefined} aria-current={active ? "page" : undefined}
        className={`mx-2 flex items-center gap-2.5 rounded-md px-2 h-8 ${active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white"}`}>
        {Icon && <Icon size={16} className={active ? "text-teal-bright" : ""} aria-hidden />}
        {!collapsed && <span className="truncate flex-1">{m.label}</span>}
        {!collapsed && m.status === "planned" && <span className="text-[9px] rounded px-1 border border-white/15 text-[#7F93AE]">P{m.phase}</span>}
        {!collapsed && m.key === "notifications" && unread > 0 && <span className="text-[10px] rounded-full bg-teal text-navy-900 px-1.5 font-semibold tabular">{unread}</span>}
      </Link>
    </li>
  );
}

function ShortcutHelp({ modules, onClose }: { modules: ShellModule[]; onClose: () => void }) {
  const rows: [string, string][] = [["Ctrl K or /", "Search"], ["[", "Collapse or expand sidebar"], ["?", "Show this help"], ["Esc", "Close dialogs"],
    ...modules.filter((m) => m.shortcut).map((m) => [m.shortcut!, `Go to ${m.label}`] as [string, string])];
  return (
    <div className="fixed inset-0 z-40 bg-black/40 grid place-items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="w-[420px] rounded-lg bg-panel border border-line p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-semibold mb-3">Keyboard shortcuts</h2>
        <table className="w-full text-xs"><tbody>
          {rows.map(([k, v]) => <tr key={k} className="border-t border-line"><td className="py-1.5 pr-4"><kbd className="rounded border border-line px-1.5 py-0.5 bg-subtle">{k}</kbd></td><td>{v}</td></tr>)}
        </tbody></table>
        <p className="mt-3 text-[11px] text-muted">Coding-workspace shortcuts (validate, save draft, submit) arrive with the workspace in Phase 5.</p>
      </div>
    </div>
  );
}

function buildCrumbs(pathname: string, active?: ShellModule) {
  const crumbs = [{ label: "MedCodeIQ", href: "/app" }];
  if (active && active.href !== "/app") crumbs.push({ label: active.label, href: active.href });
  if (active && pathname !== active.href && pathname.startsWith(active.href + "/")) {
    const rest = decodeURIComponent(pathname.slice(active.href.length + 1)).split("/")[0];
    crumbs.push({ label: rest, href: pathname });
  }
  if (!active || active.href === "/app") crumbs[0] = { label: "Dashboard", href: "/app" };
  return crumbs;
}

function initials(n: string) { return n.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase(); }

