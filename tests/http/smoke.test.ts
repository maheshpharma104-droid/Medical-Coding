/* HTTP smoke tests against a running server (MCQ_BASE_URL). They exercise real routes,
 * server-side guards and headers. They are not browser end-to-end tests. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { login } from "@/lib/auth/service";
import { appPool, DEMO_PW } from "../helpers";

const BASE = process.env.MCQ_BASE_URL!;
let app: Pool;
const cookies: Record<string, string> = {};
const get = (path: string, who?: string) => fetch(BASE + path, { redirect: "manual", headers: who ? { cookie: `mcq_session=${cookies[who]}` } : {} });

beforeAll(async () => {
  app = appPool();
  for (const [k, email] of Object.entries({ student: "student@lumenridge.demo.medcodeiq.test", admin: "admin@lumenridge.demo.medcodeiq.test", superadmin: "superadmin@demo.medcodeiq.test", harbour: "student@harbourline.demo.medcodeiq.test" })) {
    const r = await login({ email, password: DEMO_PW }, { ip: "192.0.2.1", userAgent: "http-smoke" }, app);
    if (!r.ok) throw new Error(`login ${k} failed: ${r.error}`);
    cookies[k] = r.token;
  }
});
afterAll(async () => { await app.end(); });

describe("unauthenticated access", () => {
  it("redirects app pages to /login", async () => {
    const r = await get("/app");
    expect([302, 303, 307]).toContain(r.status);
    expect(r.headers.get("location")).toContain("/login");
  });
  it("API returns 401", async () => { expect((await get("/api/v1/me")).status).toBe(401); });
  it("login page renders with security headers", async () => {
    const r = await get("/login");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(r.headers.get("x-frame-options")).toBe("DENY");
    expect(r.headers.get("x-powered-by")).toBeNull();
  });
  it("health endpoint reports the database", async () => {
    expect(await (await get("/api/health")).json()).toMatchObject({ status: "ok", db: "ok" });
  });
  it("forged session cookie is rejected", async () => {
    const r = await fetch(BASE + "/api/v1/me", { headers: { cookie: "mcq_session=forged-token-value" } });
    expect(r.status).toBe(401);
  });
});

describe("authenticated pages", () => {
  for (const path of ["/app", "/app/projects", "/app/projects/PRJ-HCC-01", "/app/learning", "/app/guidelines", "/app/notifications", "/app/settings", "/app/encoder", "/app/worklist"]) {
    it(`student can load ${path}`, async () => { expect((await get(path, "student")).status).toBe(200); });
  }
  it("overview shows the demo label and live counts", async () => {
    const html = await (await get("/app", "student")).text();
    expect(html).toContain("Demo account");
    expect(html).toContain("Module availability");
  });
  it("planned modules are labelled, not faked", async () => {
    const html = await (await get("/app/encoder", "student")).text();
    expect(html).toContain("Not yet available");
  });
  it("unknown project returns 404", async () => { expect((await get("/app/projects/PRJ-NOPE-99", "student")).status).toBe(404); });
});

describe("server-side authorization", () => {
  it("student is redirected away from Administration", async () => {
    const r = await get("/app/admin", "student");
    expect([302, 303, 307]).toContain(r.status);
    expect(r.headers.get("location")).toContain("/app/forbidden");
  });
  it("student is redirected away from Quality Audit", async () => {
    expect((await get("/app/audit", "student")).headers.get("location")).toContain("/app/forbidden");
  });
  it("institution admin can open Administration and sees only own tenant", async () => {
    const html = await (await get("/app/admin", "admin")).text();
    expect(html).toContain("Rowan Ellis");
    expect(html).not.toContain("Taylor Reid");
  });
  it("super admin sees all tenants", async () => {
    const html = await (await get("/app/admin", "superadmin")).text();
    expect(html).toContain("Taylor Reid");
    expect(html).toContain("Harbourline");
  });
  it("/api/v1/me reports server-computed permissions", async () => {
    const me = await (await get("/api/v1/me", "student")).json();
    expect(me.roles).toEqual(["student"]);
    expect(me.permissions).not.toContain("answers.view");
  });
  it("search API validates input and filters modules by role", async () => {
    expect((await get("/api/v1/search?q=a", "student")).status).toBe(400);
    const r = await (await get("/api/v1/search?q=admin", "student")).json();
    expect(r.results.some((x: { href: string }) => x.href === "/app/admin")).toBe(false);
    const a = await (await get("/api/v1/search?q=admin", "admin")).json();
    expect(a.results.some((x: { href: string }) => x.href === "/app/admin")).toBe(true);
  });
  it("search finds projects from the database", async () => {
    const r = await (await get("/api/v1/search?q=risk", "harbour")).json();
    expect(r.results.some((x: { title: string }) => x.title.includes("PRJ-HCC-01"))).toBe(true);
  });
});
