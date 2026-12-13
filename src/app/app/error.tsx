"use client";
import { ErrorState } from "@/components/ui/page";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="max-w-xl space-y-3">
      <ErrorState title="Something went wrong loading this page." body={error.digest ? `Reference: ${error.digest}` : "Please try again."} />
      <button onClick={reset} className="h-8 px-3 rounded-md border border-line text-xs hover:bg-subtle">Try again</button>
    </div>
  );
}
