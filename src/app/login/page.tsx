import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./login-form";
import { getBranding } from "@/lib/branding/service";
import { BrandMark } from "@/components/brand/brand-mark";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/app");
  const b = await getBranding();
  const showDemo = process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_ACCOUNTS === "true";
  return (
    <main className="min-h-full grid lg:grid-cols-[1fr_440px]">
      <section className="relative overflow-hidden hidden lg:flex flex-col justify-between bg-iris text-white p-12">
        <div className="absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-teal/40 blur-3xl" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="/" className="relative self-start flex items-center gap-3"><span className="rounded-xl ring-1 ring-white/20"><BrandMark logo={b.logoDataUrl} size={44} /></span><span><span className="block text-lg font-semibold">{b.appName}</span>{b.tagline && <span className="block text-xs text-white/65">{b.tagline}</span>}</span></a>
        <div className="relative max-w-lg space-y-4">
          <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.02em]">{b.loginHeadline}</h1>
          <p className="text-white/65 leading-relaxed">{b.loginSubtext}
          </p>
        </div>
        <p className="relative text-xs text-white/55">
          All patient records here are fictional and for educational use only. This platform is not affiliated with any
          encoder vendor. CPT content is used only under an AMA licence; until then synthetic identifiers are shown.
        </p>
      </section>
      <section className="flex flex-col justify-center p-8 sm:px-14 bg-panel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="flex items-center gap-2.5 mb-10 lg:hidden"><BrandMark logo={b.logoDataUrl} size={36} /><span className="font-semibold">{b.appName}</span></span>
        <h2 className="text-xl font-semibold mb-1">Sign in</h2>
        <p className="text-muted mb-6">Use your {b.appName} account.</p>
        <LoginForm />
        {showDemo && (
          <div className="mt-8 rounded-md border border-line bg-subtle p-3 text-xs text-muted space-y-1">
            <p className="font-medium text-ink">Development demo accounts (fictional)</p>
            <p>superadmin@demo.medcodeiq.test, and admin, lead, auditor, trainer, coder, student @lumenridge.demo.medcodeiq.test</p>
            <p>Password: the DEMO_PASSWORD value used when seeding.</p>
          </div>
        )}
        <p className="mt-6 text-xs text-muted">Self-service sign-up, email verification and password reset arrive in Phase 2.</p>
      </section>
    </main>
  );
}
