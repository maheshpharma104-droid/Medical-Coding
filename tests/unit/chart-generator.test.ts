import { describe, expect, it } from "vitest";
import { generateCharts, LIBRARY_SIZE } from "../../db/seed/chart-generator";
import { ICD10CM_DEMO, SYNTHETIC_PROCEDURES, HCPCS_MODIFIERS } from "../../db/seed/demo-codes";

const charts = generateCharts(1);
const known = new Map([...ICD10CM_DEMO, ...SYNTHETIC_PROCEDURES].map((c) => [c.code, c]));
const mods = new Set(HCPCS_MODIFIERS.map((m) => m.code));

describe("fictional chart library generator", () => {
  it("produces the full library: 1,000 HCC, 400 E/M and 400 Surgery charts", () => {
    expect(charts.filter((c) => c.kind === "hcc")).toHaveLength(LIBRARY_SIZE.hcc);
    expect(charts.filter((c) => c.kind === "em")).toHaveLength(LIBRARY_SIZE.em);
    expect(charts.filter((c) => c.kind === "surgery")).toHaveLength(LIBRARY_SIZE.surgery);
    expect(new Set(charts.map((c) => c.code)).size).toBe(charts.length);
  });
  it("is reproducible", () => {
    expect(JSON.stringify(generateCharts(0.01))).toBe(JSON.stringify(generateCharts(0.01)));
  });
  it("uses only billable codes from the verified subset, and only RT/LT modifiers", () => {
    for (const c of charts) for (const set of [c.answer, ...(c.alternatives ?? [])]) for (const a of set) {
      const k = known.get(a.code);
      expect(k, `${c.code} uses unknown code ${a.code}`).toBeDefined();
      expect(k!.billable, `${c.code} uses non-billable ${a.code}`).toBe(true);
      for (const m of a.modifiers ?? []) expect(mods.has(m)).toBe(true);
    }
  });
  it("never combines codes that the rules exclude", () => {
    for (const c of charts) {
      const codes = c.answer.map((a) => a.code);
      if (codes.includes("I12.9") || codes.includes("I13.0") || codes.includes("I11.0")) expect(codes).not.toContain("I10");
      if (codes.includes("E11.22")) expect(codes.some((x) => x.startsWith("N18."))).toBe(true);
      if (codes.includes("I11.0") || codes.includes("I13.0")) expect(codes.some((x) => x.startsWith("I50."))).toBe(true);
      if (codes.includes("E66.01")) expect(codes.some((x) => x.startsWith("Z68."))).toBe(true);
      expect(codes.filter((x) => x.startsWith("E11.9")).length && codes.some((x) => /^E11\.(22|40|65)$/.test(x))).toBeFalsy();
      expect(c.answer.filter((a) => a.primary)).toHaveLength(1);
    }
  });
  it("labels every record as fictional and keeps people invented", () => {
    for (const c of charts) {
      expect(c.patient).toMatch(/\(fictional\)$/);
      expect(c.docs.at(-1)!.sections.at(-1)!.text).toContain("(fictional)");
      expect(c.patientId).toMatch(/^SYN-PT-\d{6}$/);
    }
  });
  it("covers a spread of difficulty levels", () => {
    for (const kind of ["hcc", "em", "surgery"]) {
      const lv = new Set(charts.filter((c) => c.kind === kind).map((c) => c.difficulty));
      expect(lv.size).toBe(3);
    }
  });
});
