/* In-browser search over the demo seed data (ICD-10-CM demo subset + synthetic procedure IDs).
 * Used by the public landing-page demo and the static preview; the app itself searches the database. */
import { ICD10CM_DEMO, SYNTHETIC_PROCEDURES, type DemoCode } from "../../../db/seed/demo-codes";

export interface DemoHit { system: "ICD10CM" | "SYNTH_CPT"; code: string; desc: string; billable: boolean; notes: { type: string; text: string }[]; synonyms: string[]; parent: string | null }
const ALL: DemoHit[] = ([["ICD10CM", ICD10CM_DEMO], ["SYNTH_CPT", SYNTHETIC_PROCEDURES]] as ["ICD10CM" | "SYNTH_CPT", DemoCode[]][])
  .flatMap(([system, list]) => list.map((c) => ({ system, code: c.code, desc: c.desc, billable: c.billable, notes: (c.notes ?? []).map((n) => ({ type: n.type, text: n.text })), synonyms: c.synonyms ?? [], parent: c.parent ?? null })));
export const demoCodeCount = ALL.length;
export const demoCode = (code: string) => ALL.find((c) => c.code === code) ?? null;

export function searchDemo(q: string, limit = 6): DemoHit[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const words = t.split(/\s+/).filter(Boolean);
  const score = (c: DemoHit) => {
    const code = c.code.toLowerCase(), desc = c.desc.toLowerCase(), syn = c.synonyms.map((s) => s.toLowerCase());
    if (code === t) return 100;
    if (code.startsWith(t)) return 80 - code.length;
    if (syn.some((s) => s === t)) return 70;
    if (syn.some((s) => s.includes(t))) return 60;
    const hay = `${desc} ${syn.join(" ")}`;
    const hit = words.filter((w) => hay.includes(w)).length;
    return hit === words.length ? 40 + (c.billable ? 5 : 0) - c.code.length / 10 : 0;
  };
  return ALL.map((c) => [c, score(c)] as const).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([c]) => c);
}
