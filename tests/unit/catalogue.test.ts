import { describe, expect, it } from "vitest";
import { PROJECT_TEMPLATES, RELEASE_REGISTRY, CODE_SYSTEMS, COURSE_TRACKS, ERROR_CATEGORIES } from "../../db/seed/catalogue";

describe("seed catalogue content rules", () => {
  it("every project client is labelled fictional", () => {
    for (const p of PROJECT_TEMPLATES) expect(p.client, p.code).toMatch(/\(fictional\)$/);
  });
  it("has the 3 initial active projects and 11 expansion drafts", () => {
    expect(PROJECT_TEMPLATES.filter((p) => p.status === "active").map((p) => p.kind).sort()).toEqual(["em", "hcc", "surgery"]);
    expect(PROJECT_TEMPLATES.filter((p) => p.status === "draft")).toHaveLength(11);
  });
  it("registers no CPT release (licence required)", () => {
    expect(RELEASE_REGISTRY.some((r) => r.system === "CPT")).toBe(false);
    expect(CODE_SYSTEMS.find((s) => s.key === "CPT")?.licenceModel).toBe("licence_required");
  });
  it("every release cites a source and an effective date", () => {
    for (const r of RELEASE_REGISTRY) { expect(r.source.length).toBeGreaterThan(5); expect(r.effective).toMatch(/^\d{4}-\d{2}-\d{2}$/); }
  });
  it("covers the 20 learning tracks plus career readiness, and 12 error categories", () => {
    expect(COURSE_TRACKS).toHaveLength(21);
    expect(ERROR_CATEGORIES).toHaveLength(12);
  });
});
