import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, ClipboardCheck, FileText, GraduationCap, LineChart, Search, ShieldCheck, Sparkles } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { HeroDemo, CodeMarquee } from "@/components/landing/hero-demo";
import { ICD10CM_DEMO } from "../../db/seed/demo-codes";

export const metadata: Metadata = { title: "MedCodeIQ: Learn. Code. Audit. Excel." };

const MODULES = [
  { icon: GraduationCap, title: "Learn", body: "Pathways from anatomy and terminology to ICD-10-CM, HCC and E/M, with knowledge checks.", status: "Course catalogue now, lessons in Phase 2" },
  { icon: FileText, title: "Code", body: "A three-panel workspace: the doctor's note, your selected codes, and search with instructional notes.", status: "Available" },
  { icon: ShieldCheck, title: "Audit", body: "Automatic checks for Excludes1, missing additional codes, sequencing and laterality, then a score against the reference answer.", status: "Validation and scoring available" },
  { icon: LineChart, title: "Excel", body: "Accuracy and productivity trends, simulated internships and verifiable certificates.", status: "Phases 5 to 7" },
];

const MarkSvg = () => (
  <span className="h-8 w-8 rounded-lg bg-iris grid place-items-center shadow-card" aria-hidden>
    <svg viewBox="0 0 64 64" className="h-5 w-5"><path d="M27 12H19a7 7 0 0 0-7 7v26a7 7 0 0 0 7 7h12M37 12h8a7 7 0 0 1 7 7v17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /><path d="M29 22h6v7h7v6h-7v7h-6v-7h-7v-6h7z" fill="#C7D2FE" /><path d="M43 43l10 10" stroke="#C7D2FE" strokeWidth="6.5" strokeLinecap="round" /></svg>
  </span>
);

export default async function Landing() {
  const signedIn = !!(await getSession());
  const marquee = ICD10CM_DEMO.filter((c) => c.billable).slice(0, 28).map((c) => [c.code, c.desc.length > 42 ? c.desc.slice(0, 40) + "…" : c.desc] as [string, string]);
  return (
    <div className="min-h-full bg-bg">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/80 backdrop-blur">
        <div className="max-w-6xl mx-auto h-16 px-6 flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-[16px]"><MarkSvg /><span>MedCode<span className="text-accent">IQ</span></span></Link>
          <nav className="hidden md:flex items-center gap-6 text-[13.5px] text-muted">
            <a href="#modules" className="hover:text-ink">Platform</a>
            <a href="#workflow" className="hover:text-ink">How it works</a>
            <a href="#codes" className="hover:text-ink">Code sets</a>
            <a href="#trust" className="hover:text-ink">Trust</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {!signedIn && <Link href="/login" className="h-9 px-3 inline-flex items-center rounded-lg text-[13.5px] hover:bg-subtle">Sign in</Link>}
            <Link href="/app" className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg bg-iris text-white text-[13.5px] font-medium shadow-card hover:bg-iris-600">{signedIn ? "Open workspace" : "Try the workspace"}<ArrowRight size={15} /></Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-0 [background-image:radial-gradient(circle_at_20%_10%,rgb(79_70_229/0.10),transparent_45%),radial-gradient(circle_at_85%_30%,rgb(3_105_161/0.08),transparent_40%)]" aria-hidden />
          <div className="absolute inset-0 -z-0 opacity-[0.35] [background-image:linear-gradient(var(--surface-line)_1px,transparent_1px),linear-gradient(90deg,var(--surface-line)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" aria-hidden />
          <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-12 grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-muted shadow-card"><Sparkles size={13} className="text-accent" />ICD-10-CM · HCC · E/M · Surgery</p>
              <h1 className="mt-5 text-[44px] leading-[1.05] font-semibold tracking-[-0.025em]">Learn to code charts<br />the way <span className="text-accent">production teams</span> do.</h1>
              <p className="mt-5 text-[16px] leading-relaxed text-muted max-w-xl">MedCodeIQ is a training workspace for medical coders. Read a fictional doctor&apos;s note, find the right codes, let the checks catch your mistakes, and see your accuracy the moment you submit.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/app" className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-iris text-white font-medium shadow-card hover:bg-iris-600">Start coding a chart <ArrowRight size={16} /></Link>
                <Link href="/app/encoder" className="h-11 px-5 inline-flex items-center gap-2 rounded-lg border border-line bg-panel hover:bg-subtle"><Search size={16} />Look up a code</Link>
              </div>
              <p className="mt-5 text-[12px] text-muted">Fictional records only. Not affiliated with any encoder vendor. CPT® appears only under an AMA licence.</p>
            </div>
            <div id="hero-demo"><HeroDemo /></div>
          </div>
          <div className="relative max-w-6xl mx-auto px-6 pb-10"><CodeMarquee codes={marquee} /></div>
        </section>

        <section id="modules" className="max-w-6xl mx-auto px-6 py-16">
          <p className="text-[12px] font-medium text-accent">Platform</p>
          <h2 className="mt-1 text-[28px] font-semibold tracking-tight">Learn. Code. Audit. Excel.</h2>
          <p className="mt-2 text-muted max-w-2xl">One place to go from first lesson to production-style coding with feedback. Each card says honestly what works today.</p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MODULES.map(({ icon: Icon, title, body, status }) => (
              <div key={title} className="rounded-xl border border-line bg-panel p-5 shadow-card hover:-translate-y-0.5 hover:shadow-pop transition-all duration-200">
                <span className="h-9 w-9 rounded-lg bg-iris/10 text-accent grid place-items-center"><Icon size={18} /></span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1.5 text-[13.5px] text-muted leading-relaxed">{body}</p>
                <p className={`mt-4 text-[11px] font-medium rounded-full inline-flex px-2 py-0.5 ${status === "Available" || status.startsWith("Validation") ? "bg-success/10 text-success-ink" : "bg-subtle text-muted"}`}>{status}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="workflow" className="border-y border-line bg-panel">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <p className="text-[12px] font-medium text-accent">How it works</p>
            <h2 className="mt-1 text-[28px] font-semibold tracking-tight">From note to score in four steps</h2>
            <div className="mt-8 rounded-2xl border border-line bg-bg p-3 shadow-card">
              <div className="grid md:grid-cols-[1.1fr_1fr_1fr] gap-3 text-[12.5px]">
                <div className="rounded-xl bg-panel border border-line p-4">
                  <p className="text-[11px] font-semibold text-muted mb-2">DOCTOR&apos;S NOTE</p>
                  <p className="text-[10px] text-warning-ink mb-2">Fictional medical record — educational use only.</p>
                  <p className="text-muted">ASSESSMENT AND PLAN</p>
                  <p className="mt-1"><mark className="bg-iris/15 text-ink rounded px-0.5">Type 2 diabetes mellitus with diabetic chronic kidney disease</mark>, improving control.</p>
                  <p className="mt-1"><mark className="bg-iris/15 text-ink rounded px-0.5">Chronic kidney disease stage 3b</mark>, stable.</p>
                  <p className="mt-1">Hypertension, at goal on lisinopril.</p>
                </div>
                <div className="rounded-xl bg-panel border border-line p-4">
                  <p className="text-[11px] font-semibold text-muted mb-2">SELECTED CODES</p>
                  {[["E11.22", "Primary"], ["I12.9", ""], ["N18.32", ""], ["Z79.4", ""]].map(([c, t], i) => (
                    <p key={c} className="flex items-center gap-2 py-1.5 border-b border-line last:border-0"><span className="text-muted w-3">{i + 1}</span><span className="font-mono font-semibold">{c}</span>{t && <span className="text-[10px] rounded-full bg-iris text-white px-1.5">{t}</span>}</p>
                  ))}
                </div>
                <div className="rounded-xl bg-panel border border-line p-4 space-y-2">
                  <p className="text-[11px] font-semibold text-muted">CHECKS AND RESULT</p>
                  <p className="rounded-lg bg-error/10 text-error-ink px-2 py-1.5">I10 with CKD: use I12.- instead.</p>
                  <p className="rounded-lg bg-iris/10 text-accent px-2 py-1.5">E11.22: use additional code for CKD stage.</p>
                  <p className="rounded-lg bg-success/10 text-success-ink px-2 py-1.5 font-medium">Preliminary accuracy 100%</p>
                </div>
              </div>
            </div>
            <ol className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                ["Open a chart", "Pick a fictional HCC, E/M or surgery case from My charts or a project."],
                ["Find the codes", "Search by words or code, or review keyword-based AI suggestions and accept the ones you agree with."],
                ["Validate", "Checks flag Excludes1 conflicts, missing additional codes, sequencing and laterality."],
                ["Submit and learn", "See which codes were correct, missed or unsupported, with the rationale for each."],
              ].map(([t, b], i) => (
                <li key={t}><span className="font-mono text-[12px] text-accent">0{i + 1}</span><h3 className="mt-1 font-semibold">{t}</h3><p className="mt-1 text-[13.5px] text-muted leading-relaxed">{b}</p></li>
              ))}
            </ol>
          </div>
        </section>

        <section id="codes" className="max-w-6xl mx-auto px-6 py-16">
          <p className="text-[12px] font-medium text-accent">Code sets</p>
          <h2 className="mt-1 text-[28px] font-semibold tracking-tight">Diagnoses and procedures, handled properly</h2>
          <div className="mt-8 grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-panel p-6 shadow-card">
              <p className="flex items-center gap-2"><BookOpen size={16} className="text-accent" /><span className="font-semibold">ICD-10-CM diagnosis codes</span></p>
              <p className="mt-2 text-[13.5px] text-muted leading-relaxed">Published by CDC/NCHS and free to use. MedCodeIQ shows the hierarchy, Excludes and “use additional code” notes, and checks the release date against the date of service.</p>
              <p className="mt-4 font-mono text-[13px] rounded-lg bg-subtle px-3 py-2">E11.22 · Type 2 diabetes mellitus with diabetic chronic kidney disease</p>
              <p className="mt-3 text-[11px] text-muted">Now: demo subset of about 80 codes. Full official files: Phase 3.</p>
            </div>
            <div className="rounded-xl border border-line bg-panel p-6 shadow-card">
              <p className="flex items-center gap-2"><ClipboardCheck size={16} className="text-royal" /><span className="font-semibold">CPT® procedure codes</span></p>
              <p className="mt-2 text-[13.5px] text-muted leading-relaxed">CPT® is owned by the American Medical Association and needs a licence. Until MedCodeIQ has one, procedure practice uses clearly labelled synthetic IDs that teach the same skills: bundling, modifiers and laterality.</p>
              <p className="mt-4 font-mono text-[13px] rounded-lg bg-subtle px-3 py-2">SYN-P1201 · Laparoscopic removal of gallbladder <span className="text-royal">(synthetic)</span></p>
              <p className="mt-3 text-[11px] text-muted">Real CPT® content only after an AMA licence is in place.</p>
            </div>
          </div>
        </section>

        <section id="trust" className="max-w-6xl mx-auto px-6 pb-16">
          <div className="rounded-2xl bg-[#18181B] text-white p-8 md:p-10 grid md:grid-cols-[1.3fr_1fr] gap-8 items-center">
            <div>
              <h2 className="text-[24px] font-semibold tracking-tight">Ready to code your first chart?</h2>
              <p className="mt-2 text-white/70 text-[14px] leading-relaxed">Nine fictional practice charts are waiting: three HCC, three E/M and three surgery, from beginner to advanced.</p>
              <Link href="/app" className="mt-5 h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-white text-[#18181B] font-medium hover:bg-white/90">Open the workspace <ArrowRight size={16} /></Link>
            </div>
            <ul className="space-y-2 text-[13px] text-white/75">
              <li>• Every record is fictional and labelled for educational use only.</li>
              <li>• AI suggestions need your review; they are never accepted automatically.</li>
              <li>• Answer keys stay on the server and are never sent to your browser.</li>
              <li>• MedCodeIQ has not had a HIPAA assessment and holds no real patient data.</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap gap-4 text-[12px] text-muted">
          <span>© 2026 MedCodeIQ. Learn. Code. Audit. Excel.</span>
          <span className="ml-auto">ICD-10-CM: CDC/NCHS, public domain. CPT® is a registered trademark of the American Medical Association.</span>
        </div>
      </footer>
    </div>
  );
}
