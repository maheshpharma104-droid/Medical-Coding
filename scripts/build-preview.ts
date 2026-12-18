/* Builds the static, partly interactive preview (artifact) from a running app (PREVIEW_BASE)
 * backed by the seeded dev database. Usage: PREVIEW_BASE=http://localhost:3300 PREVIEW_OUT=/tmp/preview npx tsx --conditions=react-server scripts/build-preview.ts */
import { login } from "../src/lib/auth/service";
import { NAV } from "../src/lib/nav";
import { SYSTEMS } from "../src/content/anatomy";
import { UNITS } from "../src/content/lessons";
import { getPool, withContext } from "../src/lib/db/pool";
import { assignmentData } from "../src/lib/services/charts";
import { findSpecialty } from "../src/lib/specialties";
import { roleLabel } from "../src/lib/roles";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { build } from "esbuild";
import { resolve } from "node:path";

const BASE = process.env.PREVIEW_BASE ?? "http://localhost:3300";
const OUT = process.env.PREVIEW_OUT ?? "/tmp/medcodeiq-preview";
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/assets`, { recursive: true });

const pages: { url: string; file: string }[] = [
  ...NAV.map((m) => ({ url: m.href, file: m.key === "home" ? "home.html" : `${m.key}.html` })),
  { url: "/app/learn/body", file: "body.html" },
  { url: "/app/learn/glossary", file: "glossary.html" },
  ...SYSTEMS.map((s) => ({ url: `/app/learn/body/${s.key}`, file: `body-${s.key}.html` })),
  ...UNITS.flatMap((u) => u.lessons.map((l) => ({ url: `/app/learn/${u.key}/${l.slug}`, file: `lesson-${u.key}--${l.slug}.html` }))),
  ...["em", "surgery"].map((k) => ({ url: `/app/practice?kind=${k}`, file: `practice-${k}.html` })),
];
const allocToCase = new Map<string, string>();
const fileFor = (href: string) => {
  const path = href.split(/[?#]/)[0];
  if (path === "/app/practice") { const k = href.match(/[?&]kind=([a-z]+)/)?.[1]; return k === "em" || k === "surgery" ? `practice-${k}.html` : "practice.html"; }
  const ws = path.match(/^\/app\/worklist\/([0-9a-f-]{36})$/);
  if (ws) return allocToCase.has(ws[1]) ? `workspace.html#${allocToCase.get(ws[1])}` : "worklist.html";
  const p = pages.find((x) => x.url === path);
  if (p) return p.file;
  if (path.startsWith("/app/projects/")) return "projects.html";
  if (path === "/login") return "login.html";
  if (path === "/") return "index.html";
  return null;
};

const assets = new Map<string, string>();
async function asset(url: string): Promise<string> {
  if (assets.has(url)) return assets.get(url)!;
  const name = "assets/" + url.split("/").pop()!.split("?")[0];
  const res = await fetch(BASE + url);
  let buf = Buffer.from(await res.arrayBuffer());
  if (name.endsWith(".css")) {
    let css = buf.toString("utf8");
    for (const m of [...css.matchAll(/url\((\/_next\/static\/media\/[^)]+)\)/g)]) {
      const local = await asset(m[1]);
      css = css.split(m[1]).join(local.replace("assets/", ""));
    }
    buf = Buffer.from(css);
  }
  writeFileSync(`${OUT}/${name}`, buf);
  assets.set(url, name);
  return name;
}

const BANNER = `<div id="pv-banner" role="note">Preview of Medical Coding Platform (temporary name): real screens from the running app, fictional demo data. Signed in as <b>Morgan Das (demo), Intern</b>. <b>Interactive here:</b> body diagrams, lessons, chart walkthroughs and quizzes, glossary flashcards, interview practice, the coding tool for every chart, Get today's charts, and Code lookup. Work is saved in this browser only. Other buttons are snapshots.</div>`;
const PV_CSS = `<style>#pv-banner{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#171A33;color:#D9DCF0;font:12px/1.4 'Plus Jakarta Sans Variable',system-ui,sans-serif;padding:7px 16px;border-top:2px solid #FF7A59}#pv-banner b{color:#fff;font-weight:600}#pv-banner a{color:#FFB59F}body{padding-bottom:34px}.h-dvh{height:calc(100dvh - 34px)!important}</style>`;
const PV_JS = `<script>{const r=document.documentElement;try{if(r.dataset.theme==='dark'||(!r.dataset.theme&&localStorage.getItem('mcq-theme')==='dark'))r.classList.add('dark')}catch(e){if(r.dataset.theme==='dark')r.classList.add('dark')}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const l=b.getAttribute('aria-label')||'';if(/theme/i.test(l)){e.preventDefault();const d=!r.classList.contains('dark');r.classList.toggle('dark',d);try{localStorage.setItem('mcq-theme',d?'dark':'light')}catch(x){}return}
if(b.closest('form[data-pv-login]')||b.closest('#pv-root')||b.closest('form[data-case-code]')||b.closest('form[data-pv-today]')||b.closest('[data-pv-assign]')||b.closest('[data-pv-explorer],[data-pv-lesson],[data-pv-bodymap],[data-pv-glossary],[data-pv-qbank],[data-pv-today-list]'))return;e.preventDefault();flash('Inactive in this static preview.')},true);
document.addEventListener('submit',e=>{if(e.target.closest('#pv-root'))return;e.preventDefault();if(e.target.matches('[data-pv-login]'))location.href='index.html';else if(e.target.dataset.pvToday!==undefined){window.dispatchEvent(new Event('pv-today'))}else if(e.target.dataset.caseCode){let c=e.target.dataset.caseCode;if(c==='random'){const all=[...document.querySelectorAll('form[data-case-code]')].map(f=>f.dataset.caseCode).filter(x=>x!=='random');const k=(e.target.dataset.kind||'hcc');const n=1+Math.floor(Math.random()*(k==='hcc'?1000:400));c=all.length?all[Math.floor(Math.random()*all.length)]:({hcc:'HCC-',em:'EM-',surgery:'SRG-'}[k]||'HCC-')+(1000+n)}location.href='workspace.html#'+encodeURIComponent(c)}else flash('Inactive in this static preview.')},true);
function flash(t){const n=document.getElementById('pv-banner');const o=n.innerHTML;n.textContent=t;setTimeout(()=>n.innerHTML=o,1600)}}</script>`;

let TEAM_JSON = "";
async function capture(url: string, file: string, token?: string, mount?: "worklist" | "workspace" | "encoder" | "hero" | "script") {
  const res = await fetch(BASE + url, { headers: token ? { cookie: `mcq_session=${token}` } : {}, redirect: "manual" });
  if (res.status !== 200) throw new Error(`${url} -> ${res.status}`);
  let html = await res.text();
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replace(/<link[^>]+rel="(?:preload|modulepreload)"[^>]*>/g, "");
  for (const m of [...html.matchAll(/<link[^>]+href="(\/_next\/static\/[^"]+\.css)"[^>]*>/g)]) html = html.split(m[1]).join(await asset(m[1]));
  for (const m of [...html.matchAll(/(?:src|href)="(\/(?:brand\/[^"]+|favicon\.ico|apple-touch-icon\.png|icon-\d+\.png|manifest\.webmanifest))"/g)]) {
    if (m[1].endsWith(".webmanifest")) continue;
    html = html.split(`"${m[1]}"`).join(`"${await asset(m[1])}"`);
  }
  html = html.replace(/<link[^>]+manifest[^>]*>/g, "");
  html = html.replace(/href="(\/[^"]*)"/g, (all, h) => { const f = fileFor(h.replace(/&amp;/g, "&")); return f ? `href="${f}"` : `href="#" data-pv-missing="1"`; });
  html = html.replace(/action="[^"]*"/g, "");
  if (file === "team.html" && TEAM_JSON) html = html.replace("</body>", `<script type="application/json" id="pv-team-data">${TEAM_JSON.replace(/</g, "\\u003c")}</script></body>`);
  if (mount === "hero" || mount === "script") html = html.replace("</body>", `<script src="assets/preview.js"></script></body>`);
  else if (mount) {
    html = html.replace(/>[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}</g, ">Coding workspace<");
    html = html.replace(/(<main id="main"[^>]*>)[\s\S]*?(<\/main>)/, `$1<div id="pv-root" data-page="${mount}"><p class="text-muted">Loading the interactive preview…</p></div>$2`);
    html = html.replace("</body>", `<script src="assets/preview.js"></script></body>`);
  }
  if (file === "login.html") html = html.replace(/<form[\s\S]*?<\/form>/, '<a href="home.html" style="display:flex;align-items:center;justify-content:center" class="w-full h-10 rounded-lg bg-iris text-white font-medium shadow-card">Enter preview (no password needed)</a><p class="text-xs text-muted mt-2">In the real app you sign in with email and password. This preview skips that.</p>');
  html = html.replace("</head>", `<meta name="claude:search" content="Preview of Medical Coding Platform, a medical coding training platform for students: clickable body-system diagrams and visual lessons with quizzes, practice on 1,800 fictional HCC, E/M and surgery charts in a coding tool with validation and scoring, and a simulated internship with daily targets. Cobalt and coral design.">${PV_CSS}</head>`);
  const banner = file === "login.html" ? BANNER.replace(/Signed in as[\s\S]*$/, "Press Enter preview.</div>")
    : file === "index.html" ? BANNER.replace(/Signed in as[\s\S]*$/, "<b>The code search box is live</b> (demo code subset). Press Start learning to open the app as a demo intern.</div>")
    : file === "team.html" ? BANNER.replace(/Signed in as[\s\S]*$/, "This page is shown as <b>Priya Nair (demo), Team Leader</b>, because only trainers, team leaders and admins assign charts. The Assign button works here and saves in this browser. <a href=\"home.html\" style=\"text-decoration:underline\">Back to the intern view</a>.</div>")
    : BANNER.replace("</div>", ' <a href="team.html" style="text-decoration:underline">See the trainer view (Assign charts)</a>.</div>');
  html = html.replace("</body>", `${banner}${PV_JS}</body>`);
  html = html.replace(/<title>[^<]*<\/title>/, (t) => t.replace("</title>", " (static preview)</title>"));
  writeFileSync(`${OUT}/${file}`, html);
}

(async () => {
  const r = await login({ email: "intern@lumenridge.demo.medcodeiq.test", password: process.env.DEMO_PASSWORD }, { ip: "192.0.2.200", userAgent: "preview-capture" });
  if (!r.ok) throw new Error("login " + r.error);
  const owner = new (await import("pg")).Pool({ connectionString: process.env.MIGRATION_DATABASE_URL });
  const allocs = (await owner.query(`select a.id, m.case_code from case_allocations a join medical_cases m on m.id = a.case_id where a.assigned_to = $1`, [r.userId])).rows;
  const owner2 = owner;
  for (const a of allocs) allocToCase.set(a.id, a.case_code);
  await capture("/login", "login.html");
  await capture("/", "index.html", undefined, "hero");
  const first = allocs[0].id;
  await capture(`/app/worklist/${first}`, "workspace.html", r.token, "workspace");
  const lead = await login({ email: "lead@lumenridge.demo.medcodeiq.test", password: process.env.DEMO_PASSWORD }, { ip: "192.0.2.201", userAgent: "preview-capture" });
  if (!lead.ok) throw new Error("login lead " + lead.error);
  for (const p of pages) {
    if (p.file === "team.html") {
      const ctx = { userId: lead.userId, institutionId: (await owner2.query("select institution_id from users where id = $1", [lead.userId])).rows[0].institution_id };
      const projects = [];
      let base: Awaited<ReturnType<typeof assignmentData>> | null = null;
      for (const code of ["PRJ-HCC-01", "PRJ-EM-01", "PRJ-SURG-01"]) {
        const d = await withContext(ctx, (c) => assignmentData(c, ctx, code));
        base ??= d;
        projects.push({ code, label: findSpecialty(d.project!.kind)?.label ?? d.project!.name, charts: d.charts.map((c) => ({ id: c.id, code: c.case_code, type: c.encounter_type, level: c.difficulty, patient: c.patient_name, open: 0 })) });
      }
      TEAM_JSON = JSON.stringify({ projects, learners: base!.learners.map((u) => ({ id: u.id, name: u.full_name, email: "", roles: (u.roles as string[]).map(roleLabel).join(", "), open: 0, advanced: u.advanced })), batches: base!.batches.map((b) => ({ id: b.id, name: b.name, members: b.members })) });
      await capture(p.url, p.file, lead.token, "script"); console.log("ok", p.file, "(as team leader, interactive)"); continue;
    }
    const mount = p.file === "worklist.html" ? "worklist" : p.file === "encoder.html" ? "encoder" : /^(body|lesson-|internship|glossary|interview)/.test(p.file) ? "script" : undefined;
    try { await capture(p.url, p.file, r.token, mount); console.log("ok", p.file); }
    catch (e) { console.log("skip", p.file, (e as Error).message); }
  }
  await owner2.end(); await getPool().end();
  // fonts referenced by the stylesheet
  const { readdirSync, readFileSync, copyFileSync } = await import("node:fs");
  for (const f of readdirSync(`${OUT}/assets`).filter((x) => x.endsWith(".css"))) {
    let css = readFileSync(`${OUT}/assets/${f}`, "utf8");
    for (const m of [...css.matchAll(/url\(\.\.\/media\/([^)]+)\)/g)]) copyFileSync(resolve(".next/static/media", m[1]), `${OUT}/assets/${m[1]}`);
    css = css.replace(/url\(\.\.\/media\//g, "url(");
    writeFileSync(`${OUT}/assets/${f}`, css);
  }
  await build({
    entryPoints: [resolve("preview/main.tsx")], bundle: true, minify: true, format: "iife", target: "es2020", jsx: "automatic",
    outfile: `${OUT}/assets/preview.js`, alias: { "@": resolve("src") }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
  });
  console.log("built", OUT);
})();
