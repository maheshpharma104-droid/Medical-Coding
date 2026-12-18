import { describe, expect, it } from "vitest";
import { UNITS, LEARN_UNITS, lessonKey } from "@/content/lessons";
import { GLOSSARY } from "@/content/glossary";
import { INTERVIEW_SETS } from "@/content/interview";
import { ICD10CM_DEMO, SYNTHETIC_PROCEDURES } from "../../db/seed/demo-codes";

const lessons = UNITS.flatMap((u) => u.lessons.map((l) => ({ u, l })));
const known = new Set([...ICD10CM_DEMO.filter((c) => c.billable).map((c) => c.code), ...SYNTHETIC_PROCEDURES.map((c) => c.code)]);

describe("learning content", () => {
  it("has unique lesson keys and every quiz answer points at a real choice", () => {
    expect(new Set(lessons.map(({ u, l }) => lessonKey(u.key, l.slug))).size).toBe(lessons.length);
    for (const { l } of lessons) for (const q of l.checks) {
      expect(q.answer, q.prompt).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.prompt).toBeLessThan(q.choices.length);
      expect(new Set(q.choices).size, q.prompt).toBe(q.choices.length);
    }
  });
  it("ICD-10-CM and CPT concept units teach on sample charts, and every highlight is in the chart text", () => {
    for (const key of ["icdchart", "cpt"]) {
      const u = UNITS.find((x) => x.key === key)!;
      for (const l of u.lessons) {
        const charts = l.cards.filter((c) => c.chart).map((c) => c.chart!);
        expect(charts.length, l.slug).toBeGreaterThan(0);
        for (const ch of charts) {
          expect(ch.title).toMatch(/fictional/);
          for (const m of ch.marks) {
            const sections = m.at ? ch.sections.filter((s) => s.label === m.at) : ch.sections;
            expect(sections.some((s) => s.text.includes(m.phrase)), `${l.slug}: ${m.phrase}`).toBe(true);
          }
        }
      }
    }
  });
  it("chart walkthroughs use only demo-subset ICD-10-CM codes and synthetic procedure IDs (no CPT codes)", () => {
    for (const { l } of lessons) for (const c of l.cards) for (const m of c.chart?.marks ?? []) {
      if (!m.code) continue;
      for (const part of m.code.split(" + ")) {
        if (part === "RT" || part === "LT") continue;
        expect(known.has(part), `${l.slug}: ${part}`).toBe(true);
      }
      expect(m.code).not.toMatch(/\b\d{5}\b/);
    }
  });
  it("interview mock tests are kept out of the Learn page", () => {
    expect(LEARN_UNITS.some((u) => u.key === "interview")).toBe(false);
    expect(UNITS.find((u) => u.key === "interview")!.lessons.length).toBe(3);
  });
  it("glossary and interview bank have content without duplicates", () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(50);
    expect(new Set(GLOSSARY.map((t) => t.term)).size).toBe(GLOSSARY.length);
    expect(INTERVIEW_SETS.flatMap((s) => s.questions).length).toBeGreaterThanOrEqual(15);
  });
});
