export type CodeSystem = "ICD10CM" | "SYNTH_CPT" | "HCPCS";

export interface CodeNote { type: string; text: string; refs: string[] }
export interface CodeInfo {
  system: CodeSystem; code: string; desc: string; billable: boolean; parent: string | null;
  notes: CodeNote[]; attrs: Record<string, unknown>;
  release: { id: string; version: string; effective: string; expires: string | null; demo: boolean; licence: string; source: string };
}
export interface CodeLine { system: CodeSystem; code: string; primary: boolean; modifiers: string[]; units: number; evidence: string }
export type Severity = "error" | "warning" | "info";
export interface Alert { severity: Severity; code?: string; message: string; reference?: string }

/** Returns the code plus its ancestors (e.g. E11.22 -> E11.2 -> E11). */
export type Lookup = (system: CodeSystem, code: string) => CodeInfo | null;
export function lineage(lookup: Lookup, system: CodeSystem, code: string): CodeInfo[] {
  const out: CodeInfo[] = [];
  let cur = lookup(system, code);
  let guard = 0;
  while (cur && guard++ < 10) { out.push(cur); cur = cur.parent ? lookup(system, cur.parent) : null; }
  return out;
}
export const key = (l: { system: string; code: string }) => `${l.system}:${l.code}`;
