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
  it("unknown roles grant nothing and multiple roles union", () => {
    expect(permissionsFor(["hacker", "admin"]).size).toBe(0);
    const u = permissionsFor(["student", "quality_auditor"]);
    expect(u.has("audit.perform") && u.has("internship.participate")).toBe(true);
  });
});

describe("navigation", () => {
  it("has the 17 required modules with valid permissions", () => {
    expect(NAV).toHaveLength(17);
    for (const m of NAV) for (const p of m.anyOf) expect(PERMISSIONS).toHaveProperty(p);
    expect(new Set(NAV.map((m) => m.href)).size).toBe(17);
  });
  it("every role can reach the overview dashboard", () => {
    for (const r of Object.keys(ROLES)) expect(can([r], "dashboard.view"), r).toBe(true);
  });
  it("keyboard shortcuts are unique", () => {
    const s = NAV.filter((m) => m.shortcut).map((m) => m.shortcut);
    expect(new Set(s).size).toBe(s.length);
  });
});
