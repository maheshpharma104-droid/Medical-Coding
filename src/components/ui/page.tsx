import Link from "next/link";
import { Construction, Inbox, AlertTriangle } from "lucide-react";

export function PageHeader({ title, description, actions, badge }: { title: string; description?: string; actions?: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight flex items-center gap-2">{title}{badge}</h1>
        {description && <p className="text-muted mt-0.5 max-w-3xl">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, children, actions, className = "" }: { title?: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-panel ${className}`}>
      {title && <header className="flex items-center justify-between h-10 px-4 border-b border-line"><h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h2>{actions}</header>}
      <div>{children}</div>
    </section>
  );
}

const TONES = {
  neutral: "border-line text-muted",
  success: "border-success/40 text-success-ink-ink",
  warning: "border-warning/40 text-warning-ink-ink",
  error: "border-error/40 text-error-ink-ink",
  info: "border-royal/40 text-royal dark:text-royal-bright",
  teal: "border-teal/40 text-accent",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded border px-1.5 py-px text-[11px] font-medium whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-6">
      <Inbox size={22} className="text-muted mb-2" aria-hidden />
      <p className="font-medium">{title}</p>
      {body && <p className="text-muted text-xs mt-1 max-w-md">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, body }: { title: string; body?: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-error/40 bg-error/5 p-4">
      <AlertTriangle size={18} className="text-error-ink shrink-0" aria-hidden />
      <div><p className="font-medium">{title}</p>{body && <p className="text-muted text-xs mt-0.5">{body}</p>}</div>
    </div>
  );
}

export function NotYetAvailable({ phase, summary, items }: { phase: number; summary: string; items?: string[] }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-panel p-6 max-w-3xl">
      <div className="flex items-center gap-2 mb-2"><Construction size={16} className="text-warning-ink" aria-hidden /><p className="font-medium">Not yet available: scheduled for Phase {phase}</p></div>
      <p className="text-muted">{summary}</p>
      {items && items.length > 0 && <ul className="mt-3 list-disc pl-5 text-muted space-y-0.5">{items.map((i) => <li key={i}>{i}</li>)}</ul>}
      <p className="mt-4 text-xs text-muted">No sample numbers or placeholder records are shown here, so nothing on this page can be mistaken for working functionality. See the <Link className="underline" href="/app/admin">roadmap in Administration</Link>.</p>
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="px-4 py-3">
      <p className="text-[11px] uppercase tracking-wide text-muted">{label}</p>
      <p className="text-xl font-semibold tabular mt-0.5">{value}</p>
      {hint && <p className="text-[11px] text-muted mt-0.5">{hint}</p>}
    </div>
  );
}

export const FICTIONAL_LABEL = "Fictional medical record — educational use only.";
