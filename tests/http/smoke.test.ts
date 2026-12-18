/* HTTP smoke tests against a running server (MCQ_BASE_URL). They exercise real routes,
 * server-side guards and headers. They are not browser end-to-end tests. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Pool } from "pg";
import { login } from "@/lib/auth/service";
import { appPool, ownerPool, DEMO_PW } from "../helpers";

const BASE = process.env.MCQ_BASE_URL!;
let app: Pool;
const cookies: Record<string, string> = {};
const get = (path: string, who?: string) => fetch(BASE + path, { redirect: "manual", headers: who ? { cookie: `mcq_session=${cookies[who]}` } : {} });

beforeAll(async () => {
  app = appPool();
  for (const [k, email] of Object.entries({ coder: "coder@lumenridge.demo.medcodeiq.test", student: "student@lumenridge.demo.medcodeiq.test", intern: "intern@lumenridge.demo.medcodeiq.test", admin: "admin@lumenridge.demo.medcodeiq.test", superadmin: "superadmin@demo.medcodeiq.test", harbour: "student@harbourline.demo.medcodeiq.test" })) {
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
  it("landing page is public, explains learn/practise/intern and shows the live code-search demo", async () => {
    const r = await get("/");
    expect(r.status).toBe(200);
    const html = await r.text();
    expect(html).toContain("Intern with it.");
    expect(html).toContain("1,000 HCC charts");
    expect(html).toContain("The internship is simulated");
    expect(html).toContain("hero-demo");
    expect(html).toContain("CPT® is a registered trademark");
  });
  it("sign-in page uses the configurable brand-neutral name", async () => {
    const html = await (await get("/login")).text();
    expect(html).toContain("Medical Coding Platform");
    expect(html).toContain("brand-vars");
    expect(html).not.toContain("MedCodeIQ");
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
  for (const path of ["/app", "/app/learn", "/app/learn/body", "/app/learn/body/cardiovascular", "/app/learn/systems/cardiovascular", "/app/learn/hcc/meat", "/app/learn/icdchart/combination-codes", "/app/learn/cpt/surgical-package", "/app/learn/glossary", "/app/interview", "/app/learn/interview/diagnosis-round", "/app/practice", "/app/practice?kind=em&level=beginner", "/app/internship", "/app/notifications", "/app/settings", "/app/encoder", "/app/worklist"]) {
    it(`student can load ${path}`, async () => { expect((await get(path, "student")).status).toBe(200); });
  }
  it("home greets the learner and shows the demo label", async () => {
    const html = await (await get("/app", "student")).text();
    expect(html).toContain("Demo · fictional data");
    expect(html).toContain("Welcome back");
    expect(html).toContain("Start learning");
  });
  it("top menu has Learn, Practice and Internship and no Team for a student", async () => {
    const html = await (await get("/app", "student")).text();
    for (const t of [">Learn<", ">Practice<", ">Internship<"]) expect(html).toContain(t);
    expect(html).not.toContain('href="/app/assign"');
  });
  it("body explorer shows clickable diagram parts with the ICD-10-CM chapter", async () => {
    const html = await (await get("/app/learn/body/cardiovascular", "student")).text();
    expect(html).toContain("Left ventricle");
    expect(html).toContain("I00–I99");
    expect(html).toContain('data-part="');
    expect((await get("/app/learn/body/not-a-system", "student")).status).toBe(404);
  });
  it("lesson page sends questions but not the answers or explanations", async () => {
    const html = await (await get("/app/learn/terms/word-building", "student")).text();
    expect(html).toContain("Cholecystectomy means");
    expect(html).not.toContain("chole (bile) + cyst (sac)");
    expect(html).not.toMatch(/"answer(_index)?":/);
    expect((await get("/app/learn/terms/no-such-lesson", "student")).status).toBe(404);
  });
  it("concept lessons show a fictional sample chart with synthetic procedure IDs", async () => {
    const html = await (await get("/app/learn/cpt/surgical-package", "student")).text();
    expect(html).toContain("Lena Ford (fictional)"); // chart data for the walkthrough card
    expect(html).toContain("SYN-P1202");
  });
  it("interview preparation is labelled practice only and lists the mock tests", async () => {
    const html = (await (await get("/app/interview", "student")).text()).replace(/<!-- -->/g, "");
    expect(html).toContain("does not guarantee a job");
    expect(html).toContain("Mock test: diagnosis coding round");
    const t = await (await get("/app/learn/interview/diagnosis-round", "student")).text();
    expect(t).toContain("How many characters can an ICD-10-CM code have?");
    expect(t).not.toContain("ICD-10-CM codes have 3 to 7 characters.");
  });
  it("practice lists fictional charts by specialty", async () => {
    const html = await (await get("/app/practice", "coder")).text();
    expect(html).toContain("HCC risk adjustment");
    expect(html).toMatch(/HCC-1\d{3}/);
    expect(html).toContain("Give me a new chart");
  });
  it("internship page is labelled simulated and shows the intern's day and targets", async () => {
    const html = (await (await get("/app/internship", "intern")).text()).replace(/<!-- -->/g, "");
    expect(html).toContain("Simulated educational internship");
    expect(html).toContain("Not employment");
    expect(html).toMatch(/Day \d+ of 30/);
    expect(html).toContain("Daily log");
  });
  it("unknown project returns 404", async () => { expect((await get("/app/projects/PRJ-NOPE-99", "admin")).status).toBe(404); });
});

describe("server-side authorization", () => {
  it("student is redirected away from Administration", async () => {
    const r = await get("/app/admin", "student");
    expect([302, 303, 307]).toContain(r.status);
    expect(r.headers.get("location")).toContain("/app/forbidden");
  });
  it("assign charts: team page for admin, refused for student", async () => {
    const a = await get("/app/assign?project=PRJ-HCC-01", "admin");
    expect(a.status).toBe(200);
    expect(await a.text()).toContain("Share charts out evenly");
    const st = await get("/app/assign", "student");
    expect(st.status).toBe(307);
    expect(st.headers.get("location")).toContain("/app/forbidden");
  });
  it("branding settings: admin allowed, student refused", async () => {
    const a = await get("/app/settings/branding", "admin");
    expect(a.status).toBe(200);
    expect(await a.text()).toContain("Save branding");
    const st = await get("/app/settings/branding", "student");
    expect(st.status === 307 || st.status === 403 || st.status === 404 || (st.status === 200 && !(await st.text()).includes("Save branding"))).toBe(true);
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

describe("coding workspace pages", () => {
  const allocFor = async (email: string, caseCode: string) => {
    const o = ownerPool();
    const r = await o.query(`select a.id from case_allocations a join medical_cases m on m.id = a.case_id join users u on u.id = a.assigned_to where u.email = $1 and m.case_code = $2`, [email, caseCode]);
    await o.end();
    return r.rows[0]?.id as string;
  };
  it("coder's worklist lists the assigned fictional cases", async () => {
    const html = await (await get("/app/worklist", "coder")).text();
    for (const c of ["HCC-0001", "EM-0003", "SRG-0002"]) expect(html).toContain(c);
  });
  it("workspace renders the three panels with the fictional-record label", async () => {
    const id = await allocFor("coder@lumenridge.demo.medcodeiq.test", "EM-0002");
    const r = await get(`/app/worklist/${id}`, "coder");
    expect(r.status).toBe(200);
    const html = await r.text();
    expect(html).toContain("Fictional medical record — educational use only.");
    expect(html).toContain("Selected codes");
    expect(html).toContain("Code search");
    expect(html).toContain("AI suggestions");
    expect(html).not.toContain("SYN-EM-OFN3"); // answer key never sent to the browser before submission
  });
  it("home lists the coder's waiting charts with a link into the coding tool", async () => {
    const html = await (await get("/app", "coder")).text();
    expect(html).toContain("Charts waiting for you");
    expect(html).toMatch(/href="\/app\/worklist\/[0-9a-f-]{36}"/);
  });
  it("code lookup page renders for a coder", async () => {
    const html = await (await get("/app/encoder", "coder")).text();
    expect(html).toContain("Code lookup");
    expect(html).toContain("demo subset");
  });
  it("another user's case id returns 404", async () => {
    const id = await allocFor("coder@lumenridge.demo.medcodeiq.test", "HCC-0002");
    expect((await get(`/app/worklist/${id}`, "harbour")).status).toBe(404);
  });
  it("project page lists its fictional cases", async () => {
    const html = await (await get("/app/projects/PRJ-SURG-01", "admin")).text();
    expect(html).toContain("SRG-0001"); expect(html).toContain("Open");
  });
});
