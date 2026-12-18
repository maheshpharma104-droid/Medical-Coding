import type { Metadata } from "next";
import Link from "next/link";
import { requireAnyPermission } from "@/lib/auth/session";
import { Glossary } from "@/components/learn/glossary";
import { GLOSSARY } from "@/content/glossary";

export const metadata: Metadata = { title: "Coding terminology" };

export default async function GlossaryPage() {
  await requireAnyPermission(["learning.view", "learning.author"]);
  return (
    <div className="space-y-5">
      <div>
        <Link href="/app/learn" className="text-sm text-muted hover:text-ink">← Learn</Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1">Coding terminology</h1>
        <p className="text-muted mt-1 max-w-3xl">{GLOSSARY.length} words and abbreviations used every day in coding jobs, in plain English. Read the list, or switch to flashcards and test yourself. Then take the <Link href="/app/learn/vocab/coding-terms" className="text-iris font-semibold hover:underline">terminology quiz</Link>.</p>
      </div>
      <div data-pv-glossary><Glossary /></div>
    </div>
  );
}
