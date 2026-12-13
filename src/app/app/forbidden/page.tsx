import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function Forbidden() {
  return (
    <div className="max-w-lg rounded-lg border border-line bg-panel p-6">
      <div className="flex items-center gap-2 mb-2"><ShieldAlert size={18} className="text-error-ink" aria-hidden /><h1 className="font-semibold">You do not have access to this page</h1></div>
      <p className="text-muted">Your role does not include the permission this module requires. Access is checked on the server, so changing the URL will not grant it. Ask your institution administrator if you need access.</p>
      <Link href="/app" className="inline-block mt-4 text-xs underline">Back to overview</Link>
    </div>
  );
}
