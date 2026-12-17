"use client";
import { useState, useTransition } from "react";
import { BrandMark } from "@/components/brand/brand-mark";
import { PALETTES, contrast, type Branding } from "@/lib/branding/config";
import { saveBrandingAction, resetBrandingAction, type SaveState } from "./actions";

const field = "w-full h-9 rounded-lg border border-line bg-panel px-3";
const TEXTS: [keyof Branding, string, number, boolean?][] = [
  ["appName", "Application name", 60], ["companyName", "Company name", 80], ["tagline", "Tagline", 120],
  ["loginHeadline", "Sign-in page headline", 160], ["loginSubtext", "Sign-in page text", 400, true],
  ["certificateSignatory", "Certificate signatory name", 120], ["certificateTitle", "Certificate signatory title", 120],
  ["reportFooter", "Report footer", 300, true], ["emailFooter", "Email footer", 300, true],
];
const COLORS: [keyof Branding, string, string][] = [
  ["primaryColor", "Primary", "Buttons, sidebar mark, headings on dark panels"], ["primaryHover", "Primary hover", "Darker shade of primary"],
  ["accentColor", "Accent", "Links and highlights; must be readable on white"], ["highlightColor", "Highlight", "Small decorative touches only"],
];

export function BrandingForm({ initial, scope, hasOverride }: { initial: Branding; scope: "platform" | "institution"; hasOverride: boolean }) {
  const [b, setB] = useState<Branding>(initial);
  const [state, setState] = useState<SaveState>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof Branding>(k: K, v: Branding[K]) => setB((x) => ({ ...x, [k]: v }));
  const ratio = contrast(b.accentColor, "#FFFFFF");
  const btnRatio = contrast(b.primaryColor, "#FFFFFF");
  const onLogo = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(png|jpeg|svg\+xml)$/.test(f.type)) { setState({ ok: false, message: "Use a PNG, JPEG or SVG file." }); return; }
    if (f.size > 290_000) { setState({ ok: false, message: "The logo must be under 290 KB." }); return; }
    const r = new FileReader(); r.onload = () => set("logoDataUrl", String(r.result)); r.readAsDataURL(f);
  };
  return (
    <form className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6" onSubmit={(e) => { e.preventDefault(); start(async () => setState(await saveBrandingAction(b))); }}>
      <div className="space-y-6">
        <section className="rounded-xl border border-line bg-panel shadow-card p-5 space-y-4">
          <h2 className="text-[13px] font-semibold">Names and text</h2>
          {TEXTS.map(([k, label, max, multi]) => (
            <label key={k} className="block space-y-1">
              <span className="text-xs font-medium">{label}</span>
              {multi
                ? <textarea value={(b[k] as string) ?? ""} maxLength={max} rows={2} onChange={(e) => set(k, e.target.value as never)} className={`${field} h-auto py-2`} />
                : <input value={(b[k] as string) ?? ""} maxLength={max} required={k === "appName"} onChange={(e) => set(k, e.target.value as never)} className={field} />}
            </label>
          ))}
        </section>
        <section className="rounded-xl border border-line bg-panel shadow-card p-5 space-y-4">
          <h2 className="text-[13px] font-semibold">Colours</h2>
          <div className="flex flex-wrap gap-2">{PALETTES.map((p) => (
            <button key={p.key} type="button" onClick={() => setB((x) => ({ ...x, ...p.colors }))} className="h-8 px-3 rounded-lg border border-line text-[12.5px] flex items-center gap-2 hover:bg-subtle">
              {Object.values(p.colors).slice(0, 4).map((c, i) => <span key={i} className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: c }} />)}{p.label}
            </button>
          ))}</div>
          <div className="grid sm:grid-cols-2 gap-4">{COLORS.map(([k, label, hint]) => (
            <label key={k} className="flex items-center gap-3">
              <input type="color" value={b[k] as string} onChange={(e) => set(k, e.target.value.toUpperCase() as never)} className="h-9 w-12 rounded border border-line bg-panel" aria-label={label} />
              <span><span className="block text-xs font-medium">{label} <span className="font-mono text-muted">{b[k] as string}</span></span><span className="block text-[11px] text-muted">{hint}</span></span>
            </label>
          ))}</div>
          <p className={`text-xs ${ratio < 4.5 || btnRatio < 4.5 ? "text-warning-ink" : "text-muted"}`}>
            Contrast on white: accent {ratio.toFixed(1)}:1, primary {btnRatio.toFixed(1)}:1. {ratio < 4.5 || btnRatio < 4.5 ? "Below 4.5:1, text may be hard to read. Choose darker colours." : "Both meet the 4.5:1 guideline for text."}
          </p>
        </section>
        <section className="rounded-xl border border-line bg-panel shadow-card p-5 space-y-3">
          <h2 className="text-[13px] font-semibold">Logo</h2>
          <p className="text-xs text-muted">PNG, JPEG or SVG, square works best, under 290 KB. Without a logo, the built-in mark is shown in your primary colour.</p>
          <div className="flex items-center gap-3">
            <input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={(e) => onLogo(e.target.files?.[0])} className="text-xs" />
            {b.logoDataUrl && <button type="button" onClick={() => set("logoDataUrl", null)} className="h-8 px-3 rounded-lg border border-line text-xs hover:bg-subtle">Remove logo</button>}
          </div>
        </section>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-0 self-start">
        <div className="rounded-xl border border-line bg-panel shadow-card overflow-hidden">
          <p className="px-4 h-10 flex items-center text-[12px] font-semibold border-b border-line">Preview</p>
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-2.5"><BrandMark logo={b.logoDataUrl} size={32} /><span className="font-semibold">{b.appName || "…"}</span></div>
            <div className="rounded-lg p-4 text-white" style={{ background: b.primaryColor }}>
              <p className="font-semibold leading-snug">{b.loginHeadline}</p>
              <p className="text-xs opacity-70 mt-1">{b.tagline}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-9 px-4 rounded-lg text-white text-sm font-medium inline-flex items-center" style={{ background: b.primaryColor }}>Start coding</span>
              <span className="text-sm font-medium" style={{ color: b.accentColor }}>A link</span>
              <span className="h-2 w-6 rounded-full" style={{ background: b.highlightColor }} />
            </div>
          </div>
        </div>
        <button disabled={pending} className="w-full h-10 rounded-lg bg-iris text-white font-medium shadow-card hover:bg-iris-600 disabled:opacity-60">{pending ? "Saving…" : "Save branding"}</button>
        {scope === "institution" && hasOverride && <button type="button" disabled={pending} onClick={() => start(async () => setState(await resetBrandingAction()))} className="w-full h-9 rounded-lg border border-line text-sm hover:bg-subtle">Use platform branding instead</button>}
        {state && <p role="status" className={`text-sm ${state.ok ? "text-success-ink" : "text-error-ink"}`}>{state.message}</p>}
        <p className="text-[11px] text-muted">Changes are recorded in the audit trail. Certificates, reports and emails will use these values as those modules are built.</p>
      </aside>
    </form>
  );
}
