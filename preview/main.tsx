/* Static, in-browser preview of the coding workspace. Same Workspace component and the same
 * validation/scoring code as the app; data comes from the demo seed files and is kept in this
 * browser's localStorage. In the real app the reference answers never reach the browser. */
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Workspace, type WorkspaceApi, type SavePayload } from "@/components/workspace/workspace";
import { validateCoding, hasBlockingErrors } from "@/lib/coding/validate";
import { scoreSubmission, type ScoreResult, type RefLine } from "@/lib/coding/score";
import type { Alert, CodeInfo, CodeLine, CodeSystem } from "@/lib/coding/types";
import type { WorkspaceCase } from "@/lib/services/workspace";
import { ICD10CM_DEMO, ICD10CM_DEMO_RELEASE, SYNTHETIC_PROCEDURES, HCPCS_MODIFIERS, type DemoCode } from "../db/seed/demo-codes";
import { DEMO_CASES, demoAiMode, type DemoCase } from "../db/seed/demo-cases";
import { suggestCodes, type AiMode } from "@/lib/coding/suggest";
import { CodeLookup, type EncoderApi } from "@/components/encoder/code-lookup";
import { HeroDemo } from "@/components/landing/hero-demo";
import { PROJECT_TEMPLATES } from "../db/seed/catalogue";
import { generateCharts } from "../db/seed/chart-generator";
import { SystemExplorer } from "@/components/learn/explorer";
import { BodyMap } from "@/components/learn/diagrams";
import { LessonPlayer, type GradeFn } from "@/components/learn/lesson-player";
import { AssignForm, type AssignFn } from "@/app/app/assign/form";
import { Glossary } from "@/components/learn/glossary";
import { QuestionBank } from "@/components/learn/question-bank";
import { INTERVIEW_SETS } from "@/content/interview";
import { findSystem } from "@/content/anatomy";
import { UNITS, findLesson } from "@/content/lessons";

const STORE = "mcq-preview-v1";
let LIBRARY: DemoCase[] | null = null;
const libraryCase = (code: string) => (LIBRARY ??= generateCharts(1)).find((x) => x.code === code);
const CODER = "Morgan Das (demo)";

// ---------------------------------------------------------------- reference data
const releases = {
  ICD10CM: { id: "icd", version: ICD10CM_DEMO_RELEASE.version, effective: ICD10CM_DEMO_RELEASE.effective, expires: ICD10CM_DEMO_RELEASE.expires, demo: true, licence: "public_domain", source: ICD10CM_DEMO_RELEASE.source },
  SYNTH_CPT: { id: "syn", version: "Synthetic demo set v1", effective: "2026-01-01", expires: null, demo: true, licence: "synthetic_demo", source: "Platform synthetic identifiers" },
  HCPCS: { id: "hcpcs", version: "Anatomic modifiers demo subset", effective: "2025-01-01", expires: null, demo: true, licence: "public_domain", source: "CMS HCPCS Level II modifiers (RT, LT) entered manually" },
};
const table = new Map<string, CodeInfo & { synonyms: string[] }>();
for (const [sys, list] of [["ICD10CM", ICD10CM_DEMO], ["SYNTH_CPT", SYNTHETIC_PROCEDURES], ["HCPCS", HCPCS_MODIFIERS]] as [CodeSystem, DemoCode[]][])
  for (const x of list) table.set(`${sys}:${x.code}`, { system: sys, code: x.code, desc: x.desc, billable: x.billable, parent: x.parent ?? null, notes: (x.notes ?? []).map((n) => ({ type: n.type, text: n.text, refs: n.refs ?? [] })), attrs: x.attrs ?? {}, release: releases[sys], synonyms: x.synonyms ?? [] });
const lookup = (s: CodeSystem, c: string) => table.get(`${s}:${c}`) ?? null;
const strip = ({ synonyms: _s, ...c }: CodeInfo & { synonyms: string[] }): CodeInfo => c;

function search(q: string, sys: "ICD10CM" | "SYNTH_CPT" | "all", onDate: string): CodeInfo[] {
  const t = q.trim().toLowerCase();
  const words = t.split(/\s+/).filter(Boolean);
  const out = [...table.values()].filter((c) => c.system !== "HCPCS" && (sys === "all" || c.system === sys))
    .filter((c) => onDate >= c.release.effective && (!c.release.expires || onDate < c.release.expires))
    .filter((c) => c.code.toLowerCase().startsWith(t) || words.every((w) => c.desc.toLowerCase().includes(w)) || c.synonyms.some((s) => s.toLowerCase().includes(t)));
  return out.sort((a, b) => Number(b.code.toLowerCase() === t) - Number(a.code.toLowerCase() === t) || Number(b.code.toLowerCase().startsWith(t)) - Number(a.code.toLowerCase().startsWith(t)) || Number(b.billable) - Number(a.billable) || a.code.length - b.code.length || a.code.localeCompare(b.code)).slice(0, 30).map(strip);
}

// ---------------------------------------------------------------- local state
interface CaseState { status: string; lines: CodeLine[]; notes: string; attempt: number; validation: Alert[] | null; score: ScoreResult | null; history: { status: string; at: string; by: string | null }[]; queries: { id: string; type: string; question: string; status: string; at: string }[]; time: number }
const assignedAt = "2026-12-13T09:00:00.000Z";
function load(): Record<string, CaseState> { try { return JSON.parse(localStorage.getItem(STORE) ?? "{}"); } catch { return {}; } }
function persist(all: Record<string, CaseState>) { try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* storage unavailable: state lasts for this page only */ } }
let memory = load();
const get = (code: string): CaseState => memory[code] ?? { status: "assigned", lines: [], notes: "", attempt: 0, validation: null, score: null, history: [{ status: "assigned", at: assignedAt, by: "Priya Nair (demo)" }], queries: [], time: 0 };
const put = (code: string, s: CaseState) => { memory = { ...memory, [code]: s }; persist(memory); };
const go = (s: CaseState, to: string): CaseState => ({ ...s, status: to, history: [...s.history, { status: to, at: new Date().toISOString(), by: CODER }] });
const EDITABLE = ["assigned", "in_progress", "rework_required"];
const projectOf = (k: DemoCase) => PROJECT_TEMPLATES.find((p) => p.code === k.projectCode)!;

function toWorkspace(k: DemoCase): WorkspaceCase {
  const s = get(k.code);
  const codeInfo: Record<string, CodeInfo> = {};
  for (const l of s.lines) { const i = lookup(l.system, l.code); if (i) codeInfo[`${l.system}:${l.code}`] = strip(i as CodeInfo & { synonyms: string[] }); }
  return {
    allocation: { id: k.code, status: s.status, priority: "normal", dueAt: null, timeSpentSec: s.time, aiMode: demoAiMode(k), projectCode: k.projectCode, projectName: projectOf(k).name, assignedTo: "me", assigneeName: CODER },
    case: { id: k.code, code: k.code, kind: k.kind, specialty: k.specialty, encounterType: k.encounterType, pos: k.pos, difficulty: k.difficulty, patientId: k.patientId, patient: k.patient, sex: k.sex, age: k.age, date: k.date, provider: k.provider, hasQueryOpportunity: k.query },
    documents: k.docs.map((d, i) => ({ id: `${k.code}-${i}`, type: d.type, title: d.title, date: d.date, sections: d.sections })),
    lines: s.lines, notes: s.notes, attempt: s.attempt, validation: s.validation, score: s.score, history: s.history, queries: s.queries,
    readOnly: !EDITABLE.includes(s.status), isMine: true, codeInfo,
  };
}

function apiFor(k: DemoCase): WorkspaceApi {
  const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data });
  const fail = (error: string) => Promise.resolve({ ok: false as const, error });
  const save = (p: SavePayload) => {
    let s = get(k.code);
    if (!EDITABLE.includes(s.status)) return null;
    if (s.status === "assigned") s = go(s, "in_progress");
    s = { ...s, lines: p.lines, notes: p.notes, time: s.time + p.elapsedSec, attempt: Math.max(1, s.attempt) };
    put(k.code, s); return s;
  };
  const check = (lines: CodeLine[]) => validateCoding({ lines, encounterDate: k.date, patientAge: k.age, lookup });
  return {
    worklistHref: "worklist.html",
    search: (q, sys) => ok(search(q, sys, k.date)),
    save: (p) => (save(p) ? ok({ savedAt: new Date().toISOString() }) : fail("This case cannot be edited in its current status.")),
    validate: (p) => {
      const s = save(p); if (!s) return fail("This case cannot be edited in its current status.");
      const alerts = check(p.lines); put(k.code, { ...s, validation: alerts });
      return ok({ alerts, codeInfo: toWorkspace(k).codeInfo });
    },
    submit: (p) => {
      const s = save(p); if (!s) return fail("This case cannot be edited in its current status.");
      const alerts = check(p.lines);
      if (hasBlockingErrors(alerts)) { put(k.code, { ...s, validation: alerts }); return ok({ submitted: false, alerts, score: null }); }
      const ref: RefLine[] = [k.answer, ...(k.alternatives ?? [])].flatMap((set, i) => set.map((a) => ({ answerSet: i + 1, system: a.system, code: a.code, primary: !!a.primary, modifiers: a.modifiers ?? [], rationale: a.rationale, evidence: a.evidence ?? null })));
      const score = scoreSubmission(p.lines, ref);
      put(k.code, { ...go(s, s.status === "rework_required" ? "resubmitted" : "submitted"), validation: alerts, score });
      return ok({ submitted: true, alerts, score });
    },
    hold: (reason) => { const s = get(k.code); if (s.status !== "in_progress") return fail("Only a case in progress can be put on hold."); put(k.code, go(s, "on_hold")); void reason; return ok(null); },
    resume: () => { const s = get(k.code); if (!["on_hold", "query_raised"].includes(s.status)) return fail("Only a held or queried case can be resumed."); put(k.code, { ...go(s, "in_progress"), queries: s.queries.map((q) => ({ ...q, status: "closed" })) }); return ok(null); },
    query: (type, question) => { const s = get(k.code); if (s.status !== "in_progress") return fail("Save a draft before raising a query."); put(k.code, { ...go(s, "query_raised"), queries: [...s.queries, { id: String(Date.now()), type, question, status: "open", at: new Date().toISOString() }] }); return ok(null); },
    reload: () => ok(toWorkspace(k)),
    suggest: () => {
      const cands = [...table.values()].filter((c) => c.system !== "HCPCS" && k.date >= c.release.effective && (!c.release.expires || k.date < c.release.expires))
        .map((c) => ({ system: c.system, code: c.code, desc: c.desc, billable: c.billable, synonyms: c.synonyms }));
      const sections = k.docs.flatMap((d) => d.sections.map((s) => ({ document: d.title, heading: s.heading, text: s.text })));
      return ok(suggestCodes(sections, cands, demoAiMode(k) as AiMode, new Set(get(k.code).lines.map((l) => `${l.system}:${l.code}`))));
    },
  };
}

// ---------------------------------------------------------------- pages
const TONE: Record<string, string> = { in_progress: "border-royal/40 text-royal", on_hold: "border-warning/40 text-warning-ink", query_raised: "border-warning/40 text-warning-ink", submitted: "border-teal/40 text-accent", resubmitted: "border-teal/40 text-accent" };
const badge = (s: string, cls = "border-line text-muted") => <span className={`inline-flex items-center rounded-full border px-2 py-px text-[11px] font-medium whitespace-nowrap ${TONE[s] ?? cls}`}>{s.replace(/_/g, " ")}</span>;

function Worklist() {
  const [, force] = useState(0);
  const rows = DEMO_CASES.map((k) => ({ k, s: get(k.code) }));
  const scores = rows.map((r) => r.s.score?.accuracyPct).filter((x): x is number => typeof x === "number");
  const count = (st: string[]) => rows.filter((r) => st.includes(r.s.status)).length;
  return (
    <div className="max-w-7xl space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">My charts</h1>
          <p className="text-muted mt-0.5">Fictional charts assigned to {CODER}. Open one to code it.</p>
        </div>
        <button onClick={() => { memory = {}; persist(memory); force((x) => x + 1); }} className="h-8 px-3 rounded-lg border border-line bg-panel shadow-card text-[12.5px] hover:bg-subtle">Reset preview data</button>
      </div>
      <section className="rounded-xl border border-line bg-panel shadow-card grid grid-cols-2 md:grid-cols-5 divide-x divide-line">
        {[["To do", count(["assigned", "in_progress", "rework_required"])], ["On hold / query", count(["on_hold", "query_raised"])], ["Submitted", count(["submitted", "resubmitted"])], ["Completed", 0], ["Avg preliminary score", scores.length ? `${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)}%` : "—"]].map(([l, v]) => (
          <div key={String(l)} className="px-4 py-3"><p className="text-xs text-muted">{l}</p><p className="text-[22px] leading-7 font-semibold tabular mt-1 tracking-tight">{v}</p></div>
        ))}
      </section>
      <section className="rounded-xl border border-line bg-panel shadow-card overflow-x-auto">
        <table className="w-full text-[13px]">
          <caption className="sr-only">Worklist</caption>
          <thead><tr className="border-b border-line text-left">{["Case ID", "Project", "Specialty", "Encounter", "Difficulty", "Time", "Status", "Score", ""].map((h) => <th key={h} scope="col" className="px-4 h-10 font-medium text-xs text-muted whitespace-nowrap">{h}</th>)}</tr></thead>
          <tbody>{rows.map(({ k, s }) => (
            <tr key={k.code} className="border-b border-line last:border-0 hover:bg-subtle/50">
              <td className="px-3 py-2 font-mono text-xs"><a className="text-accent hover:underline" href={`workspace.html#${k.code}`}>{k.code}</a></td>
              <td className="px-3 text-xs">{projectOf(k).name}</td><td className="px-3 text-xs">{k.specialty}</td><td className="px-3 text-xs">{k.encounterType}</td>
              <td className="px-3 text-xs">{k.difficulty}</td><td className="px-3 text-xs tabular">{Math.round(s.time / 60)} min</td>
              <td className="px-3">{badge(s.status)}</td><td className="px-3 text-xs tabular">{s.score ? `${s.score.accuracyPct}%` : "—"}</td>
              <td className="px-3 py-2"><a href={`workspace.html#${k.code}`} className="text-[12.5px] font-medium rounded-lg bg-iris text-white px-3 py-1.5 shadow-card hover:bg-iris-600 whitespace-nowrap">{EDITABLE.includes(s.status) ? "Code" : "View"}</a></td>
            </tr>
          ))}</tbody>
        </table>
      </section>
      <p className="text-xs text-muted">Preview data is saved in this browser only. In the real app it is saved to the database, and team leads assign the cases.</p>
    </div>
  );
}

function WorkspacePage() {
  const [code, setCode] = useState(() => decodeURIComponent(location.hash.slice(1)) || DEMO_CASES[0].code);
  useEffect(() => { const f = () => setCode(decodeURIComponent(location.hash.slice(1)) || DEMO_CASES[0].code); window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  const k = DEMO_CASES.find((x) => x.code === code) ?? libraryCase(code);
  if (!k) return <p className="text-muted">Case {code} not found. <a className="underline" href="worklist.html">Back to worklist</a></p>;
  return <Workspace key={k.code} initial={toWorkspace(k)} api={apiFor(k)} />;
}

// ---------------------------------------------------------------- code lookup
const DEMO_FROM = ICD10CM_DEMO_RELEASE.effective;
const DEMO_TO = new Date(new Date(ICD10CM_DEMO_RELEASE.expires + "T00:00:00Z").getTime() - 86400000).toISOString().slice(0, 10);
const encoderApi: EncoderApi = {
  search: (q, sys, d) => Promise.resolve({ ok: true as const, data: search(q, sys, d) }),
  detail: (system, code, d) => {
    const c = lookup(system as CodeSystem, code);
    if (!c || d < c.release.effective || (c.release.expires && d >= c.release.expires)) return Promise.resolve({ ok: true as const, data: null });
    const lineage: CodeInfo[] = [];
    let p = c.parent ? lookup(c.system, c.parent) : null;
    while (p) { lineage.unshift(strip(p as CodeInfo & { synonyms: string[] })); p = p.parent ? lookup(c.system, p.parent) : null; }
    const children = [...table.values()].filter((x) => x.system === c.system && x.parent === c.code).sort((a, b) => a.code.localeCompare(b.code)).map(strip);
    return Promise.resolve({ ok: true as const, data: { code: strip(c as CodeInfo & { synonyms: string[] }), lineage, children, synonyms: [...(c as CodeInfo & { synonyms: string[] }).synonyms].sort() } });
  },
};

const el = document.getElementById("pv-root");
if (el) {
  el.innerHTML = "";
  createRoot(el).render(el.dataset.page === "workspace" ? <WorkspacePage /> : el.dataset.page === "encoder" ? <CodeLookup api={encoderApi} coverage={{ from: DEMO_FROM, to: DEMO_TO }} defaultDate={DEMO_TO} /> : <Worklist />);
}
const hero = document.getElementById("hero-demo");
if (hero) { hero.innerHTML = ""; createRoot(hero).render(<HeroDemo />); }

// ---------------------------------------------------------------- learning (body explorer, lessons)
// The lesson answer keys below ship in this static preview only. In the app they stay in the
// database and are checked by the grade_lesson function on the server.
const explorerEl = document.querySelector<HTMLElement>("[data-pv-explorer]");
if (explorerEl) { const s = findSystem(explorerEl.dataset.pvExplorer!); if (s) { explorerEl.innerHTML = ""; createRoot(explorerEl).render(<SystemExplorer system={s} />); } }
const bodyEl = document.querySelector<HTMLElement>("[data-pv-bodymap]");
if (bodyEl) { bodyEl.innerHTML = ""; createRoot(bodyEl).render(<><BodyMap active={null} onPick={(k) => { location.href = `body-${k}.html`; }} /><p className="text-xs text-muted text-center mt-1">Tap an organ to open its system</p></>); }
const lessonEl = document.querySelector<HTMLElement>("[data-pv-lesson]");
if (lessonEl) {
  const [unitKey, slug] = lessonEl.dataset.pvLesson!.split("--");
  const f = findLesson(unitKey, slug);
  if (f) {
    const all = UNITS.flatMap((u) => u.lessons.map((l) => ({ u, l })));
    const i = all.findIndex((x) => x.u.key === unitKey && x.l.slug === slug);
    const nx = all[i + 1];
    // Same choice rotation as the seed, so the right answer is not always first.
    const qs = f.lesson.checks.map((q, qi) => { const n = q.choices.length, r = (qi + 1) % n; return { ...q, choices: q.choices.map((_, i) => q.choices[(i + r) % n]), answer: (q.answer - r + n) % n }; });
    const grade: GradeFn = ({ answers }) => Promise.resolve({ ok: true as const, data: qs.map((q, qi) => ({ checkId: String(qi), chosen: answers[String(qi)], correct: q.answer, isCorrect: answers[String(qi)] === q.answer, explanation: q.explanation })) });
    lessonEl.innerHTML = "";
    createRoot(lessonEl).render(<LessonPlayer title={f.lesson.title} unitTitle={f.unit.title} unitColor={f.unit.color} cards={f.lesson.cards}
      checks={qs.map((q, qi) => ({ id: String(qi), prompt: q.prompt, choices: q.choices }))} lessonId="preview" done={false} bestScore={null}
      next={nx ? { href: `lesson-${nx.u.key}--${nx.l.slug}.html`, title: nx.l.title } : null} grade={grade} practiceHref="practice.html" />);
  }
}

// ---------------------------------------------------------------- team: assign charts (kept in this browser)
interface TeamData { projects: { code: string; label: string; charts: Parameters<typeof AssignForm>[0]["charts"] }[]; learners: Parameters<typeof AssignForm>[0]["learners"]; batches: Parameters<typeof AssignForm>[0]["batches"] }
const ASSIGNED = "mcq-preview-assigned-v1";
type Assigned = { caseCode: string; personId: string; person: string; at: string };
const loadAssigned = (): Assigned[] => { try { return JSON.parse(localStorage.getItem(ASSIGNED) ?? "[]"); } catch { return []; } };

function TeamPreview({ data }: { data: TeamData }) {
  const [code, setCode] = useState(data.projects[0]?.code);
  const [list, setList] = useState(loadAssigned);
  const project = data.projects.find((p) => p.code === code)!;
  const assign: AssignFn = (raw) => {
    const x = raw as { caseIds: string[]; userIds: string[]; mode: "everyone" | "share" };
    const charts = project.charts.filter((c) => x.caseIds.includes(c.id));
    const people = data.learners.filter((l) => x.userIds.includes(l.id));
    const pairs = x.mode === "everyone" ? charts.flatMap((c) => people.map((p) => [c, p] as const)) : charts.map((c, i) => [c, people[i % people.length]] as const);
    const all = loadAssigned(); const skipped: { caseCode: string; person: string; reason: string }[] = []; let created = 0;
    for (const [c, p] of pairs) {
      if (c.level !== "beginner" && !p.advanced) { skipped.push({ caseCode: c.code, person: p.name, reason: "advanced chart, student accounts get beginner charts only" }); continue; }
      if (all.some((a) => a.caseCode === c.code && a.personId === p.id)) { skipped.push({ caseCode: c.code, person: p.name, reason: "already assigned" }); continue; }
      all.unshift({ caseCode: c.code, personId: p.id, person: p.name, at: new Date().toISOString() }); created++;
    }
    try { localStorage.setItem(ASSIGNED, JSON.stringify(all)); } catch { /* page-only */ }
    setList(all);
    return Promise.resolve({ ok: true as const, result: { created, skipped } });
  };
  return (
    <div className="space-y-5">
      <nav aria-label="Specialty" className="flex flex-wrap gap-2">
        {data.projects.map((p) => <button key={p.code} type="button" onClick={() => setCode(p.code)} aria-current={p.code === code ? "page" : undefined}
          className={`h-9 px-3.5 inline-flex items-center rounded-lg border text-[13.5px] ${p.code === code ? "border-iris bg-iris text-white" : "border-line bg-panel hover:bg-subtle"}`}>{p.label}</button>)}
      </nav>
      <AssignForm key={code} projectCode={code} charts={project.charts} learners={data.learners} batches={data.batches} assign={assign} />
      {list.length > 0 && (
        <section className="rounded-xl border border-line bg-panel shadow-card">
          <h2 className="px-4 h-11 flex items-center text-[13px] font-semibold border-b border-line">Assigned in this preview <span className="ml-auto text-xs font-normal text-muted">saved in this browser</span></h2>
          <ul className="divide-y divide-line">{list.slice(0, 20).map((a, i) => (
            <li key={i} className="px-4 py-2 flex items-center gap-3 text-sm"><span className="font-mono text-[13px]">{a.caseCode}</span><span className="flex-1">{a.person}</span>
              <a href={`workspace.html#${encodeURIComponent(a.caseCode)}`} className="h-8 px-3 rounded-full bg-iris text-white text-xs font-semibold inline-flex items-center">Open chart</a></li>))}</ul>
        </section>
      )}
    </div>
  );
}
const teamEl = document.querySelector<HTMLElement>("[data-pv-assign]");
const teamJson = document.getElementById("pv-team-data");
if (teamEl && teamJson) { teamEl.innerHTML = ""; createRoot(teamEl).render(<TeamPreview data={JSON.parse(teamJson.textContent!)} />); }

// ---------------------------------------------------------------- internship: today's charts (kept in this browser)
const todayEl = document.querySelector<HTMLElement>("[data-pv-today-list]");
const todayForm = document.querySelector<HTMLFormElement>("form[data-pv-today]");
if (todayEl && todayForm) {
  const key = `mcq-preview-today-${new Date().toISOString().slice(0, 10)}`;
  const target = Number(todayForm.dataset.pvToday) || 3;
  const Today = () => {
    const [codes, setCodes] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(key) ?? "[]"); } catch { return []; } });
    useEffect(() => {
      const f = () => {
        if (codes.length >= target) return;
        const pool = (LIBRARY ??= generateCharts(1)).filter((k) => k.difficulty === "beginner" && !codes.includes(k.code));
        const add = [...pool].sort(() => Math.random() - 0.5).slice(0, target - codes.length).map((k) => k.code);
        const next = [...codes, ...add]; setCodes(next);
        try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* page-only */ }
      };
      window.addEventListener("pv-today", f); return () => window.removeEventListener("pv-today", f);
    }, [codes]);
    const states = load();
    return (<>
      <h2 className="font-extrabold text-lg p-5 pb-3">Today&apos;s charts</h2>
      {codes.length === 0 ? <p className="px-5 pb-6 text-muted">No charts yet today. Press <b>Get today&apos;s charts</b>.</p> : (
        <ul className="divide-y divide-line">{codes.map((c) => { const k = libraryCase(c); const s = states[c]; return (
          <li key={c} className="px-5 py-3 flex items-center gap-3">
            <span className="text-[11px] font-bold rounded-full bg-subtle px-2 py-0.5">{k?.kind === "em" ? "E/M" : k?.kind === "surgery" ? "Surgery" : "HCC"}</span>
            <span className="font-mono text-[13px]">{c}</span><span className="text-sm text-muted truncate flex-1">{k?.encounterType} · {k?.difficulty}</span>
            {s?.score ? <span className="text-sm font-semibold text-mint">{Math.round(s.score.accuracyPct)}%</span>
              : <a href={`workspace.html#${encodeURIComponent(c)}`} className="h-9 px-4 rounded-full bg-iris text-white text-sm font-semibold inline-flex items-center">Code</a>}
          </li>); })}</ul>)}
    </>);
  };
  todayEl.innerHTML = ""; createRoot(todayEl).render(<Today />);
}

// ---------------------------------------------------------------- glossary and interview question bank
const glossEl = document.querySelector<HTMLElement>("[data-pv-glossary]");
if (glossEl) { glossEl.innerHTML = ""; createRoot(glossEl).render(<Glossary />); }
const qbankEl = document.querySelector<HTMLElement>("[data-pv-qbank]");
if (qbankEl) { qbankEl.innerHTML = ""; createRoot(qbankEl).render(<QuestionBank sets={INTERVIEW_SETS} />); }
