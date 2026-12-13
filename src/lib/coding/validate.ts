/* Deterministic coding validation. Pure: used by the server and by the static preview.
 * Rules come from ICD-10-CM tabular instructional notes stored with each code, a few official
 * guideline checks, and the synthetic edit table (clearly labelled, not NCCI). */
import { lineage, type Alert, type CodeLine, type Lookup } from "./types";

export interface ValidateInput { lines: CodeLine[]; encounterDate: string; patientAge: number; lookup: Lookup }

const startsWithAny = (code: string, refs: string[]) => refs.some((r) => code === r || code.startsWith(r.replace(/-$/, "").replace(/\.$/, "")));

export function validateCoding({ lines, encounterDate, patientAge, lookup }: ValidateInput): Alert[] {
  const alerts: Alert[] = [];
  if (lines.length === 0) return [{ severity: "error", message: "Add at least one code before validating." }];

  const seen = new Set<string>();
  const dx = lines.filter((l) => l.system === "ICD10CM");
  const px = lines.filter((l) => l.system === "SYNTH_CPT");
  const dxCodes = dx.map((l) => l.code);
  const allCodes = lines.map((l) => l.code);

  for (const l of lines) {
    const k = `${l.system}:${l.code}`;
    if (seen.has(k)) alerts.push({ severity: "error", code: l.code, message: `${l.code} is listed more than once.` });
    seen.add(k);
    const info = lookup(l.system, l.code);
    if (!info) { alerts.push({ severity: "error", code: l.code, message: `${l.code} was not found in the loaded reference data.` }); continue; }
    if (!info.billable) alerts.push({ severity: "error", code: l.code, message: `${l.code} is a category heading, not a complete code. Choose a code with more characters.` });
    if (encounterDate < info.release.effective || (info.release.expires && encounterDate >= info.release.expires))
      alerts.push({ severity: "error", code: l.code, message: `${l.code} is not valid on the encounter date ${encounterDate} (release ${info.release.version}).` });
    for (const m of l.modifiers) {
      const mod = lookup("HCPCS", m);
      if (!mod) alerts.push({ severity: "error", code: l.code, message: `Modifier ${m} is not in the loaded modifier list.` });
      if (l.system === "ICD10CM") alerts.push({ severity: "error", code: l.code, message: `Modifiers apply to procedures, not diagnosis code ${l.code}.` });
    }
    if (l.units < 1) alerts.push({ severity: "error", code: l.code, message: `Units for ${l.code} must be at least 1.` });

    // Instructional notes on the code and its ancestors
    for (const node of lineage(lookup, l.system, l.code)) {
      for (const n of node.notes) {
        if (n.type === "use_additional" && n.refs.length && !n.refs.some((r) => allCodes.some((c) => startsWithAny(c, [r]))))
          alerts.push({ severity: "warning", code: l.code, message: `Instruction at ${node.code}: ${n.text}. None of the referenced codes is listed; add one if the documentation supports it.`, reference: `ICD-10-CM tabular, ${node.code}` });
        if (n.type === "excludes1") {
          const clash = allCodes.find((c) => c !== l.code && startsWithAny(c, n.refs));
          if (clash) alerts.push({ severity: "error", code: l.code, message: `Excludes1 at ${node.code}: ${clash} should not be reported with ${l.code}.`, reference: `ICD-10-CM tabular, ${node.code}` });
        }
        if (n.type === "code_first") {
          const firstIdx = lines.findIndex((x) => startsWithAny(x.code, n.refs));
          const thisIdx = lines.indexOf(l);
          if (firstIdx > thisIdx) alerts.push({ severity: "warning", code: l.code, message: `Instruction at ${node.code}: ${n.text}. ${lines[firstIdx].code} should be sequenced before ${l.code}.`, reference: `ICD-10-CM tabular, ${node.code}` });
        }
      }
    }
    // Synthetic bundling edits (demo only, not NCCI data)
    const bundles = (info.attrs?.bundledInto as string[] | undefined) ?? [];
    const into = bundles.find((b) => allCodes.includes(b));
    if (into) alerts.push({ severity: "error", code: l.code, message: `${l.code} is included in ${into} and is not reported separately (synthetic demo edit, not CMS NCCI data).`, reference: "Synthetic edit table" });
  }

  // Primary / first-listed
  const primaries = lines.filter((l) => l.primary);
  if (primaries.length === 0) alerts.push({ severity: "error", message: "Mark one code as primary (first-listed)." });
  if (primaries.length > 1) alerts.push({ severity: "error", message: "Only one code can be primary." });
  if (dx.length === 0 && px.length > 0) alerts.push({ severity: "error", message: "Add at least one diagnosis code to support the procedure or visit." });

  // E/M
  const em = px.filter((l) => l.code.startsWith("SYN-EM-"));
  if (em.length > 1) alerts.push({ severity: "error", message: "Report only one E/M level for a single encounter." });

  // BMI
  const bmi = dx.filter((l) => l.code.startsWith("Z68"));
  for (const b of bmi) {
    if (b.primary) alerts.push({ severity: "error", code: b.code, message: "BMI codes (Z68.-) are secondary codes only.", reference: "ICD-10-CM guideline I.B.14 / Z68 note" });
    if (!dxCodes.some((c) => /^E66/.test(c))) alerts.push({ severity: "warning", code: b.code, message: "BMI should be reported only with an associated reportable diagnosis such as obesity.", reference: "ICD-10-CM guideline I.C.21.c.3" });
    if (/adult/.test(lookup("ICD10CM", b.code)?.desc ?? "") && patientAge < 20) alerts.push({ severity: "error", code: b.code, message: "Adult BMI codes apply to patients aged 20 or older." });
  }

  // Hypertension combination guidelines
  if (dxCodes.includes("I10") && dxCodes.some((c) => c.startsWith("N18")))
    alerts.push({ severity: "error", code: "I10", message: "Hypertension with chronic kidney disease: assign a code from I12.- (or I13.- with heart disease) instead of I10. The relationship is presumed.", reference: "ICD-10-CM guideline I.C.9.a.2" });
  if (dxCodes.includes("I10") && dxCodes.some((c) => c.startsWith("I50")))
    alerts.push({ severity: "warning", code: "I10", message: "Hypertension with heart failure: assign I11.0 (or I13.-) unless the provider documents that the conditions are unrelated.", reference: "ICD-10-CM guideline I.C.9.a.1" });

  // Laterality consistency between procedure modifiers and diagnoses
  const sides = new Set(px.flatMap((l) => l.modifiers).filter((m) => m === "RT" || m === "LT"));
  for (const d of dx) {
    const desc = (lookup("ICD10CM", d.code)?.desc ?? "").toLowerCase();
    if (sides.has("RT") && /\bleft\b/.test(desc) && !/\bright\b/.test(desc)) alerts.push({ severity: "warning", code: d.code, message: `Laterality conflict: the procedure is on the right (RT) but ${d.code} is a left-side diagnosis.` });
    if (sides.has("LT") && /\bright\b/.test(desc) && !/\bleft\b/.test(desc)) alerts.push({ severity: "warning", code: d.code, message: `Laterality conflict: the procedure is on the left (LT) but ${d.code} is a right-side diagnosis.` });
  }

  if (!alerts.length) alerts.push({ severity: "info", message: "No problems found by the automated checks. Automated checks do not replace review against the documentation." });
  return alerts;
}

export const hasBlockingErrors = (alerts: Alert[]) => alerts.some((a) => a.severity === "error");
