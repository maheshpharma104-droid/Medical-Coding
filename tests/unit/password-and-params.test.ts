import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, passwordPolicyError, newOpaqueToken, sha256 } from "@/lib/auth/password";
import { parseTableParams } from "@/components/ui/data-table";

describe("password hashing", () => {
  it("verifies the right password and rejects the wrong one", async () => {
    const h = await hashPassword("Correct horse 42");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("Correct horse 42", h)).toBe(true);
    expect(await verifyPassword("correct horse 42", h)).toBe(false);
  });
  it("salts each hash", async () => {
    expect(await hashPassword("Same pass 123")).not.toBe(await hashPassword("Same pass 123"));
  });
  it("rejects malformed stored hashes and null", async () => {
    expect(await verifyPassword("x", null)).toBe(false);
    expect(await verifyPassword("x", "md5$abc")).toBe(false);
  });
  it("enforces the password policy", () => {
    expect(passwordPolicyError("short1")).not.toBeNull();
    expect(passwordPolicyError("onlyletterslong")).not.toBeNull();
    expect(passwordPolicyError("letters and 1 digit")).toBeNull();
  });
  it("session tokens are random and stored only as hashes", () => {
    const a = newOpaqueToken(), b = newOpaqueToken();
    expect(a.token).not.toBe(b.token);
    expect(a.hash.equals(sha256(a.token))).toBe(true);
    expect(a.token.length).toBeGreaterThanOrEqual(43);
  });
});

describe("table params (sort/filter/pagination are whitelisted)", () => {
  const opts = { sortable: ["code", "name"], defaultSort: "code", filterKeys: ["status"] };
  it("falls back to the default sort for unknown columns (prevents SQL injection via ORDER BY)", () => {
    expect(parseTableParams({ sort: "code; drop table users" }, opts).sort).toBe("code");
  });
  it("clamps page and normalises direction", () => {
    const p = parseTableParams({ page: "-5", dir: "sideways" }, opts);
    expect(p.page).toBe(1); expect(p.dir).toBe("asc");
    expect(parseTableParams({ page: "99999999" }, opts).page).toBe(10000);
  });
  it("keeps only declared filters and truncates long values", () => {
    const p = parseTableParams({ status: "active", evil: "1", q: "x".repeat(500) }, opts);
    expect(p.filters).toEqual({ status: "active" }); expect(p.q.length).toBe(80);
  });
});

import { appDatabaseUrl } from "@/lib/db/url";
describe("runtime database URL", () => {
  it("uses DATABASE_URL when it already uses the app role", () => {
    const url = "postgres://medcodeiq_app:x@h/test_db";
    expect(appDatabaseUrl({ DATABASE_URL: url, MIGRATION_DATABASE_URL: "postgres://owner@h/other", DATABASE_APP_PASSWORD: "p" })).toBe(url);
  });
  it("never runs as an owner-role DATABASE_URL", () => {
    expect(() => appDatabaseUrl({ DATABASE_URL: "postgres://owner:x@h/db" })).toThrow(/medcodeiq_app/);
  });
  it("ignores an injected owner-role DATABASE_URL when the app role can be derived", () => {
    const u = new URL(appDatabaseUrl({ DATABASE_URL: "postgres://owner:x@h/db", MIGRATION_DATABASE_URL: "postgres://owner:x@h/db", DATABASE_APP_PASSWORD: "p" }));
    expect(u.username).toBe("medcodeiq_app");
  });
  it("derives the least-privileged app role from the owner URL", () => {
    const u = new URL(appDatabaseUrl({ MIGRATION_DATABASE_URL: "postgres://owner:secret@db.example.test/neondb?sslmode=require", DATABASE_APP_PASSWORD: "p@ss w" }));
    expect(u.username).toBe("medcodeiq_app"); expect(decodeURIComponent(u.password)).toBe("p@ss w");
    expect(u.hostname).toBe("db.example.test"); expect(u.searchParams.get("sslmode")).toBe("require");
  });
  it("fails clearly when nothing is configured", () => {
    expect(() => appDatabaseUrl({})).toThrow(/DATABASE_URL/);
  });
});
