import { describe, expect, it } from "vitest";
import { validateCoding, hasBlockingErrors } from "@/lib/coding/validate";
import { scoreSubmission, type RefLine } from "@/lib/coding/score";
import type { CodeInfo, CodeLine, CodeSystem } from "@/lib/coding/types";
import { ICD10CM_DEMO, SYNTHETIC_PROCEDURES, HCPCS_MODIFIERS, ICD10CM_DEMO_RELEASE } from "../../db/seed/demo-codes";
import { DEMO_CASES } from "../../db/seed/demo-cases";

const rel = { id: "r", version: "demo", effective: ICD10CM_DEMO_RELEASE.effective, expires: ICD10CM_DEMO_RELEASE.expires, demo: true, licence: "public_domain", source: "test" };
const table = new Map<string, CodeInfo>();
for (const [sys, list] of [["ICD10CM", ICD10CM_DEMO], ["SYNTH_CPT", SYNTHETIC_PROCEDURES], ["HCPCS", HCPCS_MODIFIERS]] as const)
  for (const x of list) table.set(`${sys}:${x.code}`, { system: sys as CodeSystem, code: x.code, desc: x.desc, billable: x.billable, parent: x.parent ?? null, notes: (x.notes ?? []).map((n) => ({ type: n.type, text: n.text, refs: n.refs ?? [] })), attrs: x.attrs ?? {}, release: { ...rel, expires: sys === "ICD10CM" ? rel.expires : null, effective: sys === "ICD10CM" ? rel.effective : "2025-01-01" } });
const lookup = (s: CodeSystem, c: string) => table.get(`${s}:${c}`) ?? null;
const dx = (code: string, primary = false): CodeLine => ({ system: "ICD10CM", code, primary, modifiers: [], units: 1, evidence: "" });
const px = (code: string, primary = false, modifiers: string[] = []): CodeLine => ({ system: "SYNTH_CPT", code, primary, modifiers, units: 1, evidence: "" });
const run = (lines: CodeLine[], date = "2026-03-11", age = 60) => validateCoding({ lines, encounterDate: date, patientAge: age, lookup });
const msgs = (lines: CodeLine[], date?: string, age?: number) => run(lines, date, age).map((a) => `${a.severity}:${a.message}`).join("\n");

describe("validation rules", () => {
  it("passes the reference answer of every demo case with no errors", () => {
    for (const k of DEMO_CASES) {
      for (const set of [k.answer, ...(k.alternatives ?? [])]) {
        const lines = set.map((a) => ({ system: a.system, code: a.code, primary: !!a.primary, modifiers: a.modifiers ?? [], units: 1, evidence: "" }) as CodeLine);
        const alerts = run(lines, k.date, k.age);
        expect(hasBlockingErrors(alerts), `${k.code}: ${alerts.map((a) => a.message).join(" | ")}`).toBe(false);
      }
    }
  });
  it("reference answers produce no warnings either (except demo HCC-0003, which has none)", () => {
    const k = DEMO_CASES.find((x) => x.code === "HCC-0001")!;
    const alerts = run(k.answer.map((a) => ({ system: a.system, code: a.code, primary: !!a.primary, modifiers: [], units: 1, evidence: "" })), k.date, k.age);
    expect(alerts.map((a) => a.severity)).toEqual(["info"]);
  });
  it("flags unknown codes and category headings", () => {
    expect(msgs([dx("E11.99", true)])).toMatch(/not found/);
    expect(msgs([dx("E11", true)])).toMatch(/category heading/);
  });
  it("requires exactly one primary code", () => {
    expect(msgs([dx("I10"), dx("J44.9")])).toMatch(/Mark one code as primary/);
    expect(msgs([dx("I10", true), dx("J44.9", true)])).toMatch(/Only one code can be primary/);
  });
  it("applies the hypertension with CKD guideline", () => {
    expect(msgs([dx("I10", true), dx("N18.32")])).toMatch(/error:Hypertension with chronic kidney disease/);
  });
  it("warns on a missing 'use additional code' (CKD stage with E11.22)", () => {
    expect(msgs([dx("E11.22", true), dx("Z79.4")])).toMatch(/stage of chronic kidney disease/);
  });
  it("warns when a code-first instruction is out of sequence", () => {
    expect(msgs([dx("N18.32", true), dx("E11.22"), dx("Z79.4")])).toMatch(/should be sequenced before N18.32/);
  });
  it("blocks Excludes1 pairs (type 1 with type 2 diabetes)", () => {
    expect(msgs([dx("E11.9", true), dx("E10.9"), dx("Z79.4")])).toMatch(/Excludes1/);
  });
  it("BMI rules: never primary, needs an associated diagnosis, adults only", () => {
    expect(msgs([dx("Z68.41", true)])).toMatch(/secondary codes only/);
    expect(msgs([dx("J44.9", true), dx("Z68.41")])).toMatch(/associated reportable diagnosis/);
    expect(msgs([dx("E66.01", true), dx("Z68.41")], "2026-03-11", 17)).toMatch(/20 or older/);
  });
  it("blocks synthetic bundled procedures and labels them as non-NCCI", () => {
    expect(msgs([px("SYN-P1401", true, ["RT"]), px("SYN-P1402"), dx("M17.11")])).toMatch(/included in SYN-P1401.*not CMS NCCI/);
  });
  it("checks laterality between modifier and diagnosis", () => {
    expect(msgs([px("SYN-P1401", true, ["RT"]), dx("M17.12")])).toMatch(/Laterality conflict/);
  });
  it("rejects modifiers on diagnoses and unknown modifiers", () => {
    expect(msgs([{ ...dx("I10", true), modifiers: ["RT"] }])).toMatch(/Modifiers apply to procedures/);
    expect(msgs([px("SYN-P1201", true, ["ZZ"]), dx("K80.20")])).toMatch(/Modifier ZZ/);
  });
  it("allows only one E/M level and requires a diagnosis", () => {
    expect(msgs([px("SYN-EM-OFE3", true), px("SYN-EM-OFE4"), dx("J06.9")])).toMatch(/only one E\/M/);
    expect(msgs([px("SYN-EM-OFE3", true)])).toMatch(/at least one diagnosis/);
  });
  it("rejects codes outside the release's effective dates", () => {
    expect(msgs([dx("I10", true)], "2026-10-05")).toMatch(/not valid on the encounter date/);
  });
});

describe("scoring", () => {
  const ref: RefLine[] = [
    { answerSet: 1, system: "SYNTH_CPT", code: "SYN-P1301", primary: true, modifiers: ["RT"], rationale: "r", evidence: null },
    { answerSet: 1, system: "ICD10CM", code: "K40.90", primary: false, modifiers: [], rationale: "r", evidence: null },
    { answerSet: 2, system: "SYNTH_CPT", code: "SYN-P1301", primary: true, modifiers: [], rationale: "alt", evidence: null },
    { answerSet: 2, system: "ICD10CM", code: "K40.90", primary: false, modifiers: [], rationale: "alt", evidence: null },
  ];
  it("a perfect match scores 100% and passes", () => {
    const r = scoreSubmission([px("SYN-P1301", true, ["RT"]), dx("K40.90")], ref);
    expect(r).toMatchObject({ accuracyPct: 100, casePass: true, usedAlternative: false });
  });
  it("an accepted alternative is not an error", () => {
    const r = scoreSubmission([px("SYN-P1301", true), dx("K40.90")], ref);
    expect(r).toMatchObject({ accuracyPct: 100, usedAlternative: true, answerSet: 2 });
  });
  it("missing and extra codes reduce accuracy: correct / (expected + extra)", () => {
    const r = scoreSubmission([px("SYN-P1301", true, ["RT"]), px("SYN-P1303")], ref.filter((x) => x.answerSet === 1));
    expect(r.correct).toBe(1);
    expect(r.accuracyPct).toBe(33.3);
    expect(r.items.map((i) => i.status).sort()).toEqual(["correct", "missing", "not_supported"]);
  });
  it("a wrong modifier is reported separately", () => {
    const r = scoreSubmission([px("SYN-P1301", true, ["LT"]), dx("K40.90")], ref.filter((x) => x.answerSet === 1));
    expect(r.items.find((i) => i.code === "SYN-P1301")?.status).toBe("modifier_mismatch");
    expect(r.casePass).toBe(false);
  });
  it("wrong primary code fails the case even with all codes present", () => {
    const r = scoreSubmission([px("SYN-P1301", false, ["RT"]), { ...dx("K40.90"), primary: true }], ref.filter((x) => x.answerSet === 1));
    expect(r.accuracyPct).toBe(100); expect(r.primaryCorrect).toBe(false); expect(r.casePass).toBe(false);
  });
});

describe("demo case content", () => {
  it("every case is labelled fictional, has one primary answer and dates inside the demo release", () => {
    for (const k of DEMO_CASES) {
      expect(k.patient).toMatch(/\(fictional\)$/);
      expect(k.answer.filter((a) => a.primary)).toHaveLength(1);
      expect(k.date >= ICD10CM_DEMO_RELEASE.effective && k.date < ICD10CM_DEMO_RELEASE.expires).toBe(true);
      for (const a of k.answer) expect(lookup(a.system, a.code), `${k.code} ${a.code}`).not.toBeNull();
    }
    expect(DEMO_CASES.map((k) => k.kind).sort().join()).toBe("em,em,em,hcc,hcc,hcc,surgery,surgery,surgery");
  });
  it("no real CPT codes appear: all procedure answers are synthetic SYN- identifiers", () => {
    for (const k of DEMO_CASES) for (const a of k.answer) if (a.system !== "ICD10CM") expect(a.code).toMatch(/^SYN-/);
  });
});
