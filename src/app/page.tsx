import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Briefcase, CheckCircle2, FileText, GraduationCap, Search } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { getBranding } from "@/lib/branding/service";
import { BrandMark } from "@/components/brand/brand-mark";
import { BodyMapPicture } from "@/components/learn/body-picture";
import { HeroDemo } from "@/components/landing/hero-demo";
import { LIBRARY_SIZE } from "../../db/seed/chart-generator";

export async function generateMetadata(): Promise<Metadata> { const b = await getBranding(); return { title: { absolute: `${b.appName}: learn, practise and intern in medical coding` } }; }

const STEPS = [
  { icon: GraduationCap, colour: "bg-iris", title: "Learn", body: "Short visual lessons. Tap the heart, kidneys or knee on a diagram, learn each part and the conditions coders meet, then take a quick quiz.", points: ["7 clickable body systems", "Medical word building", "ICD-10-CM, HCC, E/M and surgery basics"] },
  { icon: FileText, colour: "bg-mint", title: "Practise", body: "Code fictional charts in a real-style coding tool. Checks catch common mistakes and you see your score with the reasons when you submit.", points: [`${LIBRARY_SIZE.hcc.toLocaleString("en-US")} HCC charts`, `${LIBRARY_SIZE.em} E/M and ${LIBRARY_SIZE.surgery} surgery charts`, "Beginner, intermediate and advanced"] },
  { icon: Briefcase, colour: "bg-highlight", title: "Intern", body: "A simulated internship: daily chart targets, an accuracy goal, attendance, a daily log and mentor feedback, in phases from training to production.", points: ["30, 60 or 90 day programmes", "90% accuracy target", "Clearly labelled as simulated"] },
];

export default async function Landing() {
  const signedIn = !!(await getSession());
  const b = await getBranding();
  const name = b.appName;
  return (
    <div className="min-h-full bg-bg">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 backdrop-blur">
        <div className="max-w-6xl mx-auto h-16 px-6 flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-[16px]"><BrandMark logo={b.logoDataUrl} size={34} /><span>{name}</span></Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#tool" className="hover:text-ink">Coding tool</a>
            <a href="#honest" className="hover:text-ink">Good to know</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {!signedIn && <Link href="/login" className="h-10 px-4 inline-flex items-center rounded-full text-sm font-semibold hover:bg-subtle">Sign in</Link>}
            <Link href="/app" className="h-10 px-5 inline-flex items-center gap-1.5 rounded-full bg-iris text-white text-sm font-semibold hover:bg-iris-600">{signedIn ? "Open my dashboard" : "Start learning"}<ArrowRight size={15} /></Link>
          </div>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-6 pt-14 pb-16 grid lg:grid-cols-[1.15fr_1fr] gap-10 items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-coral-50 text-[#B5452A] dark:text-highlight px-3 py-1 text-xs font-semibold"><span className="h-1.5 w-1.5 rounded-full bg-highlight" />For medical coding students and interns</p>
            <h1 className="mt-5 text-[46px] leading-[1.04] font-extrabold tracking-[-0.03em]">Learn it. Practise it.<br /><span className="text-iris">Intern with it.</span></h1>
            <p className="mt-5 text-[17px] leading-relaxed text-muted max-w-xl">{name} takes you from anatomy to production-style coding. Learn with pictures, practise on {(LIBRARY_SIZE.hcc + LIBRARY_SIZE.em + LIBRARY_SIZE.surgery).toLocaleString("en-US")} fictional charts, and work a simulated internship with daily targets.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/app/learn" className="h-12 px-6 inline-flex items-center gap-2 rounded-full bg-iris text-white font-semibold hover:bg-iris-600">Start the first lesson <ArrowRight size={16} /></Link>
              <Link href="/app/practice" className="h-12 px-6 inline-flex items-center gap-2 rounded-full border border-line bg-panel font-semibold hover:bg-subtle">Code a chart</Link>
            </div>
            <p className="mt-5 text-xs text-muted">Every patient and provider is fictional. Educational use only.</p>
          </div>
          <div className="relative rounded-[32px] border border-line bg-panel shadow-card p-6 grid grid-cols-[120px_1fr] gap-6 items-center">
            <div className="pointer-events-none"><BodyMapPicture /></div>
            <div>
              <p className="text-xs font-semibold text-highlight uppercase tracking-wide">Visual learning</p>
              <p className="mt-1 text-xl font-bold">Tap an organ. Learn the part. Find the code chapter.</p>
              <ul className="mt-4 space-y-2 text-sm">
                {[["Heart", "I00-I99 circulatory"], ["Kidneys", "N00-N99 genitourinary"], ["Lungs", "J00-J99 respiratory"], ["Pancreas", "E00-E89 endocrine"]].map(([o, c]) => (
                  <li key={o} className="flex items-center gap-2"><span className="h-6 px-2 rounded-full bg-iris-50 text-iris dark:bg-subtle dark:text-ink text-xs font-semibold inline-flex items-center">{o}</span><span className="text-muted">{c}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="how" className="bg-panel border-y border-line">
          <div className="max-w-6xl mx-auto px-6 py-16">
            <h2 className="text-[30px] font-extrabold tracking-tight">Three steps, one place</h2>
            <p className="mt-2 text-muted max-w-2xl">The same path coding programmes follow: study the basics, code a lot of charts with feedback, then work to production targets.</p>
            <div className="mt-8 grid md:grid-cols-3 gap-5">
              {STEPS.map(({ icon: Icon, colour, title, body, points }, i) => (
                <div key={title} className="rounded-3xl border border-line bg-bg p-6">
                  <div className="flex items-center gap-3"><span className={`h-11 w-11 rounded-2xl ${colour} text-white grid place-items-center`}><Icon size={20} /></span><span className="text-xs font-bold text-muted">STEP {i + 1}</span></div>
                  <h3 className="mt-4 text-xl font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-muted leading-relaxed">{body}</p>
                  <ul className="mt-4 space-y-1.5 text-sm">{points.map((p) => <li key={p} className="flex gap-2"><CheckCircle2 size={16} className="text-mint shrink-0 mt-0.5" />{p}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="tool" className="max-w-6xl mx-auto px-6 py-16 grid lg:grid-cols-[1fr_1.1fr] gap-10 items-center">
          <div>
            <h2 className="text-[30px] font-extrabold tracking-tight">A coding tool you can try right now</h2>
            <p className="mt-3 text-muted leading-relaxed">Search diagnosis codes by words or by code, read the instructional notes, and see how Excludes1 and “use additional code” rules work. Inside the app the same search sits next to each chart.</p>
            <Link href="/app/encoder" className="mt-6 h-11 px-5 inline-flex items-center gap-2 rounded-full border border-line bg-panel font-semibold hover:bg-subtle"><Search size={16} />Open code lookup</Link>
            <p className="mt-4 text-xs text-muted">Procedure practice uses labelled synthetic IDs (SYN-P…) because CPT® content needs an AMA licence.</p>
          </div>
          <div id="hero-demo"><HeroDemo /></div>
        </section>

        <section id="honest" className="max-w-6xl mx-auto px-6 pb-16">
          <div className="rounded-[32px] bg-iris text-white p-8 md:p-10 grid md:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <h2 className="text-[26px] font-extrabold tracking-tight">Ready when you are</h2>
              <p className="mt-2 text-white/75 leading-relaxed">Start with the heart, then code your first HCC chart. It takes about ten minutes.</p>
              <Link href="/app" className="mt-5 h-11 px-6 inline-flex items-center gap-2 rounded-full bg-white text-iris font-semibold hover:bg-white/90">Open {name} <ArrowRight size={16} /></Link>
            </div>
            <ul className="space-y-2 text-sm text-white/80">
              <li>• All charts, patients and providers are fictional and labelled for educational use only.</li>
              <li>• The internship is simulated: it is not employment or hospital experience, and it is not accredited.</li>
              <li>• Certificates from this platform are not professional coding certifications.</li>
              <li>• AI hints need your review. Answer keys stay on the server.</li>
              <li>• This platform has not had a HIPAA compliance assessment and holds no real patient data.</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap gap-4 text-xs text-muted">
          <span>© 2026 {b.companyName ?? name}.</span>
          <span className="ml-auto">ICD-10-CM: CDC/NCHS, public domain. CPT® is a registered trademark of the American Medical Association.</span>
        </div>
      </footer>
    </div>
  );
}
