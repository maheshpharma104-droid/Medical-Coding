/* Nine fictional medical records for the coding workspace demo (3 HCC, 3 E/M, 3 Surgery).
 * Every name, ID, date and clinical detail is invented. Fictional medical record — educational use only.
 * Reference answers are drafts written for training and still need certified SME review (review_status = draft). */

export interface CaseDoc { type: string; title: string; date: string; sections: { heading: string; text: string }[] }
export interface RefCode { system: "ICD10CM" | "SYNTH_CPT"; code: string; primary?: boolean; modifiers?: string[]; rationale: string; evidence?: string }
export interface DemoCase {
  code: string; projectCode: string; kind: "hcc" | "em" | "surgery"; specialty: string; encounterType: string; pos: string;
  difficulty: "beginner" | "intermediate" | "advanced"; patientId: string; patient: string; sex: "F" | "M"; age: number;
  date: string; provider: string; teaching: string[]; query: boolean; docs: CaseDoc[];
  answer: RefCode[]; alternatives?: RefCode[][];
}

/** AI suggestion mode for demo allocations: learning for beginner/intermediate, practice (limited hints) for advanced. */
export const demoAiMode = (k: Pick<DemoCase, "difficulty">) => (k.difficulty === "advanced" ? "practice" : "learning");

export const DEMO_CASES: DemoCase[] = [
  // ------------------------------------------------------------------ HCC
  {
    code: "HCC-0001", projectCode: "PRJ-HCC-01", kind: "hcc", specialty: "Internal medicine", encounterType: "Office follow-up", pos: "11 (office)",
    difficulty: "beginner", patientId: "SYN-PT-100231", patient: "Margaret Ellison (fictional)", sex: "F", age: 68, date: "2026-03-11", provider: "Internal medicine",
    teaching: ["Diabetes with CKD is a combination code with an additional stage code", "Hypertension with CKD is presumed linked: use I12.-, not I10", "Report insulin use"],
    query: false,
    docs: [{
      type: "progress_note", title: "Office visit: chronic disease follow-up", date: "2026-03-11",
      sections: [
        { heading: "Chief complaint", text: "3-month follow-up of diabetes, kidney function and blood pressure." },
        { heading: "History of present illness", text: "68-year-old woman with type 2 diabetes for 14 years, on insulin glargine 22 units nightly. Home glucose readings 110-150 fasting. Denies hypoglycaemia. Known chronic kidney disease attributed to diabetes, followed by nephrology. Hypertension controlled on lisinopril." },
        { heading: "Medications", text: "Insulin glargine 22 units at bedtime; lisinopril 20 mg daily; atorvastatin 40 mg daily." },
        { heading: "Allergies", text: "No known drug allergies." },
        { heading: "Examination", text: "BP 132/78, HR 72, weight 71 kg. Feet: intact sensation to monofilament bilaterally, no ulcers. No peripheral oedema." },
        { heading: "Results", text: "HbA1c 7.1% (prior 7.4%). eGFR 38 mL/min/1.73m² (stable, prior 40). Urine albumin-to-creatinine ratio 210 mg/g." },
        { heading: "Assessment and plan", text: "1. Type 2 diabetes mellitus with diabetic chronic kidney disease, improving control: continue insulin glargine 22 units.\n2. Chronic kidney disease stage 3b, stable: continue ACE inhibitor, repeat renal panel in 3 months, nephrology follow-up as scheduled.\n3. Hypertension: at goal on lisinopril, continue.\nReturn in 3 months." },
        { heading: "Signature", text: "Electronically signed: R. Castellan, MD (fictional), Internal Medicine, 2026-03-11." },
      ],
    }],
    answer: [
      { system: "ICD10CM", code: "E11.22", primary: true, rationale: "Provider links CKD to diabetes ('attributed to diabetes'); E11.22 is the combination code.", evidence: "Assessment 1; HPI" },
      { system: "ICD10CM", code: "I12.9", rationale: "Hypertension with CKD: guidelines presume a causal relationship, so I12.9 (CKD stage 1-4) replaces I10.", evidence: "Assessment 3" },
      { system: "ICD10CM", code: "N18.32", rationale: "Stage 3b is documented; required by the 'use additional code' notes at E11.22 and I12.9.", evidence: "Assessment 2; eGFR 38" },
      { system: "ICD10CM", code: "Z79.4", rationale: "Long-term insulin use is documented (insulin glargine).", evidence: "Medications" },
    ],
  },
  {
    code: "HCC-0002", projectCode: "PRJ-HCC-01", kind: "hcc", specialty: "Family medicine", encounterType: "Annual chronic care visit", pos: "11 (office)",
    difficulty: "intermediate", patientId: "SYN-PT-100587", patient: "Harold Benning (fictional)", sex: "M", age: 74, date: "2026-05-20", provider: "Family medicine",
    teaching: ["Hypertension with heart failure: I11.0 plus the type of heart failure", "Code BMI only with a documented associated condition", "A problem-list entry without MEAT is not coded", "History of cancer with no current treatment is a Z85 code"],
    query: false,
    docs: [{
      type: "progress_note", title: "Office visit: chronic care management", date: "2026-05-20",
      sections: [
        { heading: "Chief complaint", text: "Routine follow-up of heart failure, COPD and weight." },
        { heading: "History of present illness", text: "74-year-old man with chronic heart failure with reduced ejection fraction (EF 35% on echo 2025-11), hypertension and COPD. Stable two-pillow orthopnoea, no recent admissions. Uses tiotropium daily, albuterol about twice a week. No exacerbations this year." },
        { heading: "Past medical history", text: "Prostate cancer, radical prostatectomy 2015, no treatment since, PSA undetectable. Depression (2019, resolved, off medication since 2021)." },
        { heading: "Medications", text: "Sacubitril-valsartan 49/51 mg twice daily; carvedilol 12.5 mg twice daily; furosemide 20 mg daily; tiotropium inhaler daily; albuterol inhaler as needed." },
        { heading: "Examination", text: "BP 128/76, HR 66, SpO2 94% on room air. Height 175 cm, weight 127 kg, BMI 41.5. Mild bibasilar crackles, trace ankle oedema. Prolonged expiration, no wheeze." },
        { heading: "Assessment and plan", text: "1. Chronic systolic heart failure due to hypertensive heart disease: euvolaemic, continue sacubitril-valsartan, carvedilol, furosemide. Daily weights.\n2. COPD, stable: continue tiotropium; albuterol as needed.\n3. Morbid obesity due to excess calories, BMI 41.5: discussed diet; refer to weight management programme.\n4. History of prostate cancer: PSA undetectable, surveillance per urology." },
        { heading: "Signature", text: "Electronically signed: N. Okonkwo, DO (fictional), Family Medicine, 2026-05-20." },
      ],
    }],
    answer: [
      { system: "ICD10CM", code: "I11.0", primary: true, rationale: "Heart failure due to hypertension: I11.0 is sequenced first, per its code-first relationship with I50.", evidence: "Assessment 1" },
      { system: "ICD10CM", code: "I50.22", rationale: "Chronic systolic heart failure (reduced EF), required as the additional code with I11.0.", evidence: "HPI EF 35%; Assessment 1" },
      { system: "ICD10CM", code: "J44.9", rationale: "COPD, stable, monitored and treated.", evidence: "Assessment 2" },
      { system: "ICD10CM", code: "E66.01", rationale: "Morbid obesity due to excess calories documented by the provider and addressed.", evidence: "Assessment 3" },
      { system: "ICD10CM", code: "Z68.41", rationale: "BMI 41.5 in an adult, reported because an associated diagnosis (morbid obesity) is documented.", evidence: "Exam; Assessment 3" },
      { system: "ICD10CM", code: "Z85.46", rationale: "Prostate cancer treated with no current treatment and no evidence of disease: personal history code, not an active cancer code.", evidence: "PMH; Assessment 4" },
    ],
  },
  {
    code: "HCC-0003", projectCode: "PRJ-HCC-01", kind: "hcc", specialty: "Gastroenterology", encounterType: "Specialist follow-up", pos: "11 (office)",
    difficulty: "advanced", patientId: "SYN-PT-101044", patient: "Daniel Okafor-Reyes (fictional)", sex: "M", age: 59, date: "2026-07-08", provider: "Gastroenterology",
    teaching: ["Conflicting documentation: 'diabetes' in history versus prediabetes in the assessment", "Code alcohol dependence with alcoholic liver disease", "When documentation conflicts, query rather than assume"],
    query: true,
    docs: [
      {
        type: "progress_note", title: "Hepatology follow-up", date: "2026-07-08",
        sections: [
          { heading: "Chief complaint", text: "Follow-up of alcohol-related cirrhosis." },
          { heading: "History of present illness", text: "59-year-old man with alcoholic cirrhosis diagnosed 2024. Abstinent from alcohol for 7 months, attending a recovery group weekly. No abdominal swelling, no confusion, no GI bleeding." },
          { heading: "Past medical history", text: "Alcohol dependence. Diabetes. Hypertension (resolved after weight loss, no medication)." },
          { heading: "Medications", text: "Propranolol 20 mg twice daily; thiamine 100 mg daily. No diabetes medication." },
          { heading: "Examination", text: "Alert and oriented. Spider angiomata on chest. Abdomen soft, no shifting dullness, no fluid wave. No asterixis." },
          { heading: "Results", text: "Ultrasound 2026-06-30: nodular liver contour, no ascites. HbA1c 6.1%. Platelets 112." },
          { heading: "Assessment and plan", text: "1. Alcoholic cirrhosis of liver, compensated, no ascites: continue propranolol for variceal prophylaxis; ultrasound surveillance every 6 months.\n2. Alcohol dependence, in early remission: continue recovery group; congratulated on abstinence.\n3. Prediabetes, HbA1c 6.1%: dietary counselling; repeat HbA1c in 6 months." },
          { heading: "Signature", text: "Electronically signed: S. Varga, MD (fictional), Gastroenterology, 2026-07-08." },
        ],
      },
    ],
    answer: [
      { system: "ICD10CM", code: "K70.30", primary: true, rationale: "Alcoholic cirrhosis without ascites (ultrasound and exam confirm no ascites).", evidence: "Assessment 1; ultrasound" },
      { system: "ICD10CM", code: "F10.21", rationale: "Alcohol dependence in remission, as documented by the provider; required with K70 ('use additional code').", evidence: "Assessment 2" },
      { system: "ICD10CM", code: "R73.03", rationale: "The provider assesses prediabetes (HbA1c 6.1%, no medication). 'Diabetes' in the history conflicts with the assessment, so diabetes is not coded. A clarification query is appropriate.", evidence: "Assessment 3; Results" },
    ],
  },
  // ------------------------------------------------------------------ E/M
  {
    code: "EM-0001", projectCode: "PRJ-EM-01", kind: "em", specialty: "Family medicine", encounterType: "Office visit, established patient", pos: "11 (office)",
    difficulty: "beginner", patientId: "SYN-PT-200118", patient: "Priya Raman (fictional)", sex: "F", age: 34, date: "2026-02-04", provider: "Family medicine",
    teaching: ["One acute uncomplicated illness = low problem complexity", "Over-the-counter drug advice = low risk", "Two of three MDM elements set the level"],
    query: false,
    docs: [{
      type: "progress_note", title: "Office visit: sick visit", date: "2026-02-04",
      sections: [
        { heading: "Chief complaint", text: "Runny nose, sore throat and cough for 3 days." },
        { heading: "History of present illness", text: "Established patient, last seen 2025-09. Nasal congestion, mild sore throat, dry cough. Temperature at home 37.6 °C. No shortness of breath, no ear pain. Child at home had similar symptoms." },
        { heading: "Examination", text: "T 37.4 °C, HR 82, SpO2 99%. Nasal mucosa oedematous with clear discharge. Pharynx mildly erythematous, no exudate. Lungs clear." },
        { heading: "Assessment and plan", text: "Acute upper respiratory infection, viral. Supportive care: fluids, rest, saline spray, paracetamol (acetaminophen) as needed over the counter. Return if fever over 38.5 °C, breathing difficulty or symptoms beyond 10 days." },
        { heading: "Signature", text: "Electronically signed: L. Mendez, MD (fictional), 2026-02-04." },
      ],
    }],
    answer: [
      { system: "SYNTH_CPT", code: "SYN-EM-OFE3", primary: true, rationale: "Established patient. Problems: one acute uncomplicated illness (low). Data: none (minimal). Risk: OTC drug management (low). Two of three elements at low = low MDM.", evidence: "Assessment and plan" },
      { system: "ICD10CM", code: "J06.9", rationale: "Acute upper respiratory infection, unspecified site.", evidence: "Assessment" },
    ],
  },
  {
    code: "EM-0002", projectCode: "PRJ-EM-01", kind: "em", specialty: "Urgent care", encounterType: "Office visit, new patient", pos: "20 (urgent care)",
    difficulty: "intermediate", patientId: "SYN-PT-200402", patient: "Tomás Whitfield (fictional)", sex: "M", age: 27, date: "2026-04-16", provider: "Urgent care",
    teaching: ["High risk in one element alone does not raise the level", "Ordering a single test is minimal data", "Laterality and 7th character on injury codes"],
    query: false,
    docs: [{
      type: "progress_note", title: "New patient visit: ankle injury", date: "2026-04-16",
      sections: [
        { heading: "Chief complaint", text: "Right ankle pain after twisting it playing football yesterday." },
        { heading: "History of present illness", text: "New patient. Inverted the right ankle while running. Able to walk with pain. Swelling over the outer ankle. No prior ankle injuries." },
        { heading: "Examination", text: "Right ankle: swelling and tenderness over the anterior talofibular ligament; no bony tenderness at the posterior edge of either malleolus or base of fifth metatarsal. Able to bear weight 4 steps. Neurovascularly intact." },
        { heading: "Assessment and plan", text: "Right ankle sprain, lateral ligament, initial visit. Ottawa rules negative but patient requests imaging: right ankle X-ray ordered (to be read by radiology). Prescribed naproxen 500 mg twice daily for 7 days. RICE, ankle brace. Follow up in 2 weeks if not improving." },
        { heading: "Signature", text: "Electronically signed: A. Duvall, PA-C (fictional), 2026-04-16." },
      ],
    }],
    answer: [
      { system: "SYNTH_CPT", code: "SYN-EM-OFN3", primary: true, rationale: "New patient. Problems: acute uncomplicated injury (low). Data: one test ordered (minimal). Risk: prescription drug management (moderate). Only one element reaches moderate, so MDM is low.", evidence: "Assessment and plan" },
      { system: "ICD10CM", code: "S93.401A", rationale: "Right ankle sprain, initial encounter (active treatment). The exact ligament (ATFL) is not in this demo subset; the unspecified-ligament code is accepted for this exercise.", evidence: "Assessment" },
    ],
  },
  {
    code: "EM-0003", projectCode: "PRJ-EM-01", kind: "em", specialty: "Emergency medicine", encounterType: "Emergency department visit", pos: "23 (emergency department)",
    difficulty: "advanced", patientId: "SYN-PT-200977", patient: "Evelyn Hartmann (fictional)", sex: "F", age: 61, date: "2026-06-02", provider: "Emergency medicine",
    teaching: ["Undiagnosed new problem with uncertain prognosis = moderate problems", "Independent interpretation of a test plus three unique tests = extensive data", "Documented decision regarding hospitalisation = high risk"],
    query: false,
    docs: [{
      type: "ed_note", title: "Emergency department note", date: "2026-06-02",
      sections: [
        { heading: "Chief complaint", text: "Chest discomfort for 2 hours." },
        { heading: "History of present illness", text: "61-year-old woman with intermittent left-sided chest pressure at rest, non-radiating, 3/10, partly reproducible on palpation. No dyspnoea or diaphoresis. Risk factors: hyperlipidaemia, former smoker." },
        { heading: "Examination", text: "BP 142/84, HR 78, SpO2 98%. Chest wall tender at left 4th costochondral junction. Heart regular, no murmur. Lungs clear." },
        { heading: "ED course and results", text: "ECG interpreted by me: sinus rhythm 76, normal axis, no acute ST or T-wave changes. High-sensitivity troponin at 0 and 2 hours: both below the 99th percentile, no delta. CBC normal. Basic metabolic panel normal. Chest X-ray read by radiology: no acute process." },
        { heading: "Medical decision making", text: "Atypical chest pain; acute coronary syndrome considered and low probability after serial troponins and ECG. Discussed observation admission for stress testing versus discharge with outpatient stress test within 72 hours. Shared decision: discharge. Aspirin given in ED." },
        { heading: "Disposition", text: "Discharged home. Outpatient stress test arranged. Return precautions given." },
        { heading: "Signature", text: "Electronically signed: J. Halvorsen, MD (fictional), Emergency Medicine, 2026-06-02." },
      ],
    }],
    answer: [
      { system: "SYNTH_CPT", code: "SYN-EM-ED5", primary: true, rationale: "Problems: undiagnosed new problem with uncertain prognosis (moderate). Data: three unique tests reviewed plus independent ECG interpretation = two categories (extensive). Risk: documented decision regarding hospitalisation (high). Data and risk at high = high MDM.", evidence: "ED course; MDM" },
      { system: "ICD10CM", code: "R07.89", rationale: "Atypical chest pain is indexed to other chest pain; no definitive diagnosis was established.", evidence: "MDM" },
    ],
  },
  // ------------------------------------------------------------------ Surgery
  {
    code: "SRG-0001", projectCode: "PRJ-SURG-01", kind: "surgery", specialty: "General surgery", encounterType: "Outpatient surgery", pos: "24 (ambulatory surgical center)",
    difficulty: "beginner", patientId: "SYN-PT-300215", patient: "Grace Abernathy (fictional)", sex: "F", age: 45, date: "2026-01-22", provider: "General surgery",
    teaching: ["Code the procedure actually performed (laparoscopic, no cholangiogram)", "Diagnosis from post-operative findings"],
    query: false,
    docs: [{
      type: "operative_report", title: "Operative report", date: "2026-01-22",
      sections: [
        { heading: "Pre-operative diagnosis", text: "Symptomatic cholelithiasis." },
        { heading: "Post-operative diagnosis", text: "Symptomatic cholelithiasis without cholecystitis." },
        { heading: "Procedure", text: "Laparoscopic cholecystectomy." },
        { heading: "Anaesthesia", text: "General endotracheal." },
        { heading: "Description", text: "Four ports placed. Gallbladder thin-walled, no inflammation, multiple stones palpable. Critical view of safety obtained. Cystic duct and artery clipped and divided. Gallbladder removed from the liver bed with electrocautery and extracted in a bag. No intraoperative cholangiogram was performed. Haemostasis confirmed." },
        { heading: "Findings", text: "Multiple gallstones; no acute or chronic inflammation; common bile duct not dilated." },
        { heading: "Signature", text: "Electronically signed: M. Strand, MD (fictional), General Surgery, 2026-01-22." },
      ],
    }],
    answer: [
      { system: "SYNTH_CPT", code: "SYN-P1201", primary: true, rationale: "Laparoscopic cholecystectomy without cholangiography.", evidence: "Procedure; Description" },
      { system: "ICD10CM", code: "K80.20", rationale: "Gallstones without cholecystitis and without obstruction.", evidence: "Post-op diagnosis; Findings" },
    ],
  },
  {
    code: "SRG-0002", projectCode: "PRJ-SURG-01", kind: "surgery", specialty: "General surgery", encounterType: "Outpatient surgery", pos: "22 (outpatient hospital)",
    difficulty: "intermediate", patientId: "SYN-PT-300468", patient: "Samuel Nakamura (fictional)", sex: "M", age: 52, date: "2026-03-30", provider: "General surgery",
    teaching: ["Mesh implantation is included in the hernia repair in this synthetic edit table", "Laterality: unilateral hernia code; RT modifier where the payer requires it"],
    query: false,
    docs: [{
      type: "operative_report", title: "Operative report", date: "2026-03-30",
      sections: [
        { heading: "Pre-operative diagnosis", text: "Right inguinal hernia." },
        { heading: "Post-operative diagnosis", text: "Right indirect inguinal hernia, reducible, without obstruction or gangrene." },
        { heading: "Procedure", text: "Open right inguinal hernia repair with mesh (Lichtenstein)." },
        { heading: "Description", text: "Right groin incision. Indirect hernia sac dissected from the cord and reduced. Polypropylene mesh placed and secured to the inguinal ligament and conjoint tendon. First-time repair. Layered closure." },
        { heading: "Findings", text: "Indirect sac, no incarceration, no bowel compromise." },
        { heading: "Signature", text: "Electronically signed: M. Strand, MD (fictional), General Surgery, 2026-03-30." },
      ],
    }],
    answer: [
      { system: "SYNTH_CPT", code: "SYN-P1301", primary: true, modifiers: ["RT"], rationale: "Open initial reducible inguinal hernia repair, adult, right side. Mesh is not reported separately (synthetic edit: SYN-P1303 bundles into SYN-P1301).", evidence: "Procedure; Description" },
      { system: "ICD10CM", code: "K40.90", rationale: "Unilateral inguinal hernia without obstruction or gangrene, not recurrent.", evidence: "Post-op diagnosis" },
    ],
    alternatives: [[
      { system: "SYNTH_CPT", code: "SYN-P1301", primary: true, rationale: "Accepted without RT where the payer does not require an anatomic modifier for this service.", evidence: "Procedure" },
      { system: "ICD10CM", code: "K40.90", rationale: "As above.", evidence: "Post-op diagnosis" },
    ]],
  },
  {
    code: "SRG-0003", projectCode: "PRJ-SURG-01", kind: "surgery", specialty: "Orthopaedic surgery", encounterType: "Inpatient surgery (professional coding)", pos: "21 (inpatient hospital)",
    difficulty: "advanced", patientId: "SYN-PT-300902", patient: "Beatrice Lindqvist (fictional)", sex: "F", age: 71, date: "2026-08-12", provider: "Orthopaedic surgery",
    teaching: ["Lateral release during total knee replacement is integral (bundled) and not reported separately", "Laterality must match between diagnosis and procedure modifier"],
    query: false,
    docs: [{
      type: "operative_report", title: "Operative report", date: "2026-08-12",
      sections: [
        { heading: "Pre-operative diagnosis", text: "Primary osteoarthritis, right knee." },
        { heading: "Post-operative diagnosis", text: "Same." },
        { heading: "Procedure", text: "Right total knee arthroplasty, cemented. Lateral retinacular release for patellar tracking." },
        { heading: "Description", text: "Medial parapatellar arthrotomy. Distal femoral and proximal tibial cuts made with standard guides. Trial components placed; patella tracked laterally, so a lateral retinacular release was performed through the same exposure, after which tracking was central. Final cemented components implanted. Layered closure." },
        { heading: "Findings", text: "Tricompartmental degenerative change, most severe medially. No inflammatory arthropathy." },
        { heading: "Signature", text: "Electronically signed: K. Ferreira, MD (fictional), Orthopaedic Surgery, 2026-08-12." },
      ],
    }],
    answer: [
      { system: "SYNTH_CPT", code: "SYN-P1401", primary: true, modifiers: ["RT"], rationale: "Total knee replacement, right. The lateral release is part of the arthroplasty through the same incision and is not reported separately (synthetic edit: SYN-P1402 bundles into SYN-P1401).", evidence: "Procedure; Description" },
      { system: "ICD10CM", code: "M17.11", rationale: "Unilateral primary osteoarthritis of the right knee.", evidence: "Pre-op and post-op diagnosis" },
    ],
  },
];
