/* Builds the static, partly interactive preview (artifact) from a running app (PREVIEW_BASE)
 * backed by the seeded dev database. Usage: PREVIEW_BASE=http://localhost:3300 PREVIEW_OUT=/tmp/preview npx tsx scripts/build-preview.ts */
import { login } from "../src/lib/auth/service";
import { NAV } from "../src/lib/nav";
import { getPool } from "../src/lib/db/pool";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { build } from "esbuild";
import { resolve } from "node:path";

const BASE = process.env.PREVIEW_BASE ?? "http://localhost:3300";
const OUT = process.env.PREVIEW_OUT ?? "/tmp/medcodeiq-preview";
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/assets`, { recursive: true });

const pages: { url: string; file: string }[] = [
  ...NAV.map((m) => ({ url: m.href, file: m.key === "overview" ? "home.html" : `${m.key}.html` })),
  { url: "/app/projects/PRJ-HCC-01", file: "project-hcc.html" },
  { url: "/app/projects/PRJ-EM-01", file: "project-em.html" },
  { url: "/app/projects/PRJ-SURG-01", file: "project-surgery.html" },
  ...["hcc", "em", "surgery"].flatMap((k) => ["learn", "practice", "test", "scores"].map((t) => ({ url: `/app/specialties/${k}?tab=${t}`, file: `sp-${k}-${t}.html` }))),
];
const allocToCase = new Map<string, string>();
const fileFor = (href: string) => {
  const path = href.split(/[?#]/)[0];
  const sp = path.match(/^\/app\/specialties\/([a-z]+)$/);
  if (sp) {
    const tab = href.match(/[?&]tab=([a-z]+)/)?.[1] ?? "practice";
    return pages.some((x) => x.file === `sp-${sp[1]}-${tab}.html`) ? `sp-${sp[1]}-${tab}.html` : "specialties.html";
  }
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

const BANNER = `<div id="pv-banner" role="note">Preview of Medical Coding Platform (temporary name): real screens captured from the running app, with fictional demo data. Signed in as <b>Casey Menon (demo), Medical Coder</b>. <b>My charts, the coding screen, AI suggestions and Code lookup are interactive</b> (saved in this browser only). Other pages are snapshots: their search, forms and buttons do not work here.</div>`;
const PV_CSS = `<style>#pv-banner{position:fixed;left:0;right:0;bottom:0;z-index:60;background:#18181B;color:#D4D4D8;font:12px/1.4 Inter,system-ui,sans-serif;padding:7px 16px;border-top:1px solid #4F46E5}#pv-banner b{color:#C7D2FE;font-weight:500}body{padding-bottom:34px}.h-dvh{height:calc(100dvh - 34px)!important}</style>`;
const PV_JS = `<script>{const r=document.documentElement;try{if(r.dataset.theme==='dark'||(!r.dataset.theme&&localStorage.getItem('mcq-theme')==='dark'))r.classList.add('dark')}catch(e){if(r.dataset.theme==='dark')r.classList.add('dark')}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const l=b.getAttribute('aria-label')||'';if(/theme/i.test(l)){e.preventDefault();const d=!r.classList.contains('dark');r.classList.toggle('dark',d);try{localStorage.setItem('mcq-theme',d?'dark':'light')}catch(x){}return}
if(b.closest('form[data-pv-login]')||b.closest('#pv-root'))return;e.preventDefault();flash('Inactive in this static preview.')},true);
document.addEventListener('submit',e=>{if(e.target.closest('#pv-root'))return;e.preventDefault();if(e.target.matches('[data-pv-login]'))location.href='index.html';else flash('Inactive in this static preview.')},true);
function flash(t){const n=document.getElementById('pv-banner');const o=n.innerHTML;n.textContent=t;setTimeout(()=>n.innerHTML=o,1600)}}</script>`;

async function capture(url: string, file: string, token?: string, mount?: "worklist" | "workspace" | "encoder" | "hero") {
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
  if (mount === "hero") html = html.replace("</body>", `<script src="assets/preview.js"></script></body>`);
  else if (mount) {
    html = html.replace(/>[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}</g, ">Coding workspace<");
    html = html.replace(/(<main id="main"[^>]*>)[\s\S]*?(<\/main>)/, `$1<div id="pv-root" data-page="${mount}"><p class="text-muted">Loading the interactive preview…</p></div>$2`);
    html = html.replace("</body>", `<script src="assets/preview.js"></script></body>`);
  }
  if (file === "login.html") html = html.replace(/<form[\s\S]*?<\/form>/, '<a href="home.html" style="display:flex;align-items:center;justify-content:center" class="w-full h-10 rounded-lg bg-iris text-white font-medium shadow-card">Enter preview (no password needed)</a><p class="text-xs text-muted mt-2">In the real app you sign in with email and password. This preview skips that.</p>');
  html = html.replace("</head>", `<meta name="claude:search" content="Preview of Medical Coding Platform, a medical coding training workspace: animated landing page with a live ICD-10-CM demo code search, home dashboard, chart worklist, three-panel coding screen with validation, scoring and keyword-based AI suggestions, and a code lookup with notes and hierarchy. Fictional demo data, navy, teal and light orange design.">${PV_CSS}</head>`);
  const banner = file === "login.html" ? BANNER.replace(/Signed in as[\s\S]*$/, "Press Enter preview.</div>")
    : file === "index.html" ? BANNER.replace(/Signed in as[\s\S]*$/, "<b>The code search box is live</b> (demo code subset). Press Try the workspace to open the app as a demo coder.</div>")
    : file === "assign.html" ? BANNER.replace(/Signed in as[\s\S]*$/, "This page is shown as <b>Priya Nair (demo), Team Leader</b>, because only trainers, team leaders and admins assign charts. Snapshot only: the Assign button does not work here. <a href=\"home.html\" style=\"text-decoration:underline\">Back to the coder view</a>.</div>")
    : BANNER.replace("</div>", ' <a href="assign.html" style="text-decoration:underline">See the Assign charts page (team leader view)</a>.</div>');
  html = html.replace("</body>", `${banner}${PV_JS}</body>`);
  html = html.replace(/<title>[^<]*<\/title>/, (t) => t.replace("</title>", " (static preview)</title>"));
  writeFileSync(`${OUT}/${file}`, html);
}

(async () => {
  const r = await login({ email: "coder@lumenridge.demo.medcodeiq.test", password: process.env.DEMO_PASSWORD }, { ip: "192.0.2.200", userAgent: "preview-capture" });
  if (!r.ok) throw new Error("login " + r.error);
  const owner = new (await import("pg")).Pool({ connectionString: process.env.MIGRATION_DATABASE_URL });
  const allocs = (await owner.query(`select a.id, m.case_code from case_allocations a join medical_cases m on m.id = a.case_id where a.assigned_to = $1`, [r.userId])).rows;
  await owner.end();
  for (const a of allocs) allocToCase.set(a.id, a.case_code);
  await capture("/login", "login.html");
  await capture("/", "index.html", undefined, "hero");
  const first = allocs.find((a) => a.case_code === "HCC-0001")!.id;
  await capture(`/app/worklist/${first}`, "workspace.html", r.token, "workspace");
  const lead = await login({ email: "lead@lumenridge.demo.medcodeiq.test", password: process.env.DEMO_PASSWORD }, { ip: "192.0.2.201", userAgent: "preview-capture" });
  if (!lead.ok) throw new Error("login lead " + lead.error);
  for (const p of pages) {
    if (p.file === "assign.html") { await capture("/app/assign?project=PRJ-HCC-01", p.file, lead.token); console.log("ok", p.file, "(as team leader)"); continue; }
    try { await capture(p.url, p.file, r.token, p.file === "worklist.html" ? "worklist" : p.file === "encoder.html" ? "encoder" : undefined); console.log("ok", p.file); }
    catch (e) { console.log("skip", p.file, (e as Error).message); }
  }
  await getPool().end();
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
