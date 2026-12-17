/* Reproducible generator for the fictional chart library: HCC risk adjustment, E/M and Surgery.
 *
 * Every patient, provider, clinic, date and clinical detail is invented. Fictional medical record — educational use only.
 * Codes come only from the verified demo subset in demo-codes.ts (ICD-10-CM, synthetic SYN- procedure identifiers,
 * HCPCS RT/LT). Answer keys are generated from explicit coding rules and are flagged review_status = 'draft' until a
 * certified SME reviews them. The same seed always produces the same charts.
 */
import type { DemoCase, RefCode, CaseDoc } from "./demo-cases";

export const GENERATOR_VERSION = "chartgen-v1";
export const LIBRARY_SIZE = { hcc: 1000, em: 400, surgery: 400 } as const;

/* ---------- deterministic randomness ---------- */
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (lo: number, hi: number) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)];
  const chance = (p: number) => next() < p;
  return { next, int, pick, chance };
}
type R = ReturnType<typeof rng>;

/* ---------- fictional people and places ---------- */
const FIRST_F = ["Aisha", "Beatriz", "Carmen", "Delphine", "Esther", "Farah", "Gloria", "Hana", "Imelda", "Joanna", "Kavya", "Leona", "Marisol", "Nadia", "Odette", "Priya", "Rosalind", "Sunita", "Tamsin", "Ursula", "Valeria", "Wilhelmina", "Yasmin", "Zofia", "Agnes", "Bernadette", "Celeste", "Dolores", "Edith", "Florence", "Geneva", "Harriet", "Ines", "Juniper", "Lorraine", "Maeve", "Noor", "Opal", "Philippa", "Rhoda"];
const FIRST_M = ["Abel", "Bruno", "Cedric", "Dmitri", "Emeka", "Felix", "Gareth", "Hamid", "Ignatius", "Jonah", "Kofi", "Lionel", "Mateo", "Nikhil", "Osvaldo", "Percival", "Quentin", "Rafael", "Silas", "Tobias", "Umar", "Victor", "Wendell", "Xavier", "Yusuf", "Zane", "Ambrose", "Barnaby", "Clement", "Desmond", "Elias", "Fergus", "Gideon", "Horace", "Isidore", "Jasper", "Leopold", "Marcus", "Nolan", "Otis"];
const LAST = ["Abernethy", "Balogun", "Castellanos", "Delacroix", "Eriksen", "Fairbanks", "Galloway", "Hargreave", "Iwasaki", "Jablonski", "Kowalczyk", "Lindgren", "Montclair", "Nakashima", "Oyelaran", "Pemberton", "Quarshie", "Rasmussen", "Silvermane", "Thistlewood", "Underhill", "Vasquez-Rhee", "Whitcombe", "Yardley", "Zielinski", "Ashworth", "Brightwater", "Coldwell", "Drummond", "Ellingham", "Fenwick", "Greywood", "Hollister", "Ingersoll", "Juniperhill", "Kettering", "Larkspur", "Marchetti", "Northcote", "Okonjo", "Prendergast", "Quill", "Ravensdale", "Stroud", "Tamboli", "Umberfield", "Venkataraman", "Westerberg", "Yarborough", "Zubiri"];
const DOCS = ["A. Rivenhall", "B. Okafor-Lind", "C. Marwood", "D. Seshadri", "E. Valdane", "F. Holtby", "G. Achterberg", "H. Quintero", "I. Moravec", "J. Penhallow", "K. Adeyemi", "L. Fairweather", "M. Castellan", "N. Ostrowski", "O. Thackeray", "P. Rengasamy"];
const CLINICS = ["Larkspur Family Practice", "Northcote Internal Medicine", "Riverbend Primary Care", "Westerberg Health Centre", "Greywood Community Clinic", "Ashworth Medical Group"];

function person(r: R) {
  const sex = r.chance(0.5) ? "F" : "M";
  return { sex: sex as "F" | "M", name: `${r.pick(sex === "F" ? FIRST_F : FIRST_M)} ${r.pick(LAST)} (fictional)` };
}
function dateIn(r: R, year: number) {
  const d = new Date(Date.UTC(year, 0, 1) + r.int(0, 330) * 86400000);
  return d.toISOString().slice(0, 10);
}
const sig = (who: string, cred: string, spec: string, date: string) => `Electronically signed: ${who}, ${cred} (fictional), ${spec}, ${date}.`;
const ICD = (code: string, rationale: string, evidence: string, primary = false): RefCode => ({ system: "ICD10CM", code, rationale, evidence, ...(primary ? { primary: true } : {}) });
const SYN = (code: string, rationale: string, evidence: string, modifiers?: string[]): RefCode => ({ system: "SYNTH_CPT", code, rationale, evidence, primary: true, ...(modifiers ? { modifiers } : {}) });

/* ===================================================================== HCC */
type Stage = "3a" | "3b" | "4";
const STAGE: Record<Stage, { code: string; egfr: [number, number] }> = { "3a": { code: "N18.31", egfr: [45, 59] }, "3b": { code: "N18.32", egfr: [30, 44] }, "4": { code: "N18.4", egfr: [15, 29] } };

function hccChart(r: R, n: number): DemoCase {
  const p = person(r);
  const age = r.int(56, 89);
  const date = dateIn(r, 2026);
  const doc = r.pick(DOCS); const cred = r.pick(["MD", "DO", "MD", "NP"]);
  const clinic = r.pick(CLINICS);

  // Pick conditions
  const dm = r.chance(0.62) ? r.pick(["uncomplicated", "hyperglycemia", "ckd", "ckd", "neuropathy"] as const) : null;
  const dmNeuroToo = dm === "ckd" && r.chance(0.2);
  const ckdAlone = !dm || dm !== "ckd" ? r.chance(0.15) : false;
  const ckd: Stage | null = dm === "ckd" || ckdAlone ? r.pick(["3a", "3b", "3b", "4"] as const) : null;
  const htn = r.chance(0.7);
  const hf = r.chance(0.3) ? r.pick(["systolic", "diastolic", "unspecified"] as const) : null;
  const cad = r.chance(0.28);
  const copd = r.chance(0.25) ? (r.chance(0.2) ? "exacerbation" : "stable") : null;
  const obese = r.chance(0.25) ? r.pick([41.2, 42.8, 43.5, 44.1, 45.6, 47.3, 48.9]) : null;
  const depression = r.chance(0.18);
  const alcohol = r.chance(0.1) ? (r.chance(0.5) ? "dependence" : "remission") : null;
  const cirrhosis = alcohol && r.chance(0.5) ? (r.chance(0.4) ? "ascites" : "no-ascites") : !alcohol && r.chance(0.04) ? "unspecified" : null;
  const prostateHx = p.sex === "M" && r.chance(0.12);
  const insulin = dm && r.chance(0.45); const oral = dm && (!insulin || r.chance(0.3));

  const hpi: string[] = []; const meds: string[] = []; const exam: string[] = [`BP ${htn ? r.int(126, 148) : r.int(112, 128)}/${r.int(70, 88)}, HR ${r.int(60, 88)}, SpO2 ${copd ? r.int(90, 95) : r.int(95, 99)}% on room air.`];
  const results: string[] = []; const plan: string[] = []; const pmh: string[] = []; const ans: RefCode[] = []; const teach: string[] = [];
  let query = false;
  const add = (c: RefCode) => { if (!ans.some((a) => a.code === c.code)) ans.push(c); };
  let k = 0; const line = (t: string) => { k++; plan.push(`${k}. ${t}`); return `Assessment ${k}`; };

  if (dm) {
    hpi.push(`Type 2 diabetes for ${r.int(4, 25)} years${insulin ? ", on basal insulin" : ""}${oral ? ", taking metformin" : ""}.`);
    if (insulin) meds.push(`Insulin glargine ${r.int(10, 40)} units at bedtime`);
    if (oral) meds.push(`Metformin ${r.pick(["500 mg twice daily", "1000 mg twice daily", "850 mg twice daily"])}`);
    const a1c = dm === "hyperglycemia" ? (r.int(86, 112) / 10) : (r.int(62, 78) / 10);
    results.push(`HbA1c ${a1c.toFixed(1)}%.`);
    if (dm === "uncomplicated") { const ev = line(`Type 2 diabetes mellitus without complications, ${a1c < 7 ? "at goal" : "near goal"}: continue current regimen, recheck HbA1c in 3 months.`); add(ICD("E11.9", "Diabetes documented with no complications and monitored with HbA1c.", ev)); }
    if (dm === "hyperglycemia") { const ev = line(`Type 2 diabetes mellitus with hyperglycaemia (HbA1c ${a1c.toFixed(1)}%): ${insulin ? "increase insulin glargine by 4 units" : "add a second agent"}; dietitian referral.`); add(ICD("E11.65", "Provider documents diabetes 'with hyperglycaemia' and adjusts treatment.", ev)); teach.push("Out of control or poorly controlled diabetes is coded as hyperglycaemia only when the provider documents it."); }
    if (dm === "ckd") { const ev = line(`Type 2 diabetes mellitus with diabetic chronic kidney disease: ${insulin ? "continue insulin" : "continue metformin at renal dose"}; protect kidneys with ACE inhibitor.`); add(ICD("E11.22", "Provider links CKD to diabetes; ICD-10-CM combination code.", ev)); teach.push("Diabetes with CKD: E11.22 plus a separate CKD stage code."); }
    if (dm === "neuropathy" || dmNeuroToo) { exam.push("Feet: reduced monofilament sensation over both forefeet, no ulcers."); meds.push(`Gabapentin ${r.pick(["300 mg three times daily", "100 mg at night"])}`); const ev = line("Diabetic peripheral neuropathy: continue gabapentin, annual podiatry review, daily foot checks."); add(ICD("E11.40", "Neuropathy documented as due to diabetes, monitored on exam and treated.", ev)); }
    if (insulin) add(ICD("Z79.4", "Long-term insulin use is documented in the medication list.", "Medications"));
    if (oral) add(ICD("Z79.84", "Long-term oral hypoglycaemic drug use (metformin).", "Medications"));
    if (insulin && oral) teach.push("Insulin plus an oral hypoglycaemic: report both Z79.4 and Z79.84.");
  }
  if (ckd) {
    const s = STAGE[ckd]; const egfr = r.int(s.egfr[0], s.egfr[1]);
    results.push(`eGFR ${egfr} mL/min/1.73m² (${r.pick(["stable", "prior " + (egfr + r.int(1, 4))])}).`);
    if (r.chance(0.5)) meds.push(`Lisinopril ${r.pick(["10", "20", "40"])} mg daily`);
    const ev = line(`Chronic kidney disease stage ${ckd}${dm === "ckd" ? " due to diabetes" : ""}: repeat renal panel in ${r.pick(["3", "6"])} months${ckd === "4" ? ", nephrology co-management" : ""}.`);
    add(ICD(s.code, `CKD stage ${ckd} is documented by the provider (eGFR supports it).`, ev));
  }
  const hfCode = hf === "systolic" ? "I50.22" : hf === "diastolic" ? "I50.32" : hf ? "I50.9" : null;
  if (hf) {
    hpi.push(hf === "systolic" ? `Heart failure with reduced ejection fraction (EF ${r.int(25, 38)}%).` : hf === "diastolic" ? `Heart failure with preserved ejection fraction (EF ${r.int(55, 65)}%).` : "Known heart failure; no recent echocardiogram in the record.");
    meds.push(r.pick(["Furosemide 20 mg daily", "Furosemide 40 mg daily", "Torsemide 10 mg daily"]));
    if (hf === "systolic") meds.push(r.pick(["Carvedilol 12.5 mg twice daily", "Metoprolol succinate 50 mg daily"]));
    exam.push(r.pick(["Trace ankle oedema.", "No peripheral oedema, lungs clear.", "Mild bibasilar crackles."]));
    const label = hf === "systolic" ? "Chronic systolic heart failure" : hf === "diastolic" ? "Chronic diastolic heart failure" : "Heart failure";
    const ev = line(`${label}${htn ? " due to hypertensive heart disease" : ""}: euvolaemic, continue diuretic, daily weights.`);
    if (hf === "unspecified") { query = true; teach.push("Heart failure type and acuity are not documented: code I50.9 and consider a provider query for specificity."); }
    add(ICD(hfCode!, hf === "unspecified" ? "Type and acuity not documented; unspecified code. Query opportunity." : `${label} with type and acuity documented.`, ev));
  }
  if (htn) {
    meds.push(r.pick(["Amlodipine 5 mg daily", "Losartan 50 mg daily", "Hydrochlorothiazide 25 mg daily", "Amlodipine 10 mg daily"]));
    const ev = line(`Hypertension: ${r.pick(["at goal", "slightly above goal, recheck in 4 weeks", "controlled"])}, continue current medication.`);
    if (ckd && hf) { add(ICD("I13.0", "Hypertension with both heart failure and CKD stage 1-4: combination code I13.0; I10 is not used.", ev)); teach.push("Hypertension + heart failure + CKD: I13.0 with the heart failure and CKD stage codes."); }
    else if (ckd) { add(ICD("I12.9", "Hypertension with CKD stage 1-4 is presumed linked: I12.9 replaces I10.", ev)); teach.push("Hypertension with CKD is presumed linked: I12.9, not I10."); }
    else if (hf) { add(ICD("I11.0", "Hypertension with heart failure: provider links them; I11.0 plus the heart failure type.", ev)); teach.push("Hypertensive heart disease with heart failure: I11.0 plus an I50 code."); }
    else add(ICD("I10", "Essential hypertension without heart failure or CKD.", ev));
  }
  if (cad) {
    meds.push(r.pick(["Atorvastatin 40 mg daily", "Rosuvastatin 20 mg daily"]), "Aspirin 81 mg daily");
    const ev = line(`Coronary artery disease, no angina: continue statin and aspirin${r.chance(0.3) ? ", lipid panel ordered" : ""}.`);
    add(ICD("I25.10", "Coronary atherosclerosis without angina, treated with statin and aspirin.", ev));
  }
  if (copd) {
    meds.push("Tiotropium inhaler daily", "Albuterol inhaler as needed");
    if (copd === "exacerbation") { exam.push("Expiratory wheeze bilaterally."); const ev = line("COPD with acute exacerbation: prednisone 40 mg daily for 5 days, increase albuterol, return if worse."); add(ICD("J44.1", "COPD with an acute exacerbation being treated today.", ev)); }
    else { const ev = line("COPD, stable: continue tiotropium; albuterol as needed."); add(ICD("J44.9", "Stable COPD on maintenance inhaler.", ev)); }
  }
  if (obese) {
    exam.push(`Weight ${r.int(112, 150)} kg, BMI ${obese}.`);
    const ev = line(`Morbid obesity due to excess calories, BMI ${obese}: diet counselling, referral to weight management.`);
    add(ICD("E66.01", "Morbid obesity documented by the provider and addressed.", ev));
    add(ICD(obese < 45 ? "Z68.41" : "Z68.42", "BMI reported with the documented obesity diagnosis.", "Examination"));
  } else if (r.chance(0.2)) {
    exam.push(`BMI ${r.int(36, 39)}.${r.int(0, 9)}.`);
    teach.push("A BMI value alone, without a related diagnosis from the provider, is not coded.");
  }
  if (depression) {
    meds.push(r.pick(["Sertraline 100 mg daily", "Escitalopram 10 mg daily"]));
    const ev = line(`Major depressive disorder, recurrent, moderate: PHQ-9 ${r.int(10, 14)}, continue SSRI, counselling referral.`);
    add(ICD("F33.1", "Recurrent moderate major depression, evaluated (PHQ-9) and treated.", ev));
  } else if (r.chance(0.25)) {
    pmh.push(`Depression (${r.int(2012, 2020)}), resolved, off medication.`);
    teach.push("Resolved conditions in the past history are not coded.");
  }
  if (alcohol) {
    const ev = line(alcohol === "dependence" ? "Alcohol dependence: counselled, referred to addiction service, thiamine started." : `Alcohol dependence in sustained remission (no alcohol for ${r.int(2, 9)} years), attends support group.`);
    add(ICD(alcohol === "dependence" ? "F10.20" : "F10.21", alcohol === "dependence" ? "Current alcohol dependence, addressed." : "Alcohol dependence documented as in remission.", ev));
  }
  if (cirrhosis) {
    results.push(`Albumin ${(r.int(28, 36) / 10).toFixed(1)} g/dL, platelets ${r.int(90, 150)}.`);
    if (cirrhosis === "ascites") { exam.push("Shifting dullness consistent with ascites."); meds.push("Spironolactone 100 mg daily"); }
    const ev = line(cirrhosis === "unspecified" ? "Cirrhosis of liver, cause not established: hepatology referral, ultrasound every 6 months." : `Alcoholic cirrhosis of liver ${cirrhosis === "ascites" ? "with ascites: continue spironolactone" : "without ascites"}; ultrasound every 6 months.`);
    add(ICD(cirrhosis === "unspecified" ? "K74.60" : cirrhosis === "ascites" ? "K70.31" : "K70.30", cirrhosis === "unspecified" ? "Cirrhosis without a documented cause." : "Alcoholic cirrhosis; ascites status decides the fifth character.", ev));
  }
  if (prostateHx) { pmh.push(`Prostate cancer, radical prostatectomy ${r.int(2008, 2018)}, no treatment since, PSA undetectable.`); const ev = line("History of prostate cancer: PSA undetectable, routine surveillance."); add(ICD("Z85.46", "Cancer removed, no current treatment or evidence of disease: personal history code.", ev)); teach.push("Cancer that was treated and is gone is a personal-history Z code, not an active cancer code."); }

  // Always at least one condition
  if (ans.length === 0) {
    meds.push("Amlodipine 5 mg daily");
    add(ICD("I10", "Essential hypertension, treated.", line("Hypertension: controlled, continue amlodipine.")));
  }
  // Distractor: problem list entry with no MEAT
  if (r.chance(0.3)) { pmh.push(r.pick(["Problem list: 'osteoarthritis of knees' (not discussed today).", "Problem list: 'low back pain' (no complaint today).", "Problem list: 'prediabetes' entered in 2019."])); teach.push("A problem-list entry that is not monitored, evaluated, assessed or treated today is not coded."); }
  ans[0] = { ...ans[0], primary: true };

  const nCond = ans.filter((a) => !a.code.startsWith("Z")).length;
  const difficulty = nCond <= 2 && !query ? "beginner" : nCond <= 4 ? "intermediate" : "advanced";
  const docs: CaseDoc[] = [{
    type: "progress_note", title: `Office visit: chronic condition follow-up (${clinic})`, date,
    sections: [
      { heading: "Chief complaint", text: r.pick(["Routine follow-up of chronic conditions.", "3-month review and medication refill.", "Annual chronic care visit.", "Follow-up after recent blood tests."]) },
      { heading: "History of present illness", text: `${age}-year-old ${p.sex === "F" ? "woman" : "man"}. ${hpi.join(" ")} ${r.pick(["Feels well overall.", "Reports more fatigue this month.", "No hospital visits since last review.", "Walks 20 minutes most days."])}`.replace(/\s+/g, " ").trim() },
      ...(pmh.length ? [{ heading: "Past medical history", text: pmh.join(" ") }] : []),
      { heading: "Medications", text: meds.length ? meds.join("; ") + "." : "None." },
      { heading: "Examination", text: exam.join(" ") },
      ...(results.length ? [{ heading: "Results", text: results.join(" ") }] : []),
      { heading: "Assessment and plan", text: plan.join("\n") + `\nReturn in ${r.pick(["3", "4", "6"])} months.` },
      { heading: "Signature", text: sig(doc, cred, r.pick(["Internal Medicine", "Family Medicine"]), date) },
    ],
  }];
  return {
    code: `HCC-${String(1000 + n).padStart(4, "0")}`, projectCode: "PRJ-HCC-01", kind: "hcc", specialty: r.pick(["Internal medicine", "Family medicine"]),
    encounterType: "Office follow-up", pos: "11 (office)", difficulty, patientId: `SYN-PT-${String(400000 + n * 7).padStart(6, "0")}`, patient: p.name, sex: p.sex, age, date, provider: "Primary care",
    teaching: teach.length ? [...new Set(teach)] : ["Code every condition that has MEAT support in the current note."], query, docs, answer: ans,
  };
}

/* ===================================================================== E/M */
interface EmScenario { level: string; setting: "office-new" | "office-est" | "ed"; build: (r: R) => { cc: string; hpi: string; exam: string; data: string; plan: string; dx: RefCode[]; why: string; teach: string } }

const EM: EmScenario[] = [
  { level: "SYN-EM-OFE2", setting: "office-est", build: (r) => ({ cc: "Runny nose and sneezing for 2 days.", hpi: "No fever, no shortness of breath, eating and drinking normally.", exam: `Temp ${(r.int(366, 372) / 10).toFixed(1)} °C. Clear rhinorrhoea, throat mildly red, lungs clear.`, data: "No tests ordered.", plan: "Acute upper respiratory infection, self-limited: rest, fluids, saline spray. Return if fever or worsening.", dx: [ICD("J06.9", "Acute upper respiratory infection without a more specific site.", "Assessment")], why: "Problem: one self-limited problem (minimal). Data: none. Risk: rest and fluids, no prescription (minimal). Straightforward MDM.", teach: "A self-limited minor problem with no tests and no prescription is straightforward MDM." }) },
  { level: "SYN-EM-OFE3", setting: "office-est", build: (r) => ({ cc: "Burning on urination for 3 days.", hpi: "Frequency and urgency. No fever, no flank pain.", exam: "Afebrile. No costovertebral angle tenderness.", data: "Urine dipstick in clinic: positive leucocytes and nitrites.", plan: `Urinary tract infection, uncomplicated: ${r.pick(["nitrofurantoin 100 mg twice daily for 5 days", "trimethoprim 200 mg twice daily for 3 days"])}. Fluids.`, dx: [ICD("N39.0", "UTI, site not specified.", "Assessment")], why: "Problem: acute uncomplicated illness (low). Data: one test (minimal). Risk: prescription drug management (moderate). Two of three elements at low or higher, but only one at moderate: low MDM.", teach: "MDM is set by two of the three elements; one moderate element alone does not make the visit moderate." }) },
  { level: "SYN-EM-OFE3", setting: "office-est", build: (r) => ({ cc: "Sore throat for 3 days.", hpi: "Mild fever at home, no cough.", exam: "Temp 37.9 °C. Tonsils red without exudate. No neck stiffness.", data: "Rapid strep test negative.", plan: `Acute pharyngitis, likely viral: ${r.pick(["paracetamol", "ibuprofen"])} as needed, salt-water gargles.`, dx: [ICD("J02.9", "Acute pharyngitis, organism not identified.", "Assessment")], why: "Problem: acute uncomplicated illness (low). Data: one test (minimal). Risk: over-the-counter drugs (low). Low MDM.", teach: "Over-the-counter medicine is low risk; a prescription would be moderate." }) },
  { level: "SYN-EM-OFE4", setting: "office-est", build: (r) => ({ cc: "Diabetes and blood pressure review.", hpi: "Home glucose readings 180-260. Blood pressure readings at home 130s/80s.", exam: "BP 134/82. Feet normal.", data: `HbA1c ${(r.int(88, 105) / 10).toFixed(1)}% reviewed; renal panel and lipid panel ordered.`, plan: "1. Type 2 diabetes with hyperglycaemia: increase metformin, add a second agent, review in 6 weeks.\n2. Hypertension: stable, continue amlodipine.", dx: [ICD("E11.65", "Diabetes with hyperglycaemia documented.", "Assessment 1", true), ICD("I10", "Essential hypertension, stable.", "Assessment 2"), ICD("Z79.84", "Long-term oral hypoglycaemic use.", "Plan")], why: "Problem: chronic illness with progression (moderate). Data: one result reviewed plus two tests ordered = 3 items (moderate). Risk: prescription drug management (moderate). Moderate MDM.", teach: "A chronic illness that is getting worse is a moderate problem." }) },
  { level: "SYN-EM-OFN3", setting: "office-new", build: (r) => { const side = r.pick(["right", "left"] as const); return ({ cc: `Twisted ${side} ankle yesterday.`, hpi: "Inverted ankle stepping off a kerb. Able to walk with pain.", exam: `Swelling over the lateral ${side} ankle, no bony tenderness at the malleoli; Ottawa rules negative.`, data: "No imaging needed per Ottawa ankle rules.", plan: `Sprain of ${side} ankle: rest, ice, compression, elevation; ibuprofen as needed; return if unable to bear weight.`, dx: [ICD(side === "right" ? "S93.401A" : "S93.402A", "Ankle sprain, ligament not specified, initial encounter (7th character A for active treatment).", "Assessment")], why: "New patient. Problem: acute uncomplicated injury (low). Data: none (minimal). Risk: OTC drug (low). Low MDM.", teach: "Injury codes need a 7th character: A is used while the patient receives active treatment." }); } },
  { level: "SYN-EM-OFN4", setting: "office-new", build: () => ({ cc: "New patient to establish care for blood pressure and back pain.", hpi: "Hypertension for 5 years. Low back pain for 2 months without leg symptoms.", exam: "BP 152/94. Lumbar paraspinal tenderness, normal neurological exam.", data: "Records from previous clinic reviewed; basic metabolic panel ordered.", plan: "1. Hypertension, not at goal: start lisinopril 10 mg daily.\n2. Low back pain: physiotherapy referral, home exercises.", dx: [ICD("I10", "Hypertension not at goal, treated.", "Assessment 1", true), ICD("M54.50", "Low back pain without further specification.", "Assessment 2")], why: "New patient. Problem: chronic illness not at goal (moderate). Data: external records reviewed plus one test ordered (limited). Risk: prescription started (moderate). Problem and risk at moderate: moderate MDM.", teach: "A chronic illness not at treatment goal counts as a chronic illness with progression." }) },
  { level: "SYN-EM-ED3", setting: "ed", build: (r) => { const side = r.pick(["right", "left"] as const); return ({ cc: `${side[0].toUpperCase() + side.slice(1)} ankle injury.`, hpi: "Fell playing football. Painful to walk.", exam: "Lateral swelling, tender over the ATFL, no bony tenderness.", data: "X-ray ankle ordered and reviewed: no fracture.", plan: `Sprain of ${side} ankle: brace, crutches, ibuprofen. Discharged home.`, dx: [ICD(side === "right" ? "S93.401A" : "S93.402A", "Ankle sprain, initial encounter.", "Assessment")], why: "Problem: acute uncomplicated injury (low). Data: one test ordered and reviewed (minimal). Risk: OTC drug (low). Low MDM.", teach: "Ordering a test and reviewing its result counts as one unique test." }); } },
  { level: "SYN-EM-ED4", setting: "ed", build: (r) => ({ cc: "Worse breathlessness for 2 days.", hpi: "Known COPD. More sputum, more wheeze, no chest pain.", exam: `SpO2 ${r.int(89, 92)}% on room air, improving to 95% after nebulisers. Expiratory wheeze.`, data: "Chest X-ray, full blood count and basic metabolic panel ordered and reviewed.", plan: "COPD with acute exacerbation: nebulised bronchodilators given; prednisone 40 mg for 5 days; doxycycline for 5 days. Discharged with follow-up in 48 hours.", dx: [ICD("J44.1", "COPD with acute exacerbation.", "Assessment")], why: "Problem: chronic illness with exacerbation (moderate). Data: three unique tests (moderate). Risk: prescription drug management (moderate). Moderate MDM.", teach: "Three unique tests ordered or reviewed meet the moderate data level." }) },
  { level: "SYN-EM-ED5", setting: "ed", build: (r) => ({ cc: "Chest pain for 1 hour.", hpi: `${r.pick(["Pressure-like", "Tight"])} central chest pain at rest, radiating to the left arm, with sweating.`, exam: "BP 158/92, HR 98. Anxious, heart sounds normal.", data: "ECG interpreted by me: no acute ST elevation. Troponin, chest X-ray and metabolic panel ordered and reviewed.", plan: "Chest pain, cause not yet established, acute coronary syndrome not excluded: admit to cardiology observation for serial troponin and stress testing.", dx: [ICD(r.chance(0.5) ? "R07.9" : "R07.89", "Chest pain without a confirmed cause; a symptom code is used until a diagnosis is made.", "Assessment")], why: "Problem: undiagnosed new problem with uncertain prognosis (moderate). Data: independent ECG interpretation plus three tests (extensive). Risk: decision regarding hospitalisation (high). Data and risk at high: high MDM.", teach: "A decision to admit is high risk; do not code a suspected diagnosis in the outpatient or ED setting." }) },
];
const EM_LABEL: Record<EmScenario["setting"], string> = { "office-new": "New patient office visit", "office-est": "Established patient office visit", ed: "Emergency department visit" };

function emChart(r: R, n: number): DemoCase {
  const s = EM[n % EM.length]; const b = s.build(r);
  const p = person(r); const age = s.setting === "ed" ? r.int(19, 84) : r.int(18, 80); const date = dateIn(r, 2026);
  const doc = r.pick(DOCS);
  const ed = s.setting === "ed";
  const docs: CaseDoc[] = [{
    type: ed ? "ed_note" : "progress_note", title: `${EM_LABEL[s.setting]} (${ed ? "Larkspur Regional ED (fictional)" : r.pick(CLINICS)})`, date,
    sections: [
      { heading: "Chief complaint", text: b.cc },
      { heading: "History of present illness", text: `${age}-year-old ${p.sex === "F" ? "woman" : "man"}. ${b.hpi}` },
      { heading: "Examination", text: b.exam },
      { heading: ed ? "ED course and data" : "Data reviewed", text: b.data },
      { heading: "Assessment and plan", text: b.plan },
      { heading: "Signature", text: sig(doc, "MD", ed ? "Emergency Medicine" : "Family Medicine", date) },
    ],
  }];
  const level = s.level.endsWith("2") || s.level.endsWith("3") ? "beginner" : s.level.endsWith("4") ? "intermediate" : "advanced";
  const dx = b.dx.map((d) => ({ ...d, primary: false }));
  return {
    code: `EM-${String(1000 + n).padStart(4, "0")}`, projectCode: "PRJ-EM-01", kind: "em", specialty: ed ? "Emergency medicine" : "Family medicine",
    encounterType: EM_LABEL[s.setting], pos: ed ? "23 (emergency department)" : "11 (office)", difficulty: level,
    patientId: `SYN-PT-${String(600000 + n * 7).padStart(6, "0")}`, patient: p.name, sex: p.sex, age, date, provider: ed ? "Emergency medicine" : "Primary care",
    teaching: [b.teach, "Visit levels use synthetic identifiers (SYN-EM-...), not CPT codes."], query: false, docs,
    answer: [SYN(s.level, b.why, "Assessment and plan; data"), ...dx],
  };
}

/* ===================================================================== Surgery */
interface SurgScenario { name: string; build: (r: R, side: "right" | "left") => { pre: string; post: string; proc: string; desc: string; findings: string; specialty: string; answer: RefCode[]; alt?: RefCode[]; teach: string[]; level: DemoCase["difficulty"]; pos: string; type: string } }
const M = (side: "right" | "left") => [side === "right" ? "RT" : "LT"];

const SURG: SurgScenario[] = [
  { name: "lap-chole", build: () => ({ pre: "Symptomatic cholelithiasis.", post: "Cholelithiasis without cholecystitis.", proc: "Laparoscopic cholecystectomy.", desc: "Four ports placed. Gallbladder thin-walled with multiple stones. Critical view of safety obtained. Cystic duct and artery clipped and divided. Gallbladder removed from the liver bed and extracted in a bag. No cholangiogram performed.", findings: "Multiple gallstones, no inflammation, bile duct not dilated.", specialty: "General surgery", answer: [SYN("SYN-P1201", "Laparoscopic cholecystectomy without cholangiography.", "Procedure; Description"), ICD("K80.20", "Gallstones without cholecystitis or obstruction.", "Post-op diagnosis")], teach: ["Code the diagnosis from the post-operative findings."], level: "beginner", pos: "24 (ambulatory surgical center)", type: "Outpatient surgery" }) },
  { name: "lap-chole-ioc", build: () => ({ pre: "Cholelithiasis, rule out bile duct stone.", post: "Cholelithiasis without cholecystitis; no bile duct stones.", proc: "Laparoscopic cholecystectomy with intraoperative cholangiogram.", desc: "Standard four-port approach. Cystic duct cannulated and cholangiogram performed: free flow into the duodenum, no filling defects. Cystic duct and artery clipped and divided, gallbladder removed.", findings: "Gallstones in the gallbladder only.", specialty: "General surgery", answer: [SYN("SYN-P1202", "Laparoscopic cholecystectomy WITH intraoperative cholangiography: a separate identifier.", "Procedure; Description"), ICD("K80.20", "Final diagnosis: gallstones without cholecystitis or obstruction; 'rule out' is not coded.", "Post-op diagnosis")], teach: ["A cholangiogram done during the operation changes the procedure identifier.", "Do not code 'rule out' diagnoses; code the confirmed post-operative diagnosis."], level: "intermediate", pos: "22 (outpatient hospital)", type: "Outpatient surgery" }) },
  { name: "chole-converted", build: () => ({ pre: "Symptomatic cholelithiasis.", post: "Cholelithiasis without cholecystitis; dense adhesions.", proc: "Laparoscopic cholecystectomy converted to open cholecystectomy.", desc: "Laparoscopy showed dense adhesions from prior surgery obscuring Calot's triangle. Converted to open via right subcostal incision. Gallbladder removed in the standard fashion.", findings: "Gallstones; dense adhesions; no inflammation.", specialty: "General surgery", answer: [SYN("SYN-P1203", "When a laparoscopic procedure is converted to open, report only the open procedure.", "Procedure; Description"), ICD("K80.20", "Gallstones without cholecystitis or obstruction.", "Post-op diagnosis")], teach: ["Converted laparoscopic to open: report the open procedure only."], level: "advanced", pos: "22 (outpatient hospital)", type: "Outpatient surgery" }) },
  { name: "open-hernia", build: (_r, side) => ({ pre: `${side[0].toUpperCase() + side.slice(1)} inguinal hernia.`, post: `${side[0].toUpperCase() + side.slice(1)} indirect inguinal hernia, reducible, without obstruction or gangrene.`, proc: `Open ${side} inguinal hernia repair with mesh.`, desc: `${side[0].toUpperCase() + side.slice(1)} groin incision. Hernia sac reduced. Polypropylene mesh placed and secured. First-time repair. Layered closure.`, findings: "Indirect sac, no incarceration.", specialty: "General surgery", answer: [SYN("SYN-P1301", "Open initial reducible inguinal hernia repair. Mesh is bundled (synthetic edit table).", "Procedure; Description", M(side)), ICD("K40.90", "Unilateral inguinal hernia, no obstruction or gangrene, not recurrent.", "Post-op diagnosis")], alt: [SYN("SYN-P1301", "Accepted without a laterality modifier where the payer does not require one.", "Procedure"), ICD("K40.90", "As above.", "Post-op diagnosis")], teach: ["Mesh is included in the hernia repair in this synthetic edit table: do not add SYN-P1303.", "Add the RT or LT modifier for the operated side."], level: "intermediate", pos: "22 (outpatient hospital)", type: "Outpatient surgery" }) },
  { name: "lap-hernia", build: (_r, side) => ({ pre: `${side[0].toUpperCase() + side.slice(1)} inguinal hernia.`, post: "Same, without obstruction or gangrene.", proc: `Laparoscopic ${side} inguinal hernia repair (TEP) with mesh.`, desc: "Totally extraperitoneal approach. Direct defect identified and reduced. Mesh placed in the preperitoneal space. First repair on this side.", findings: "Direct inguinal hernia, reducible.", specialty: "General surgery", answer: [SYN("SYN-P1302", "Laparoscopic initial inguinal hernia repair; mesh included.", "Procedure; Description", M(side)), ICD("K40.90", "Unilateral inguinal hernia without obstruction or gangrene.", "Post-op diagnosis")], alt: [SYN("SYN-P1302", "Accepted without a laterality modifier where the payer does not require one.", "Procedure"), ICD("K40.90", "As above.", "Post-op diagnosis")], teach: ["The approach (open or laparoscopic) decides the procedure identifier."], level: "beginner", pos: "24 (ambulatory surgical center)", type: "Outpatient surgery" }) },
  { name: "tka", build: (r, side) => { const bilateralOA = r.chance(0.35); const release = r.chance(0.5); return ({ pre: bilateralOA ? "Primary osteoarthritis of both knees." : `Primary osteoarthritis, ${side} knee.`, post: "Same.", proc: `${side[0].toUpperCase() + side.slice(1)} total knee arthroplasty, cemented.${release ? " Lateral retinacular release." : ""}`, desc: `Medial parapatellar arthrotomy. Femoral and tibial cuts made. ${release ? "Patella tracked laterally, so a lateral release was done through the same exposure. " : ""}Cemented components implanted. Layered closure.`, findings: "Tricompartmental degenerative change.", specialty: "Orthopaedic surgery", answer: [SYN("SYN-P1401", `Total knee replacement on the ${side}.${release ? " The lateral release is bundled into the arthroplasty." : ""}`, "Procedure; Description", M(side)), ICD(bilateralOA ? "M17.0" : side === "right" ? "M17.11" : "M17.12", bilateralOA ? "Osteoarthritis is documented in both knees: bilateral code, even though one knee is operated." : "Unilateral primary osteoarthritis of the operated knee.", "Pre-op diagnosis")], teach: [release ? "Lateral release during a knee replacement is integral: do not report SYN-P1402." : "Match the modifier to the operated side.", ...(bilateralOA ? ["Diagnosis reflects what is documented (both knees); the modifier reflects the side operated."] : [])], level: release || bilateralOA ? "advanced" : "intermediate", pos: "21 (inpatient hospital)", type: "Inpatient surgery (professional coding)" }); } },
  { name: "cataract", build: () => ({ pre: "Age-related nuclear cataract, right eye.", post: "Same.", proc: "Phacoemulsification of cataract with posterior chamber intraocular lens, right eye.", desc: "Clear corneal incision, capsulorhexis, phacoemulsification of the nucleus, cortex removed, foldable lens placed in the bag.", findings: "Dense nuclear cataract.", specialty: "Ophthalmology", answer: [SYN("SYN-P1501", "Extracapsular cataract removal with lens insertion.", "Procedure", ["RT"]), ICD("H25.11", "Age-related nuclear cataract of the right eye.", "Pre-op diagnosis")], teach: ["Eye procedures need the side: RT for the right eye."], level: "beginner", pos: "24 (ambulatory surgical center)", type: "Outpatient surgery" }) },
];

function surgChart(r: R, n: number): DemoCase {
  const s = SURG[n % SURG.length]; const side = r.chance(0.5) ? "right" : "left";
  const b = s.build(r, side);
  const p = person(r); const age = s.name === "cataract" || s.name === "tka" ? r.int(58, 86) : r.int(24, 78); const date = dateIn(r, 2026);
  const surgeon = r.pick(DOCS);
  const docs: CaseDoc[] = [{
    type: "operative_report", title: "Operative report", date,
    sections: [
      { heading: "Pre-operative diagnosis", text: b.pre },
      { heading: "Post-operative diagnosis", text: b.post },
      { heading: "Procedure", text: b.proc },
      { heading: "Anaesthesia", text: s.name === "cataract" ? "Topical with monitored anaesthesia care." : r.pick(["General endotracheal.", "General with laryngeal mask airway."]) },
      { heading: "Description", text: b.desc },
      { heading: "Findings", text: b.findings },
      { heading: "Estimated blood loss", text: s.name === "cataract" ? "Minimal." : `${r.int(5, 250)} mL.` },
      { heading: "Signature", text: sig(surgeon, "MD", b.specialty.replace(" surgery", " Surgery"), date) },
    ],
  }];
  return {
    code: `SRG-${String(1000 + n).padStart(4, "0")}`, projectCode: "PRJ-SURG-01", kind: "surgery", specialty: b.specialty, encounterType: b.type, pos: b.pos,
    difficulty: b.level, patientId: `SYN-PT-${String(800000 + n * 7).padStart(6, "0")}`, patient: p.name, sex: p.sex, age, date, provider: b.specialty,
    teaching: b.teach, query: false, docs, answer: b.answer, ...(b.alt ? { alternatives: [b.alt] } : {}),
  };
}

/** The whole generated library. Sizes can be reduced (for fast test runs) with CHART_LIBRARY_SCALE (0-1). */
export function generateCharts(scale = Number(process.env.CHART_LIBRARY_SCALE ?? 1)): DemoCase[] {
  const n = (x: number) => Math.max(1, Math.round(x * scale));
  const r = rng(20261217);
  const out: DemoCase[] = [];
  for (let i = 1; i <= n(LIBRARY_SIZE.hcc); i++) out.push(hccChart(r, i));
  for (let i = 1; i <= n(LIBRARY_SIZE.em); i++) out.push(emChart(r, i));
  for (let i = 1; i <= n(LIBRARY_SIZE.surgery); i++) out.push(surgChart(r, i));
  return out;
}
