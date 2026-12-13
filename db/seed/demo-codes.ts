/* DEMO SUBSET of ICD-10-CM (public domain, CDC/NCHS) entered manually for the coding
 * workspace before the official FY2026/FY2027 files are imported (Phase 3). Descriptions and
 * notes must be re-verified against the official files at import; the official import replaces
 * this subset. Synthetic procedure identifiers (SYN-*) are NOT CPT codes. */

export interface DemoCode {
  code: string; desc: string; parent?: string; billable: boolean;
  notes?: { type: "use_additional" | "code_first" | "code_also" | "excludes1" | "excludes2" | "seventh_character" | "other"; text: string; refs?: string[] }[];
  synonyms?: string[];
  attrs?: Record<string, unknown>;
}

export const ICD10CM_DEMO_RELEASE = {
  version: "FY2026 demo subset",
  source: "Manually entered subset of CDC/NCHS ICD-10-CM FY2026 for demonstration",
  effective: "2025-10-01",
  expires: "2026-10-01",
  notes: "Demo subset only (about 80 codes). Not complete and not for production coding. Replaced by the official FY2026/FY2027 file import in Phase 3.",
};

export const ICD10CM_DEMO: DemoCode[] = [
  // Endocrine
  { code: "E11", desc: "Type 2 diabetes mellitus", billable: false, synonyms: ["T2DM", "DM2", "adult onset diabetes", "NIDDM"],
    notes: [
      { type: "use_additional", text: "Use additional code to identify control using: insulin (Z79.4), oral antidiabetic drugs (Z79.84), oral hypoglycemic drugs (Z79.84)", refs: ["Z79.4", "Z79.84"] },
      { type: "excludes1", text: "Excludes1: type 1 diabetes mellitus (E10.-)", refs: ["E10"] },
    ] },
  { code: "E11.2", desc: "Type 2 diabetes mellitus with kidney complications", parent: "E11", billable: false },
  { code: "E11.22", desc: "Type 2 diabetes mellitus with diabetic chronic kidney disease", parent: "E11.2", billable: true, synonyms: ["diabetic CKD", "diabetic nephropathy with CKD"],
    notes: [{ type: "use_additional", text: "Use additional code to identify stage of chronic kidney disease (N18.1-N18.6)", refs: ["N18"] }] },
  { code: "E11.4", desc: "Type 2 diabetes mellitus with neurological complications", parent: "E11", billable: false },
  { code: "E11.40", desc: "Type 2 diabetes mellitus with diabetic neuropathy, unspecified", parent: "E11.4", billable: true, synonyms: ["diabetic neuropathy"] },
  { code: "E11.6", desc: "Type 2 diabetes mellitus with other specified complications", parent: "E11", billable: false },
  { code: "E11.65", desc: "Type 2 diabetes mellitus with hyperglycemia", parent: "E11.6", billable: true, synonyms: ["uncontrolled diabetes", "poorly controlled diabetes"] },
  { code: "E11.9", desc: "Type 2 diabetes mellitus without complications", parent: "E11", billable: true },
  { code: "E10", desc: "Type 1 diabetes mellitus", billable: false, synonyms: ["T1DM", "juvenile diabetes"] },
  { code: "E10.9", desc: "Type 1 diabetes mellitus without complications", parent: "E10", billable: true },
  { code: "E66", desc: "Overweight and obesity", billable: false },
  { code: "E66.0", desc: "Obesity due to excess calories", parent: "E66", billable: false },
  { code: "E66.01", desc: "Morbid (severe) obesity due to excess calories", parent: "E66.0", billable: true, synonyms: ["morbid obesity", "severe obesity", "class 3 obesity"],
    notes: [{ type: "use_additional", text: "Use additional code to identify body mass index (BMI), if known (Z68.-)", refs: ["Z68"] }] },
  { code: "R73", desc: "Elevated blood glucose level", billable: false },
  { code: "R73.0", desc: "Abnormal glucose", parent: "R73", billable: false },
  { code: "R73.03", desc: "Prediabetes", parent: "R73.0", billable: true, synonyms: ["borderline diabetes", "latent diabetes"] },
  // Mental and behavioural
  { code: "F10", desc: "Alcohol related disorders", billable: false },
  { code: "F10.2", desc: "Alcohol dependence", parent: "F10", billable: false, synonyms: ["alcoholism", "alcohol use disorder, moderate or severe"] },
  { code: "F10.20", desc: "Alcohol dependence, uncomplicated", parent: "F10.2", billable: true },
  { code: "F10.21", desc: "Alcohol dependence, in remission", parent: "F10.2", billable: true },
  { code: "F32.A", desc: "Depression, unspecified", billable: true, synonyms: ["depression NOS"] },
  { code: "F33.1", desc: "Major depressive disorder, recurrent, moderate", billable: true },
  // Circulatory
  { code: "I10", desc: "Essential (primary) hypertension", billable: true, synonyms: ["high blood pressure", "HTN", "hypertension"] },
  { code: "I11", desc: "Hypertensive heart disease", billable: false },
  { code: "I11.0", desc: "Hypertensive heart disease with heart failure", parent: "I11", billable: true, synonyms: ["hypertensive heart failure"],
    notes: [{ type: "use_additional", text: "Use additional code to identify type of heart failure (I50.-)", refs: ["I50"] }] },
  { code: "I12", desc: "Hypertensive chronic kidney disease", billable: false },
  { code: "I12.9", desc: "Hypertensive chronic kidney disease with stage 1 through stage 4 chronic kidney disease, or unspecified chronic kidney disease", parent: "I12", billable: true, synonyms: ["hypertensive CKD", "hypertension with CKD"],
    notes: [{ type: "use_additional", text: "Use additional code to identify the stage of chronic kidney disease (N18.1-N18.4, N18.9)", refs: ["N18"] }] },
  { code: "I13", desc: "Hypertensive heart and chronic kidney disease", billable: false },
  { code: "I13.0", desc: "Hypertensive heart and chronic kidney disease with heart failure and stage 1 through stage 4 chronic kidney disease, or unspecified chronic kidney disease", parent: "I13", billable: true,
    notes: [{ type: "use_additional", text: "Use additional code to identify type of heart failure (I50.-) and stage of chronic kidney disease (N18.1-N18.4, N18.9)", refs: ["I50", "N18"] }] },
  { code: "I25.10", desc: "Atherosclerotic heart disease of native coronary artery without angina pectoris", billable: true, synonyms: ["CAD", "coronary artery disease"] },
  { code: "I50", desc: "Heart failure", billable: false, synonyms: ["CHF", "congestive heart failure"],
    notes: [{ type: "code_first", text: "Code first, if applicable: heart failure due to hypertension (I11.0); heart failure due to hypertension with chronic kidney disease (I13.-)", refs: ["I11.0", "I13"] }] },
  { code: "I50.2", desc: "Systolic (congestive) heart failure", parent: "I50", billable: false, synonyms: ["HFrEF", "heart failure with reduced ejection fraction"] },
  { code: "I50.22", desc: "Chronic systolic (congestive) heart failure", parent: "I50.2", billable: true },
  { code: "I50.3", desc: "Diastolic (congestive) heart failure", parent: "I50", billable: false, synonyms: ["HFpEF", "heart failure with preserved ejection fraction"] },
  { code: "I50.32", desc: "Chronic diastolic (congestive) heart failure", parent: "I50.3", billable: true },
  { code: "I50.9", desc: "Heart failure, unspecified", parent: "I50", billable: true },
  // Respiratory
  { code: "J02.9", desc: "Acute pharyngitis, unspecified", billable: true, synonyms: ["sore throat"] },
  { code: "J06.9", desc: "Acute upper respiratory infection, unspecified", billable: true, synonyms: ["URI", "common cold", "upper respiratory infection"] },
  { code: "J44", desc: "Other chronic obstructive pulmonary disease", billable: false, synonyms: ["COPD", "chronic obstructive lung disease", "emphysema"],
    notes: [{ type: "code_also", text: "Code also type of asthma, if applicable (J45.-)", refs: ["J45"] }] },
  { code: "J44.1", desc: "Chronic obstructive pulmonary disease with (acute) exacerbation", parent: "J44", billable: true, synonyms: ["COPD exacerbation"] },
  { code: "J44.9", desc: "Chronic obstructive pulmonary disease, unspecified", parent: "J44", billable: true },
  // Digestive
  { code: "K40", desc: "Inguinal hernia", billable: false },
  { code: "K40.9", desc: "Unilateral inguinal hernia, without obstruction or gangrene", parent: "K40", billable: false },
  { code: "K40.90", desc: "Unilateral inguinal hernia, without obstruction or gangrene, not specified as recurrent", parent: "K40.9", billable: true, synonyms: ["inguinal hernia"] },
  { code: "K40.20", desc: "Bilateral inguinal hernia, without obstruction or gangrene, not specified as recurrent", parent: "K40", billable: true },
  { code: "K70", desc: "Alcoholic liver disease", billable: false,
    notes: [{ type: "use_additional", text: "Use additional code to identify: alcohol abuse and dependence (F10.-)", refs: ["F10"] }] },
  { code: "K70.3", desc: "Alcoholic cirrhosis of liver", parent: "K70", billable: false },
  { code: "K70.30", desc: "Alcoholic cirrhosis of liver without ascites", parent: "K70.3", billable: true, synonyms: ["alcoholic cirrhosis", "Laennec cirrhosis"] },
  { code: "K70.31", desc: "Alcoholic cirrhosis of liver with ascites", parent: "K70.3", billable: true },
  { code: "K74.60", desc: "Unspecified cirrhosis of liver", billable: true, synonyms: ["cirrhosis"] },
  { code: "K80", desc: "Cholelithiasis", billable: false, synonyms: ["gallstones"] },
  { code: "K80.2", desc: "Calculus of gallbladder without cholecystitis", parent: "K80", billable: false },
  { code: "K80.20", desc: "Calculus of gallbladder without cholecystitis without obstruction", parent: "K80.2", billable: true, synonyms: ["symptomatic cholelithiasis", "biliary colic with gallstones"] },
  // Musculoskeletal
  { code: "M17", desc: "Osteoarthritis of knee", billable: false },
  { code: "M17.1", desc: "Unilateral primary osteoarthritis of knee", parent: "M17", billable: false },
  { code: "M17.11", desc: "Unilateral primary osteoarthritis, right knee", parent: "M17.1", billable: true, synonyms: ["right knee OA", "degenerative joint disease right knee"] },
  { code: "M17.12", desc: "Unilateral primary osteoarthritis, left knee", parent: "M17.1", billable: true },
  { code: "M17.0", desc: "Bilateral primary osteoarthritis of knee", parent: "M17", billable: true },
  { code: "M54.50", desc: "Low back pain, unspecified", billable: true, synonyms: ["LBP", "lumbago"] },
  // Genitourinary
  { code: "N18", desc: "Chronic kidney disease (CKD)", billable: false, synonyms: ["CKD", "chronic renal insufficiency"],
    notes: [{ type: "code_first", text: "Code first any associated: diabetic chronic kidney disease (E08.22, E09.22, E10.22, E11.22, E13.22); hypertensive chronic kidney disease (I12.-, I13.-)", refs: ["E11.22", "I12", "I13"] }] },
  { code: "N18.3", desc: "Chronic kidney disease, stage 3 (moderate)", parent: "N18", billable: false },
  { code: "N18.30", desc: "Chronic kidney disease, stage 3 unspecified", parent: "N18.3", billable: true },
  { code: "N18.31", desc: "Chronic kidney disease, stage 3a", parent: "N18.3", billable: true },
  { code: "N18.32", desc: "Chronic kidney disease, stage 3b", parent: "N18.3", billable: true },
  { code: "N18.4", desc: "Chronic kidney disease, stage 4 (severe)", parent: "N18", billable: true },
  { code: "N39.0", desc: "Urinary tract infection, site not specified", billable: true, synonyms: ["UTI"] },
  // Eye
  { code: "H25.11", desc: "Age-related nuclear cataract, right eye", billable: true, synonyms: ["nuclear sclerotic cataract right eye"] },
  // Symptoms
  { code: "R07.89", desc: "Other chest pain", billable: true, synonyms: ["atypical chest pain", "chest discomfort"] },
  { code: "R07.9", desc: "Chest pain, unspecified", billable: true },
  { code: "R50.9", desc: "Fever, unspecified", billable: true },
  // Injury
  { code: "S93.401A", desc: "Sprain of unspecified ligament of right ankle, initial encounter", billable: true, synonyms: ["right ankle sprain"],
    notes: [{ type: "seventh_character", text: "7th character A: initial encounter (active treatment); D: subsequent encounter; S: sequela" }] },
  { code: "S93.402A", desc: "Sprain of unspecified ligament of left ankle, initial encounter", billable: true, synonyms: ["left ankle sprain"] },
  // Factors influencing health status
  { code: "Z68", desc: "Body mass index [BMI]", billable: false,
    notes: [{ type: "other", text: "BMI codes are reported only as secondary codes, and only when there is an associated reportable diagnosis (such as obesity). Adult BMI codes apply to persons 20 years of age or older." }] },
  { code: "Z68.41", desc: "Body mass index [BMI] 40.0-44.9, adult", parent: "Z68", billable: true },
  { code: "Z68.42", desc: "Body mass index [BMI] 45.0-49.9, adult", parent: "Z68", billable: true },
  { code: "Z68.35", desc: "Body mass index [BMI] 35.0-35.9, adult", parent: "Z68", billable: true },
  { code: "Z79.4", desc: "Long term (current) use of insulin", billable: true },
  { code: "Z79.84", desc: "Long term (current) use of oral hypoglycemic drugs", billable: true },
  { code: "Z85.46", desc: "Personal history of malignant neoplasm of prostate", billable: true, synonyms: ["history of prostate cancer"] },
];

/** Synthetic procedure identifiers for training. NOT CPT codes; not usable for billing. */
export const SYNTHETIC_PROCEDURES: DemoCode[] = [
  { code: "SYN-EM-OFN3", desc: "Office or outpatient visit, new patient, low level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "office", patient: "new", mdm: "low" } } },
  { code: "SYN-EM-OFN4", desc: "Office or outpatient visit, new patient, moderate level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "office", patient: "new", mdm: "moderate" } } },
  { code: "SYN-EM-OFE2", desc: "Office or outpatient visit, established patient, straightforward medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "office", patient: "established", mdm: "straightforward" } } },
  { code: "SYN-EM-OFE3", desc: "Office or outpatient visit, established patient, low level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "office", patient: "established", mdm: "low" } } },
  { code: "SYN-EM-OFE4", desc: "Office or outpatient visit, established patient, moderate level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "office", patient: "established", mdm: "moderate" } } },
  { code: "SYN-EM-ED3", desc: "Emergency department visit, low level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "ed", mdm: "low" } } },
  { code: "SYN-EM-ED4", desc: "Emergency department visit, moderate level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "ed", mdm: "moderate" } } },
  { code: "SYN-EM-ED5", desc: "Emergency department visit, high level of medical decision making (synthetic identifier)", billable: true, attrs: { em: { setting: "ed", mdm: "high" } } },
  { code: "SYN-P1201", desc: "Laparoscopic removal of gallbladder (synthetic identifier)", billable: true, synonyms: ["lap chole", "laparoscopic cholecystectomy"] },
  { code: "SYN-P1202", desc: "Laparoscopic removal of gallbladder with intraoperative bile duct imaging (synthetic identifier)", billable: true, synonyms: ["lap chole with cholangiogram"] },
  { code: "SYN-P1203", desc: "Open removal of gallbladder (synthetic identifier)", billable: true, synonyms: ["open cholecystectomy"] },
  { code: "SYN-P1301", desc: "Open repair of inguinal hernia, initial, reducible, patient 5 years or older (synthetic identifier)", billable: true, synonyms: ["open inguinal herniorrhaphy", "Lichtenstein repair"] },
  { code: "SYN-P1302", desc: "Laparoscopic repair of inguinal hernia, initial (synthetic identifier)", billable: true, synonyms: ["TEP", "TAPP"] },
  { code: "SYN-P1303", desc: "Implantation of mesh for open hernia repair (synthetic identifier)", billable: true, attrs: { bundledInto: ["SYN-P1301", "SYN-P1302"] } },
  { code: "SYN-P1401", desc: "Total knee replacement (synthetic identifier)", billable: true, synonyms: ["TKA", "total knee arthroplasty"] },
  { code: "SYN-P1402", desc: "Lateral retinacular release of knee (synthetic identifier)", billable: true, attrs: { bundledInto: ["SYN-P1401"] } },
  { code: "SYN-P1501", desc: "Removal of cataract with insertion of intraocular lens, extracapsular (synthetic identifier)", billable: true, synonyms: ["phaco with IOL", "cataract surgery"] },
];

/** HCPCS Level II anatomic modifiers (public domain, CMS). */
export const HCPCS_MODIFIERS: DemoCode[] = [
  { code: "RT", desc: "Right side (used to identify procedures performed on the right side of the body)", billable: true, attrs: { kind: "modifier" } },
  { code: "LT", desc: "Left side (used to identify procedures performed on the left side of the body)", billable: true, attrs: { kind: "modifier" } },
];
