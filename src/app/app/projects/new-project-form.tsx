"use client";
import { useActionState } from "react";
import { createProjectAction, type FormState } from "./actions";

const KINDS = ["hcc","em","surgery","ed","inpatient","outpatient","radiology","anesthesia","pathology","oncology","cardiology","orthopaedics","denials","auditing"];
const input = "h-8 w-full rounded-md border border-line bg-panel px-2.5";

export function NewProjectForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createProjectAction, {});
  return (
    <form action={action} className="grid md:grid-cols-3 gap-3 p-4">
      <Field label="Project ID"><input name="code" required placeholder="PRJ-HCC-02" className={input} /></Field>
      <Field label="Project name"><input name="name" required className={input} /></Field>
      <Field label="Fictional client name"><input name="fictionalClient" required placeholder="Example Clinic (fictional)" className={input} /></Field>
      <Field label="Specialty"><input name="specialty" required className={input} /></Field>
      <Field label="Type"><select name="kind" className={input}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Quality %"><input name="quality" type="number" min={0} max={100} className={input} /></Field>
        <Field label="Cases/day"><input name="productivity" type="number" min={0} className={input} /></Field>
        <Field label="TAT hours"><input name="tatHours" type="number" min={1} className={input} /></Field>
      </div>
      <Field label="Description" wide><textarea name="description" required rows={2} className={`${input} h-auto py-1.5`} /></Field>
      <Field label="Scope of work" wide><textarea name="scope" required rows={2} className={`${input} h-auto py-1.5`} /></Field>
      <div className="md:col-span-3 flex items-center gap-3">
        <button disabled={pending} className="h-8 px-3 rounded-md bg-navy text-white text-xs font-medium disabled:opacity-60 dark:bg-teal dark:text-navy-900">{pending ? "Creating…" : "Create as draft"}</button>
        {state.error && <p role="alert" className="text-error-ink text-xs">{state.error}</p>}
      </div>
    </form>
  );
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`block space-y-1 ${wide ? "md:col-span-3" : ""}`}><span className="text-xs font-medium">{label}</span>{children}</label>;
}
