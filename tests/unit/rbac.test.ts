import { describe, expect, it } from "vitest";
import { ROLES, PERMISSIONS, ROLE_PERMISSIONS, can, permissionsFor, type RoleKey } from "@/lib/auth/rbac";
import { NAV } from "@/lib/nav";

describe("RBAC catalogue", () => {
  it("every role grants only permissions that exist", () => {
    for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) for (const p of perms) expect(PERMISSIONS, `${role}:${p}`).toHaveProperty(p);
  });
  it("only trainers, auditors and super admins can view answer keys", () => {
    const allowed = (Object.keys(ROLES) as RoleKey[]).filter((r) => can([r], "answers.view")).sort();
    expect(allowed).toEqual(["quality_auditor", "super_admin", "trainer"]);
  });
  it("students and coders cannot allocate, audit or administer", () => {
    for (const r of ["student", "professional_coder"]) {
      for (const p of ["worklist.allocate", "audit.perform", "users.manage", "platform.admin", "answers.view", "reference.manage"] as const) expect(can([r], p), `${r} ${p}`).toBe(false);
    }
  });
  it("students cannot open advanced cases; coders can", () => {
    expect(can(["student"], "cases.view_advanced")).toBe(false);
    expect(can(["professional_coder"], "cases.view_advanced")).toBe(true);
  });
  it("only super admin has platform.admin", () => {
    expect((Object.keys(ROLES) as RoleKey[]).filter((r) => can([r], "platform.admin"))).toEqual(["super_admin"]);
  });
  it("has the 10 roles from the specification", () => {
    expect(Object.keys(ROLES).sort()).toEqual(["billing_specialist", "institution_admin", "intern", "professional_coder", "quality_auditor",
      "simulated_provider", "student", "super_admin", "team_lead", "trainer"]);
  });
  it("simulated providers can only answer queries; billing specialists cannot code charts", () => {
    expect([...permissionsFor(["simulated_provider"])].sort()).toEqual(["dashboard.view", "queries.respond"]);
    for (const p of ["worklist.own", "answers.view", "cases.view_beginner"] as const) expect(can(["simulated_provider"], p), p).toBe(false);
    expect(can(["billing_specialist"], "billing.work")).toBe(true);
    expect(can(["billing_specialist"], "worklist.own")).toBe(false);
    expect(can(["intern"], "worklist.own") && can(["intern"], "internship.participate")).toBe(true);
    expect(can(["intern"], "answers.view")).toBe(false);
  });
  it("only super admins and institution admins can change branding", () => {
    expect((Object.keys(ROLES) as RoleKey[]).filter((r) => can([r], "branding.manage")).sort()).toEqual(["institution_admin", "super_admin"]);
  });
  it("unknown roles grant nothing and multiple roles union", () => {
    expect(permissionsFor(["hacker", "admin"]).size).toBe(0);
    const u = permissionsFor(["student", "quality_auditor"]);
    expect(u.has("audit.perform") && u.has("internship.participate")).toBe(true);
  });
});

describe("navigation", () => {
  it("has a short top menu (Home, Learn, Practice, Internship, Interview prep, Code lookup, Team) with valid permissions and unique links", () => {
    expect(NAV.filter((m) => m.place === "top").map((m) => m.label)).toEqual(["Home", "Learn", "Practice", "Internship", "Interview prep", "Code lookup", "Team"]);
    for (const m of NAV) for (const p of m.anyOf) expect(PERMISSIONS).toHaveProperty(p);
    expect(new Set(NAV.map((m) => m.href)).size).toBe(NAV.length);
  });
  it("a student sees Home, Learn, Practice, Internship, Interview prep and Code lookup, but not Team", () => {
    expect(NAV.filter((m) => m.place === "top" && m.anyOf.some((p) => can(["student"], p))).map((m) => m.key)).toEqual(["home", "learn", "practice", "internship", "interview", "encoder"]);
  });
  it("every role can reach the overview dashboard", () => {
    for (const r of Object.keys(ROLES)) expect(can([r], "dashboard.view"), r).toBe(true);
  });
});
