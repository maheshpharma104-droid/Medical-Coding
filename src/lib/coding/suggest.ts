/* Educational code suggester (rule- and keyword-based, no language model).
 * Reads the fictional note, finds sentences that mention a code's description or synonyms,
 * and proposes candidate codes with the supporting sentence. It never sees reference answers.
 * Every suggestion needs the coder's review and explicit acceptance. */
import type { CodeSystem } from "./types";

export type AiMode = "learning" | "practice" | "assessment";
export interface SuggestCandidate { system: CodeSystem; code: string; desc: string; billable: boolean; synonyms: string[] }
export interface SuggestSection { document: string; heading: string; text: string }
export interface Suggestion {
  system: CodeSystem; code: string; desc: string;
  confidence: "strong" | "possible";
  section: string; evidence: string; matched: string[]; reason: string;
}
export interface SuggestResult { mode: AiMode; suggestions: Suggestion[]; limitedTo: number | null; notes: string[] }

export const PRACTICE_LIMIT = 3;
export const LEARNING_LIMIT = 10;

const STOP = new Set(["of", "and", "or", "the", "a", "an", "with", "without", "in", "to", "due", "unspecified", "other", "specified",
  "for", "by", "on", "at", "as", "not", "elsewhere", "classified", "nos", "synthetic", "identifier", "encounter", "initial", "site", "level", "use", "current", "term", "long"]);
const NEG = /\b(no|denies|denied|negative for|without|ruled out|rule out|r\/o|absence of|free of)\b/;
const STRONG_SECTIONS = /assessment|plan|diagnos|impression|procedure|operative|findings|postoperative/i;
const WEAK_SECTIONS = /history|medication|allerg|chief complaint|review of systems|family|social/i;

export const norm = (s: string) => ` ${s.toLowerCase().replace(/\(([^)]*)\)/g, " $1 ").replace(/[^a-z0-9.]+/g, " ").replace(/\.(?!\d)/g, " ").replace(/\s+/g, " ").trim()} `;
// Words in parentheses are ICD-10-CM nonessential modifiers: they need not appear in the note.
const keyTokens = (desc: string) => [...new Set(norm(desc.replace(/\([^)]*\)/g, " ")).trim().split(" ").filter((t) => t && !STOP.has(t)))];
const hasWord = (sentence: string, w: string) => sentence.includes(` ${w} `);

function sentences(sections: SuggestSection[]) {
  const out: { section: string; text: string; n: string }[] = [];
  for (const s of sections)
    for (const raw of s.text.split(/(?<=[.;!?])\s+|\n+/)) {
      const text = raw.trim();
      if (text.length > 2) out.push({ section: s.heading, text, n: norm(text) });
    }
  return out;
}

/** True when a negation word appears before the first matched term in the same sentence. */
function negated(n: string, firstTerm: string) {
  const at = n.indexOf(` ${firstTerm} `);
  if (at < 0) return false;
  const before = n.slice(0, at);
  const m = before.match(new RegExp(NEG.source, "g"));
  if (!m) return false;
  // only treat as negated if the negation is within 6 words of the term
  const lastNeg = before.lastIndexOf(m[m.length - 1]);
  return before.slice(lastNeg).trim().split(" ").length <= 7;
}

export function suggestCodes(sections: SuggestSection[], candidates: SuggestCandidate[], mode: AiMode, alreadySelected: Set<string> = new Set()): SuggestResult {
  const notes = [
    "Suggestions come from simple keyword rules that read this note. They can miss codes and can be wrong.",
    "Check each suggestion against the documentation and the coding guidelines before you accept it.",
  ];
  if (mode === "assessment") return { mode, suggestions: [], limitedTo: 0, notes: ["AI suggestions are switched off in Assessment mode."] };

  const sents = sentences(sections);
  const found = new Map<string, Suggestion & { weight: number; tokens: number }>();
  let emSkipped = false;

  for (const c of candidates) {
    if (!c.billable) continue;
    if (c.code.startsWith("SYN-EM")) { emSkipped = true; continue; }
    const key = `${c.system}:${c.code}`;
    const tokens = keyTokens(c.desc);
    for (const s of sents) {
      let hit: { matched: string[]; strong: boolean; reason: string; tokens: number } | null = null;
      for (const syn of c.synonyms) {
        const ns = norm(syn);
        if (ns.trim().length > 2 && s.n.includes(ns) && !negated(s.n, ns.trim().split(" ")[0])) {
          hit = { matched: [syn], strong: true, reason: `The note says "${syn}", a listed synonym for this code.`, tokens: tokens.length + 1 };
          break;
        }
      }
      if (!hit && tokens.length) {
        const present = tokens.filter((t) => hasWord(s.n, t));
        const ratio = present.length / tokens.length;
        const need = tokens.length <= 3 ? 1 : 0.8;
        if (ratio >= need && !negated(s.n, present[0])) {
          hit = { matched: present, strong: ratio === 1, reason: `The sentence contains ${present.length} of ${tokens.length} key words from the code description.`, tokens: present.length };
        }
      }
      if (!hit) continue;
      const sectionWeight = STRONG_SECTIONS.test(s.section) ? 2 : WEAK_SECTIONS.test(s.section) ? 0 : 1;
      const strong = hit.strong && sectionWeight > 0;
      const weight = (strong ? 10 : 0) + sectionWeight * 3 + hit.tokens;
      const prev = found.get(key);
      if (!prev || weight > prev.weight)
        found.set(key, { system: c.system, code: c.code, desc: c.desc, confidence: strong ? "strong" : "possible", section: s.section, evidence: s.text, matched: hit.matched,
          reason: hit.reason + (sectionWeight === 0 ? ` Found in ${s.section}, which may describe history rather than this encounter.` : ""), weight, tokens: hit.tokens });
    }
  }

  // Within one ICD-10-CM category keep only the most specific matches (most key words matched).
  const best = new Map<string, number>();
  for (const s of found.values()) { const cat = s.system === "ICD10CM" ? s.code.slice(0, 3) : s.code; best.set(cat, Math.max(best.get(cat) ?? 0, s.tokens)); }
  let list = [...found.values()].filter((s) => s.tokens >= (best.get(s.system === "ICD10CM" ? s.code.slice(0, 3) : s.code) ?? 0));
  // Prefer a specific code over an "unspecified" sibling that matched the same words.
  list = list.filter((s) => !/unspecified/i.test(s.desc) || !list.some((o) => o !== s && o.code.slice(0, 3) === s.code.slice(0, 3) && !/unspecified/i.test(o.desc) && o.tokens >= s.tokens));
  list = list.filter((s) => !alreadySelected.has(`${s.system}:${s.code}`));
  list.sort((a, b) => b.weight - a.weight || a.code.localeCompare(b.code));

  const limit = mode === "practice" ? PRACTICE_LIMIT : LEARNING_LIMIT;
  const all = [...found.values()];
  if (all.some((s) => s.code === "I10") && all.some((s) => s.code.startsWith("N18")))
    notes.push("The note mentions both hypertension and chronic kidney disease. ICD-10-CM presumes a link between them: look at I12.- rather than I10.");
  if (emSkipped) notes.push("E/M visit levels are not suggested: choose the level yourself from the medical decision making.");
  if (mode === "practice") notes.push(`Practice mode shows at most ${PRACTICE_LIMIT} hints.`);
  return { mode, suggestions: list.slice(0, limit).map(({ weight: _w, tokens: _t, ...s }) => s), limitedTo: list.length > limit ? limit : null, notes };
}
