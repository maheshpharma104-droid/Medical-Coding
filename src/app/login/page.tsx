import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/app");
  const showDemo = process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_ACCOUNTS === "true";
  return (
    <main className="min-h-full grid lg:grid-cols-[1fr_440px]">
      <section className="relative overflow-hidden hidden lg:flex flex-col justify-between bg-[#18181B] text-white p-12">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-iris/40 blur-3xl" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <a href="/" className="relative self-start"><img src="/brand/medcodeiq-horizontal-dark.svg" alt="MedCodeIQ: Learn. Code. Audit. Excel." className="h-12 w-auto" /></a>
        <div className="relative max-w-lg space-y-4">
          <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.02em]">Medical coding education and simulated production, in one workspace.</h1>
          <p className="text-white/65 leading-relaxed">
            Learn the code sets, code fictional records in a professional three-panel workspace, and get audited against
            reference answers with configurable accuracy rules.
          </p>
        </div>
        <p className="relative text-xs text-white/55">
          All patient records in MedCodeIQ are fictional and for educational use only. MedCodeIQ is not affiliated with any
          encoder vendor. CPT content is used only under an AMA licence; until then synthetic identifiers are shown.
        </p>
      </section>
      <section className="flex flex-col justify-center p-8 sm:px-14 bg-panel">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/medcodeiq-horizontal-light.svg" alt="MedCodeIQ" className="h-11 w-auto self-start mb-10 lg:hidden dark:hidden" />
        <h2 className="text-xl font-semibold mb-1">Sign in</h2>
        <p className="text-muted mb-6">Use your MedCodeIQ account.</p>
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
