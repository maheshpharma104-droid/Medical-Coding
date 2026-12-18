"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, LogOut, Moon, Sun, Menu, X } from "lucide-react";
import { ICONS } from "./icons";
import { logoutAction } from "@/app/login/actions";
import { roleLabel } from "@/lib/roles";
import { BrandMark } from "@/components/brand/brand-mark";

export interface ShellLink { key: string; label: string; href: string; icon: string }
export interface TopShellProps {
  brand: { name: string; logo: string | null };
  top: ShellLink[];
  menu: ShellLink[];
  extraMenu?: ShellLink[];
  user: { name: string; email: string; roles: string[]; institution: string; isDemo: boolean };
  unread: number;
  children: React.ReactNode;
}

export function TopShell({ brand, top, menu, extraMenu = [], user, unread, children }: TopShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dark, setDark] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  useEffect(() => { setOpen(false); setMobile(false); }, [pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setMobile(false); } };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mcq-theme", next ? "dark" : "light");
    setDark(next);
  };
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(href + "/"))
    || (href === "/app/practice" && pathname.startsWith("/app/worklist/"));
  const initials = user.name.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

  return (
    <div className="min-h-dvh flex flex-col bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-panel focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-30 bg-panel/90 backdrop-blur border-b border-line">
        <div className="mx-auto max-w-[1400px] h-16 px-4 sm:px-6 flex items-center gap-3">
          <Link href="/app" className="flex items-center gap-2.5 shrink-0" aria-label={`${brand.name} home`}>
            <BrandMark logo={brand.logo} size={34} />
            <span className="hidden md:block font-bold tracking-tight text-[15px] leading-tight max-w-[150px]">{brand.name}</span>
          </Link>
          <nav aria-label="Main" className="hidden lg:flex items-center gap-1 ml-4">
            {top.map((m) => {
              const Icon = ICONS[m.icon]; const on = isActive(m.href);
              return (
                <Link key={m.key} href={m.href} aria-current={on ? "page" : undefined}
                  className={`relative h-10 px-3.5 inline-flex items-center gap-2 rounded-full text-[14px] font-medium ${on ? "bg-iris text-white shadow-card" : "text-muted hover:text-ink hover:bg-subtle"}`}>
                  {Icon && <Icon size={16} aria-hidden />}{m.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            {user.isDemo && <span className="hidden sm:inline-flex h-7 items-center rounded-full bg-coral-50 text-[#B4401F] px-2.5 text-xs font-semibold whitespace-nowrap">Demo · fictional data</span>}
            <Link href="/app/notifications" className="relative h-10 w-10 grid place-items-center rounded-full hover:bg-subtle text-muted hover:text-ink" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
              <Bell size={18} />{unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-highlight text-white text-[10px] font-bold grid place-items-center">{unread}</span>}
            </Link>
            <div className="relative" ref={menuRef}>
              <button onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" className="h-10 pl-1 pr-2 rounded-full flex items-center gap-1.5 hover:bg-subtle">
                <span className="h-8 w-8 rounded-full bg-iris-50 text-iris grid place-items-center text-xs font-bold dark:bg-subtle dark:text-ink">{initials}</span>
                <ChevronDown size={14} className="text-muted hidden sm:block" />
              </button>
              {open && (
                <div role="menu" className="absolute right-0 mt-2 w-72 rounded-2xl border border-line bg-panel shadow-pop p-2 pop">
                  <div className="px-3 py-2.5">
                    <p className="font-semibold truncate">{user.name}</p>
                    <p className="text-xs text-muted truncate">{user.email}</p>
                    <p className="text-xs text-muted mt-1">{user.roles.map(roleLabel).join(", ")}{user.institution ? ` · ${user.institution}` : ""}</p>
                  </div>
                  <div className="h-px bg-line my-1" />
                  {[...extraMenu, ...menu].map((m) => {
                    const Icon = ICONS[m.icon];
                    return <Link key={m.key} role="menuitem" href={m.href} className="flex items-center gap-2.5 h-10 px-3 rounded-lg hover:bg-subtle text-[14px]">{Icon && <Icon size={16} className="text-muted" aria-hidden />}{m.label}</Link>;
                  })}
                  <button role="menuitem" onClick={toggleTheme} className="w-full flex items-center gap-2.5 h-10 px-3 rounded-lg hover:bg-subtle text-[14px]">{dark ? <Sun size={16} className="text-muted" /> : <Moon size={16} className="text-muted" />}{dark ? "Light mode" : "Dark mode"}</button>
                  <div className="h-px bg-line my-1" />
                  <form action={logoutAction}><button role="menuitem" className="w-full flex items-center gap-2.5 h-10 px-3 rounded-lg hover:bg-subtle text-[14px]"><LogOut size={16} className="text-muted" />Sign out</button></form>
                </div>
              )}
            </div>
            <button className="lg:hidden h-10 w-10 grid place-items-center rounded-full hover:bg-subtle" aria-label="Open menu" aria-expanded={mobile} onClick={() => setMobile((v) => !v)}>{mobile ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
        {mobile && (
          <nav aria-label="Main" className="lg:hidden border-t border-line px-4 py-2 grid grid-cols-2 gap-1 pop">
            {top.map((m) => { const Icon = ICONS[m.icon]; const on = isActive(m.href); return <Link key={m.key} href={m.href} aria-current={on ? "page" : undefined} className={`h-11 px-3 rounded-xl flex items-center gap-2 font-medium ${on ? "bg-iris text-white" : "hover:bg-subtle"}`}>{Icon && <Icon size={16} />}{m.label}</Link>; })}
          </nav>
        )}
      </header>
      <main id="main" className="flex-1 mx-auto w-full max-w-[1400px] px-4 sm:px-6 py-6 fade-in">{children}</main>
      <footer className="mx-auto w-full max-w-[1400px] px-6 py-5 text-xs text-muted">All patients, providers and organisations are fictional. Educational use only. This platform has not had a HIPAA compliance assessment.</footer>
    </div>
  );
}
