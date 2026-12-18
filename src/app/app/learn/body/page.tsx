import type { Metadata } from "next";
import Link from "next/link";
import { requireAnyPermission } from "@/lib/auth/session";
import { SYSTEMS } from "@/content/anatomy";
import { BodyMapNav } from "@/components/learn/body-map-nav";

export const metadata: Metadata = { title: "Body explorer" };

export default async function BodyPage() {
  await requireAnyPermission(["learning.view", "learning.author"]);
  return (
    <div className="space-y-5">
      <div>
        <Link href="/app/learn" className="text-sm text-muted hover:text-ink">← Learn</Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">Body explorer</h1>
        <p className="text-muted mt-1 max-w-2xl">Every chart describes a body. Pick a system to see its parts, the words doctors use for them, and where its conditions sit in ICD-10-CM.</p>
      </div>
      <BodyMapNav systems={SYSTEMS.map(({ key, name, organ, color, summary, chapter }) => ({ key, name, organ, color, summary, chapter }))} />
    </div>
  );
}
