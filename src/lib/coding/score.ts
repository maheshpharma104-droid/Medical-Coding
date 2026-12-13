/* Compares a submission with the reference answer and any accepted alternative answer sets.
 * The best-matching set is used, so a documented alternative is not counted as an error. */
import type { CodeLine } from "./types";

export interface RefLine { answerSet: number; system: string; code: string; primary: boolean; modifiers: string[]; rationale: string; evidence: string | null }
export type ItemStatus = "correct" | "missing" | "not_supported" | "modifier_mismatch";
export interface ScoreItem { system: string; code: string; status: ItemStatus; submittedModifiers?: string[]; expectedModifiers?: string[]; rationale?: string; evidence?: string | null }
export interface ScoreResult {
  accuracyPct: number; correct: number; expected: number; submitted: number; primaryCorrect: boolean; casePass: boolean;
  answerSet: number; usedAlternative: boolean; items: ScoreItem[];
}

const k = (l: { system: string; code: string }) => `${l.system}:${l.code}`;
const sameMods = (a: string[], b: string[]) => [...a].sort().join(",") === [...b].sort().join(",");

export function scoreSubmission(lines: CodeLine[], reference: RefLine[]): ScoreResult {
  const sets = [...new Set(reference.map((r) => r.answerSet))].sort((a, b) => a - b);
  if (!sets.length) throw new Error("case has no reference answer");
  let best: ScoreResult | null = null;
  for (const set of sets) {
    const ref = reference.filter((r) => r.answerSet === set);
    const refMap = new Map(ref.map((r) => [k(r), r]));
    const subMap = new Map(lines.map((l) => [k(l), l]));
    const items: ScoreItem[] = [];
    let correct = 0;
    for (const r of ref) {
      const s = subMap.get(k(r));
      if (!s) items.push({ system: r.system, code: r.code, status: "missing", expectedModifiers: r.modifiers, rationale: r.rationale, evidence: r.evidence });
      else if (!sameMods(s.modifiers, r.modifiers)) items.push({ system: r.system, code: r.code, status: "modifier_mismatch", submittedModifiers: s.modifiers, expectedModifiers: r.modifiers, rationale: r.rationale, evidence: r.evidence });
      else { correct++; items.push({ system: r.system, code: r.code, status: "correct", expectedModifiers: r.modifiers, rationale: r.rationale, evidence: r.evidence }); }
    }
    for (const s of lines) if (!refMap.has(k(s))) items.push({ system: s.system, code: s.code, status: "not_supported", submittedModifiers: s.modifiers });
    const extras = lines.filter((s) => !refMap.has(k(s))).length;
    const denom = ref.length + extras;
    const refPrimary = ref.find((r) => r.primary);
    const subPrimary = lines.find((l) => l.primary);
    const primaryCorrect = !!refPrimary && !!subPrimary && k(refPrimary) === k(subPrimary);
    const accuracyPct = denom ? Math.round((correct / denom) * 1000) / 10 : 0;
    const res: ScoreResult = { accuracyPct, correct, expected: ref.length, submitted: lines.length, primaryCorrect, casePass: accuracyPct === 100 && primaryCorrect, answerSet: set, usedAlternative: set !== sets[0], items };
    if (!best || res.accuracyPct > best.accuracyPct || (res.accuracyPct === best.accuracyPct && res.primaryCorrect && !best.primaryCorrect)) best = res;
  }
  return best!;
}
