import { describe, expect, it } from "vitest";
import { suggestCodes, PRACTICE_LIMIT, type SuggestCandidate } from "@/lib/coding/suggest";

const C = (code: string, desc: string, synonyms: string[] = [], billable = true, system: SuggestCandidate["system"] = "ICD10CM"): SuggestCandidate => ({ system, code, desc, billable, synonyms });
const cands = [
  C("J06.9", "Acute upper respiratory infection, unspecified", ["URI", "upper respiratory infection"]),
  C("R06.02", "Shortness of breath"),
  C("I10", "Essential (primary) hypertension", ["high blood pressure"]),
  C("N18.32", "Chronic kidney disease, stage 3b"),
  C("N18.30", "Chronic kidney disease, stage 3 unspecified"),
  C("E11", "Type 2 diabetes mellitus", [], false),
  C("SYN-EM-OFE3", "Office or outpatient visit, established patient, low level of medical decision making (synthetic identifier)", [], true, "SYNTH_CPT"),
  C("SYN-P1201", "Laparoscopic cholecystectomy (synthetic identifier)", ["lap chole"], true, "SYNTH_CPT"),
];
const sec = (heading: string, text: string) => ({ document: "Note", heading, text });

describe("educational code suggester", () => {
  it("suggests from synonyms and description words, with the supporting sentence", () => {
    const r = suggestCodes([sec("Assessment and plan", "Acute upper respiratory infection, viral. Supportive care.")], cands, "learning");
    const s = r.suggestions.find((x) => x.code === "J06.9")!;
    expect(s.confidence).toBe("strong");
    expect(s.evidence).toBe("Acute upper respiratory infection, viral.");
    expect(s.section).toBe("Assessment and plan");
  });
  it("ignores negated findings", () => {
    const r = suggestCodes([sec("Examination", "No shortness of breath. Lungs clear.")], cands, "learning");
    expect(r.suggestions.map((x) => x.code)).not.toContain("R06.02");
  });
  it("never suggests headings or E/M levels, and says why for E/M", () => {
    const r = suggestCodes([sec("Assessment", "Type 2 diabetes mellitus. Established patient office visit, low level of medical decision making.")], cands, "learning");
    expect(r.suggestions.map((x) => x.code)).not.toContain("E11");
    expect(r.suggestions.some((x) => x.code.startsWith("SYN-EM"))).toBe(false);
    expect(r.notes.join(" ")).toMatch(/E\/M visit levels are not suggested/);
  });
  it("marks history-only mentions as possible, not strong", () => {
    const r = suggestCodes([sec("Past medical history", "Essential hypertension.")], cands, "learning");
    expect(r.suggestions.find((x) => x.code === "I10")?.confidence).toBe("possible");
  });
  it("warns about the hypertension + CKD combination rule", () => {
    const r = suggestCodes([sec("Assessment", "Essential hypertension. Chronic kidney disease stage 3b.")], cands, "learning");
    expect(r.notes.join(" ")).toMatch(/I12/);
  });
  it("is off in assessment mode and limited in practice mode", () => {
    const text = [sec("Assessment", "URI. High blood pressure. Chronic kidney disease stage 3b. Lap chole performed.")];
    expect(suggestCodes(text, cands, "assessment").suggestions).toHaveLength(0);
    expect(suggestCodes(text, cands, "learning").suggestions.length).toBeGreaterThan(PRACTICE_LIMIT);
    const p = suggestCodes(text, cands, "practice");
    expect(p.suggestions).toHaveLength(PRACTICE_LIMIT);
    expect(p.limitedTo).toBe(PRACTICE_LIMIT);
  });
  it("leaves out codes already selected", () => {
    const r = suggestCodes([sec("Assessment", "URI.")], cands, "learning", new Set(["ICD10CM:J06.9"]));
    expect(r.suggestions).toHaveLength(0);
  });
});

describe("specificity", () => {
  it("prefers the specific code over an unspecified sibling", () => {
    const r = suggestCodes([{ document: "Note", heading: "Assessment", text: "Chronic kidney disease stage 3b, recheck in 3 months." }], cands, "learning");
    const codes = r.suggestions.map((x) => x.code);
    expect(codes).toContain("N18.32");
    expect(codes).not.toContain("N18.30");
  });
});
