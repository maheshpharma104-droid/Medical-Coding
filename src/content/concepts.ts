/* Concept lessons taught on fictional sample charts. Original educational text written for this platform.
 * Diagnosis codes are ICD-10-CM codes from the platform's demo subset. Procedure identifiers are synthetic
 * (SYN-…): no CPT® codes or descriptors appear here, because CPT content needs an AMA licence.
 * Official code books and guidelines remain the authority. */
import type { Lesson, Unit } from "./lessons";

/** A short fictional chart with highlighted phrases. kind "code" = report it, "skip" = do not report, "info" = evidence used for a decision. */
export interface ChartSample {
  title: string;
  setting: string;
  sections: { label: string; text: string }[];
  marks: { phrase: string; at?: string; kind: "code" | "skip" | "info"; code?: string; desc?: string; why: string }[];
}

const icdChart: Lesson[] = [
  {
    slug: "reading-a-chart", title: "Where the diagnoses are in a note", minutes: 8,
    objectives: ["Know the parts of an outpatient note", "Code from the assessment, supported by the rest of the note", "Leave out resolved history and symptoms that belong to a diagnosis"],
    cards: [
      { title: "The parts of a note", body: "**CC** chief complaint: why the patient came.\n**HPI** history of present illness: the story.\n**PMH** past medical history · **Meds** · **Exam** · **Results**.\n**Assessment and plan (A/P)**: what the provider decided and will do. This is where you start." },
      {
        title: "Try it: a sore throat visit", body: "Tap each highlighted phrase to see whether it is coded and why.",
        chart: {
          title: "Office visit · fictional patient Dev Arora (fictional), 34 y", setting: "Outpatient office",
          sections: [
            { label: "Chief complaint", text: "Sore throat and fever for 2 days." },
            { label: "History", text: "Sore throat, fever 38.6 °C, no cough. Past history: low back pain, resolved last year." },
            { label: "Results", text: "Rapid strep test negative." },
            { label: "Assessment and plan", text: "1. Acute pharyngitis: supportive care, fluids, review in 1 week if not better. 2. Fever: due to the pharyngitis." },
          ],
          marks: [
            { phrase: "Acute pharyngitis", kind: "code", code: "J02.9", desc: "Acute pharyngitis, unspecified", why: "A confirmed diagnosis in the assessment, with a plan. This is the reason for the visit, so it is listed first." },
            { phrase: "Fever: due to the pharyngitis", kind: "skip", why: "Fever is a usual sign of pharyngitis. Do not add a symptom code that is part of a confirmed diagnosis." },
            { phrase: "low back pain, resolved last year", kind: "skip", why: "Resolved and not addressed today. Past history is not coded as a current condition." },
            { phrase: "Rapid strep test negative", kind: "info", why: "Supports the choice of unspecified pharyngitis rather than strep throat." },
          ],
        },
      },
      { title: "Rule of thumb", body: "Code what the provider **diagnosed and addressed** at this visit, to the highest level of detail documented. Use the rest of the note as evidence, not as a list to copy.", tip: "If the note is unclear or contradicts itself, a query to the provider is the right step, not a guess." },
    ],
    checks: [
      { prompt: "Which part of the note do you start from?", choices: ["Assessment and plan", "Chief complaint", "Past medical history"], answer: 0, explanation: "The assessment and plan holds the provider's diagnoses for the visit." },
      { prompt: "Confirmed pneumonia with fever and cough. Do you add codes for fever and cough?", choices: ["No, they are part of pneumonia", "Yes, always", "Only fever"], answer: 0, explanation: "Signs that are routinely part of a confirmed diagnosis are not coded separately." },
      { prompt: "'History of kidney stones, none for 5 years, no treatment.' Is it a current condition?", choices: ["No", "Yes", "Only if the patient is over 50"], answer: 0, explanation: "Resolved, untreated conditions are history, not current diagnoses." },
    ],
  },
  {
    slug: "uncertain-diagnosis", title: "Probable, rule out and symptoms", minutes: 7,
    objectives: ["Handle uncertain diagnoses in outpatient records", "Know that inpatient rules differ"],
    cards: [
      { title: "Outpatient rule", body: "In outpatient records (office, ED, clinic) do **not** code diagnoses written as *probable, suspected, likely, questionable* or *rule out*. Code the **symptoms, signs or findings** to the highest certainty instead." },
      {
        title: "Try it: chest pain in the ED", body: "Tap each highlighted phrase.",
        chart: {
          title: "Emergency department · fictional patient Rosa Lind (fictional), 52 y", setting: "Outpatient (ED, not admitted)",
          sections: [
            { label: "Chief complaint", text: "Chest pain since this morning." },
            { label: "Results", text: "ECG normal. Troponin normal at 0 and 3 hours." },
            { label: "Assessment and plan", text: "Chest pain, rule out angina. Probable muscle strain. Discharged home, follow up with cardiology in 1 week." },
          ],
          marks: [
            { phrase: "Chest pain", at: "Assessment and plan", kind: "code", code: "R07.9", desc: "Chest pain, unspecified", why: "The symptom is certain; the cause is not. Outpatient: code the symptom." },
            { phrase: "rule out angina", kind: "skip", why: "A rule-out diagnosis is not coded in outpatient records." },
            { phrase: "Probable muscle strain", kind: "skip", why: "'Probable' is uncertain. Not coded in outpatient records." },
            { phrase: "ECG normal. Troponin normal", kind: "info", why: "Normal results support that no heart diagnosis was made." },
          ],
        },
      },
      { title: "Inpatient is different", body: "For **inpatient** admissions, an uncertain diagnosis documented at the time of discharge can be coded as if it were established. Always check the setting before you apply the rule.", tip: "Same words, different setting, different answer: setting is the first thing to check." },
    ],
    checks: [
      { prompt: "Office note: 'suspected UTI, urine culture sent'. Dysuria documented. Outpatient. What do you code?", choices: ["The symptom (dysuria)", "UTI", "Nothing"], answer: 0, explanation: "Suspected diagnoses are not coded outpatient; code the documented symptom." },
      { prompt: "Inpatient discharge summary: 'probable pneumonia, treated with antibiotics'. Can it be coded as pneumonia?", choices: ["Yes, inpatient rules allow it", "No, never", "Only with an X-ray"], answer: 0, explanation: "Inpatient rules let you code an uncertain diagnosis documented at discharge as established." },
    ],
  },
  {
    slug: "combination-codes", title: "Combination codes and 'use additional code'", minutes: 9,
    objectives: ["Use one code that captures two linked conditions", "Follow 'use additional code' notes", "Apply the diabetes, hypertension and CKD links on a chart"],
    cards: [
      { title: "One code, two ideas", body: "A **combination code** captures two conditions, or a condition and its complication, in one code. **E11.22** means type 2 diabetes *with* diabetic chronic kidney disease. Do not add a separate code for what the combination already says." },
      {
        title: "Try it: a chronic care visit", body: "Tap each highlighted phrase.",
        chart: {
          title: "Office visit · fictional patient Marcus Hale (fictional), 67 y", setting: "Outpatient office",
          sections: [
            { label: "Results", text: "A1c 7.2%. eGFR 38 (stage 3b)." },
            { label: "Assessment and plan", text: "1. Type 2 diabetes with diabetic CKD stage 3b: stable, continue insulin glargine. 2. Hypertension: controlled on lisinopril. 3. Hyperlipidaemia on problem list." },
          ],
          marks: [
            { phrase: "Type 2 diabetes with diabetic CKD", kind: "code", code: "E11.22", desc: "Type 2 diabetes mellitus with diabetic chronic kidney disease", why: "Combination code for diabetes with its kidney complication." },
            { phrase: "stage 3b", at: "Assessment and plan", kind: "code", code: "N18.32", desc: "Chronic kidney disease, stage 3b", why: "E11.22 says 'use additional code' for the CKD stage." },
            { phrase: "continue insulin glargine", kind: "code", code: "Z79.4", desc: "Long term (current) use of insulin", why: "Long-term insulin use is reported with the diabetes." },
            { phrase: "Hypertension", kind: "code", code: "I12.9", desc: "Hypertensive chronic kidney disease with stage 1 through stage 4 CKD", why: "Hypertension with CKD is presumed linked, so I12.9 is used instead of I10." },
            { phrase: "Hyperlipidaemia on problem list", kind: "skip", why: "Only on the problem list, not addressed today: no MEAT, not coded." },
          ],
        },
      },
      { title: "Read the notes in the Tabular List", body: "'Use additional code' asks for another code. 'Code first' tells you which code goes first. **Excludes1** means two codes are never reported together.", tip: "Open Code lookup and search E11.22 to see its notes." },
    ],
    checks: [
      { prompt: "Type 2 diabetes with diabetic CKD stage 4. Which codes?", choices: ["E11.22 + N18.4", "E11.9 + N18.4", "E11.22 only"], answer: 0, explanation: "Combination code plus the stage, as the 'use additional code' note asks." },
      { prompt: "Hypertension and CKD stage 3a. Hypertension code?", choices: ["I12.9", "I10", "I13.0"], answer: 0, explanation: "Hypertension with CKD is presumed linked: I12.9, with N18.31 for the stage." },
      { prompt: "An Excludes1 note means…", choices: ["The two codes are never reported together", "Both may be reported", "Report the excluded code first"], answer: 0, explanation: "Excludes1 = mutually exclusive." },
    ],
  },
  {
    slug: "laterality-seventh", title: "Laterality and the 7th character", minutes: 7,
    objectives: ["Pick the code for the correct side", "Choose the 7th character for injuries"],
    cards: [
      { title: "Right, left, bilateral", body: "Many codes include the side: **M17.11** is primary osteoarthritis of the *right* knee, **M17.12** the *left*, **M17.0** both knees. If the side is documented, use it." },
      {
        title: "Try it: an ankle injury", body: "Tap each highlighted phrase.",
        chart: {
          title: "Urgent care · fictional patient Kai Moreno (fictional), 19 y", setting: "Outpatient urgent care",
          sections: [
            { label: "History", text: "Twisted right ankle playing football yesterday. Swelling over the outer right ankle." },
            { label: "Results", text: "X-ray: no fracture." },
            { label: "Assessment and plan", text: "Sprain of right ankle, first visit for this injury. Rest, ice, crutches, review in 2 weeks." },
          ],
          marks: [
            { phrase: "Sprain of right ankle", kind: "code", code: "S93.401A", desc: "Sprain of unspecified ligament of right ankle, initial encounter", why: "Right side documented; the ligament is not named, so 'unspecified ligament'." },
            { phrase: "first visit for this injury", kind: "info", why: "Active treatment of a new injury: 7th character **A** (initial encounter)." },
            { phrase: "X-ray: no fracture", kind: "info", why: "Rules out a fracture code; the sprain is the diagnosis." },
          ],
        },
      },
      { title: "The 7th character", body: "Injury codes end with **A** initial encounter (active treatment), **D** subsequent encounter (routine healing care) or **S** sequela (a late effect). If the code is shorter than 6 characters, the placeholder **X** fills the gap.", tip: "'Initial' means active treatment, not 'first time seen by this doctor'." },
    ],
    checks: [
      { prompt: "Primary osteoarthritis, left knee. Which code?", choices: ["M17.12", "M17.11", "M17.0"], answer: 0, explanation: "M17.12 is the left knee." },
      { prompt: "Follow-up visit for a healing ankle sprain, routine check. 7th character?", choices: ["D", "A", "S"], answer: 0, explanation: "Routine healing-phase care is a subsequent encounter: D." },
    ],
  },
];

const cptChart: Lesson[] = [
  {
    slug: "how-cpt-works", title: "How procedure coding works", minutes: 8,
    objectives: ["Explain what CPT, HCPCS Level II and ICD-10-PCS are for", "Name the six CPT Category I sections", "Pair a procedure with the diagnosis that explains it"],
    cards: [
      { title: "Three procedure code sets", body: "**CPT®** (owned by the American Medical Association) reports services by physicians and outpatient facilities.\n**HCPCS Level II** covers supplies, drugs, equipment and some services, plus modifiers such as **RT** and **LT**.\n**ICD-10-PCS** reports procedures in **inpatient** hospital stays.", tip: "This platform uses synthetic identifiers (SYN-…) in place of CPT codes because CPT content needs an AMA licence. The skills are the same." },
      { title: "How CPT is organised", body: "**Category I**: the main codes, in six sections: Evaluation and Management · Anesthesia · Surgery · Radiology · Pathology and Laboratory · Medicine.\n**Category II**: optional tracking codes for quality measures.\n**Category III**: temporary codes for new technology." },
      {
        title: "Try it: a cataract operation", body: "The procedure says **what** was done; the diagnosis says **why**. Tap each phrase.",
        chart: {
          title: "Operative note · fictional patient Ada Novak (fictional), 74 y", setting: "Outpatient surgery centre",
          sections: [
            { label: "Pre-operative diagnosis", text: "Nuclear cataract, right eye." },
            { label: "Procedure", text: "Extracapsular cataract removal with intraocular lens insertion, right eye." },
            { label: "Description", text: "Phacoemulsification of the nucleus, lens placed in the capsular bag. No complications." },
          ],
          marks: [
            { phrase: "Extracapsular cataract removal with intraocular lens insertion, right eye", kind: "code", code: "SYN-P1501 + RT", desc: "Removal of cataract with insertion of intraocular lens, extracapsular (synthetic identifier), right side", why: "One identifier covers removal and lens insertion together. RT (a HCPCS modifier) shows the right eye." },
            { phrase: "Nuclear cataract, right eye", kind: "code", code: "H25.11", desc: "Age-related nuclear cataract, right eye", why: "The diagnosis that explains why the surgery was done; its side must match the procedure." },
          ],
        },
      },
    ],
    checks: [
      { prompt: "Which code set reports procedures during an inpatient hospital stay?", choices: ["ICD-10-PCS", "CPT", "HCPCS Level II"], answer: 0, explanation: "ICD-10-PCS is for inpatient hospital procedures." },
      { prompt: "Which is a CPT Category I section?", choices: ["Radiology", "Durable medical equipment", "External causes"], answer: 0, explanation: "Radiology is one of the six Category I sections." },
      { prompt: "Category III CPT codes are for…", choices: ["New and emerging technology", "Quality measures", "Supplies"], answer: 0, explanation: "Category III codes are temporary codes for new technology." },
    ],
  },
  {
    slug: "surgical-package", title: "The surgical package and bundling", minutes: 9,
    objectives: ["Know what a surgical procedure code already includes", "Spot steps that are bundled", "Choose the identifier that matches the whole procedure"],
    cards: [
      { title: "What the package includes", body: "A surgical procedure code normally includes the usual parts of the operation: the approach, routine steps, closure, and normal care just before and after surgery. These are **not** reported again.\nPayers also publish **edit tables** (such as Medicare's NCCI) listing code pairs that are not reported together." },
      {
        title: "Try it: gallbladder surgery", body: "Tap each highlighted phrase.",
        chart: {
          title: "Operative note · fictional patient Lena Ford (fictional), 46 y", setting: "Outpatient surgery",
          sections: [
            { label: "Post-operative diagnosis", text: "Gallstones without cholecystitis." },
            { label: "Procedure", text: "Laparoscopic cholecystectomy with intraoperative cholangiogram." },
            { label: "Description", text: "Four ports placed. Minor adhesions divided to expose the gallbladder. Cholangiogram showed no duct stones. Gallbladder removed, ports closed." },
          ],
          marks: [
            { phrase: "Laparoscopic cholecystectomy with intraoperative cholangiogram", kind: "code", code: "SYN-P1202", desc: "Laparoscopic removal of gallbladder with intraoperative bile duct imaging (synthetic identifier)", why: "There is one identifier for the combination. Do not report SYN-P1201 plus imaging separately." },
            { phrase: "Minor adhesions divided", kind: "skip", why: "Freeing minor adhesions to reach the organ is part of the operation (bundled)." },
            { phrase: "ports closed", kind: "skip", why: "Closure is always included." },
            { phrase: "Gallstones without cholecystitis", kind: "code", code: "K80.20", desc: "Calculus of gallbladder without cholecystitis without obstruction", why: "Use the post-operative diagnosis: what the surgeon actually found." },
          ],
        },
      },
      { title: "Read past the title", body: "The procedure title is a summary. The description can show a **conversion to open**, an extra procedure, or that a planned step was not done. Code what the description supports." },
    ],
    checks: [
      { prompt: "Wound closure at the end of an operation is…", choices: ["Included in the procedure", "Reported separately", "Reported with a modifier"], answer: 0, explanation: "Closure is part of the surgical package." },
      { prompt: "Laparoscopic cholecystectomy with cholangiogram, where one identifier covers both. You report…", choices: ["The combined identifier only", "Both identifiers", "The cholecystectomy only"], answer: 0, explanation: "Use the single identifier that describes the whole procedure." },
    ],
  },
  {
    slug: "modifiers", title: "Modifiers and laterality", minutes: 7,
    objectives: ["Explain what a modifier does", "Add the side to a procedure", "Use modifiers only when the documentation supports them"],
    cards: [
      { title: "What a modifier does", body: "A **modifier** is a two-character add-on that tells the payer something extra about a service: which side, that it was reduced, that a separate service happened on the same day, and so on. **RT** and **LT** are HCPCS Level II modifiers for right and left." },
      {
        title: "Try it: a knee replacement", body: "Tap each highlighted phrase.",
        chart: {
          title: "Operative note · fictional patient Omar Price (fictional), 69 y", setting: "Outpatient surgery",
          sections: [
            { label: "Post-operative diagnosis", text: "Primary osteoarthritis, right knee." },
            { label: "Procedure", text: "Right total knee arthroplasty." },
            { label: "Description", text: "Standard approach. Lateral retinacular release performed to balance the patella. Components cemented." },
          ],
          marks: [
            { phrase: "Right total knee arthroplasty", kind: "code", code: "SYN-P1401 + RT", desc: "Total knee replacement (synthetic identifier) with RT", why: "Procedure identifier plus RT for the right side." },
            { phrase: "Lateral retinacular release", kind: "skip", why: "On this platform's synthetic edit table, the release is bundled into the knee replacement when done in the same knee." },
            { phrase: "Primary osteoarthritis, right knee", kind: "code", code: "M17.11", desc: "Unilateral primary osteoarthritis, right knee", why: "Side matches the procedure." },
          ],
        },
      },
      { title: "Compliance first", body: "A modifier must describe what the documentation shows. **Never add a modifier only to get a claim paid** or to get round an edit. If the note does not support it, query the provider or leave it off.", tip: "Mismatched sides (RT procedure with a left-side diagnosis) are a common denial reason." },
    ],
    checks: [
      { prompt: "What does the RT modifier tell the payer?", choices: ["The right side was treated", "The service was repeated", "The patient is returning"], answer: 0, explanation: "RT = right side." },
      { prompt: "An edit stops two procedures being paid together, and the note does not show separate sites. You…", choices: ["Do not add a modifier to bypass it", "Add a modifier so it pays", "Bill them on different days"], answer: 0, explanation: "Modifiers are for what the documentation supports, never to bypass edits." },
    ],
  },
  {
    slug: "em-on-a-chart", title: "Choosing an E/M level on a chart", minutes: 9,
    objectives: ["Find problems, data and risk in a note", "Set the visit level from two of three elements"],
    cards: [
      {
        title: "Try it: a diabetes follow-up", body: "Tap each highlighted phrase to see which MDM element it supports.",
        chart: {
          title: "Office visit, established patient · fictional patient Nora Walsh (fictional), 58 y", setting: "Outpatient office",
          sections: [
            { label: "Chief complaint", text: "Follow-up of diabetes and blood pressure." },
            { label: "Results", text: "A1c reviewed: 8.4%, up from 7.1%." },
            { label: "Assessment and plan", text: "1. Type 2 diabetes, worsening: increase metformin to 1000 mg twice daily. 2. Hypertension, stable on amlodipine. Return in 3 months." },
          ],
          marks: [
            { phrase: "Type 2 diabetes, worsening", kind: "info", why: "Problems: a chronic illness that is getting worse counts as **moderate**." },
            { phrase: "Hypertension, stable", kind: "info", why: "A second stable chronic illness also supports moderate problems." },
            { phrase: "A1c reviewed", kind: "info", why: "Data: one test reviewed. That alone is **minimal or limited** data." },
            { phrase: "increase metformin", kind: "info", why: "Risk: prescription drug management is **moderate** risk." },
            { phrase: "Follow-up of diabetes and blood pressure", kind: "code", code: "SYN-EM-OFE4", desc: "Office visit, established patient, moderate MDM (synthetic identifier)", why: "Problems moderate + risk moderate = two of three at moderate. Data does not need to reach that level." },
          ],
        },
      },
      { title: "The diagnoses on the same visit", body: "The visit also gets diagnosis codes: **E11.9** type 2 diabetes without complications (no complication documented), **I10** hypertension, and **Z79.84** long-term oral diabetes drug.", tip: "A rising A1c does not, by itself, let you pick a 'with hyperglycaemia' code; the provider must document it." },
    ],
    checks: [
      { prompt: "Problems moderate, data minimal, risk moderate. MDM level?", choices: ["Moderate", "Low", "High"], answer: 0, explanation: "Two of three elements (problems and risk) meet moderate." },
      { prompt: "Prescription drug management is which level of risk?", choices: ["Moderate", "Low", "Minimal"], answer: 0, explanation: "Prescription drug management is moderate risk." },
    ],
  },
];

const vocab: Lesson[] = [
  {
    slug: "coding-terms", title: "Coding terms you must know", minutes: 8,
    objectives: ["Explain the everyday words of a coding job", "Use them correctly in an audit or interview"],
    cards: [
      { title: "Visits and records", body: "**Encounter**: one visit or contact with a provider.\n**DOS** date of service · **POS** place of service (office, hospital, home…).\n**Provider**: the doctor or other clinician who documents and is responsible for the care.\n**Query**: a compliant question to the provider when the note is unclear." },
      { title: "Diagnoses", body: "**First-listed diagnosis** (outpatient): the main reason for the visit.\n**Principal diagnosis** (inpatient): the condition found, after study, to be chiefly responsible for the admission.\n**Secondary diagnoses**: other conditions that affect care.\n**POA** present on admission: whether a condition existed when the patient was admitted." },
      { title: "Code book words", body: "**Billable** code: complete to the highest level, can be reported.\n**Category** (3 characters) and **subcategory**.\n**Excludes1 / Excludes2**, **code first**, **use additional code**: instructional notes.\n**NEC** not elsewhere classified · **NOS** not otherwise specified." },
      { title: "Payment and quality words", body: "**HCC** and **risk score** (risk adjustment) · **MEAT** evidence.\n**MDM** medical decision making (E/M levels).\n**Global period** and **bundling** (surgery).\n**Denial**: a claim the payer refuses. **Audit**: a check of coding accuracy." },
    ],
    checks: [
      { prompt: "The principal diagnosis is used for…", choices: ["Inpatient admissions", "Office visits", "Surgery only"], answer: 0, explanation: "Outpatient records use 'first-listed'; inpatient uses 'principal'." },
      { prompt: "NOS means…", choices: ["Not otherwise specified", "Not on schedule", "No other symptoms"], answer: 0, explanation: "NOS = the documentation does not give more detail." },
      { prompt: "A query is…", choices: ["A compliant question to the provider", "A claim denial", "A type of audit"], answer: 0, explanation: "Coders query providers when documentation is unclear, without leading them." },
      { prompt: "POA tells you…", choices: ["Whether a condition existed at admission", "The payer's address", "The place of service"], answer: 0, explanation: "Present on admission indicator." },
    ],
  },
  {
    slug: "note-abbreviations", title: "Abbreviations in doctors' notes", minutes: 6,
    objectives: ["Read common abbreviations quickly", "Know which ones signal uncertainty or history"],
    cards: [
      { title: "Note sections", body: "**CC** chief complaint · **HPI** history of present illness · **ROS** review of systems · **PMH** past medical history · **PSH** past surgical history · **A/P** assessment and plan." },
      { title: "Signals for coders", body: "**h/o** history of · **s/p** status post (after a procedure) · **r/o** rule out (uncertain) · **c/o** complains of · **w/** with · **w/o** without · **PRN** as needed · **BID / TID** twice / three times a day." },
      { title: "Common conditions", body: "**HTN** hypertension · **DM2 / T2DM** type 2 diabetes · **CKD** chronic kidney disease · **HF / CHF** heart failure · **CAD** coronary artery disease · **COPD** chronic obstructive pulmonary disease · **OA** osteoarthritis · **UTI** urinary tract infection · **SOB** shortness of breath.", tip: "Some abbreviations have two meanings. If you are not sure from the context, query; do not guess." },
    ],
    checks: [
      { prompt: "'s/p cholecystectomy' means…", choices: ["After gallbladder removal", "Suspected gallbladder problem", "Scheduled for surgery"], answer: 0, explanation: "s/p = status post, the procedure has been done." },
      { prompt: "'r/o pneumonia' in an office note is…", choices: ["Uncertain: not coded outpatient", "A confirmed diagnosis", "History"], answer: 0, explanation: "r/o = rule out, an uncertain diagnosis." },
      { prompt: "HTN stands for…", choices: ["Hypertension", "Heart transplant need", "Hyperthyroidism"], answer: 0, explanation: "HTN = hypertension." },
    ],
  },
];

const mock = (slug: string, title: string, intro: string, checks: Lesson["checks"]): Lesson => ({
  slug, title, minutes: 10, objectives: ["Answer interview-style questions under light time pressure"],
  cards: [{ title: "How this mock test works", body: `${intro}\nAnswer every question, then press **Check my answers** to see your score and the reason for each answer. You can retake it; your best score is kept.`, tip: "This is practice only. It is not a real interview and does not lead to a job offer." }],
  checks,
});

const interviewTests: Lesson[] = [
  mock("diagnosis-round", "Mock test: diagnosis coding round", "Typical technical questions on ICD-10-CM that coding employers ask.", [
    { prompt: "How many characters can an ICD-10-CM code have?", choices: ["3 to 7", "5 exactly", "3 to 5"], answer: 0, explanation: "ICD-10-CM codes have 3 to 7 characters." },
    { prompt: "What is the first character of an ICD-10-CM code?", choices: ["Always a letter", "Always a number", "Either"], answer: 0, explanation: "The first character is always a letter." },
    { prompt: "Which do you check after finding a code in the Alphabetic Index?", choices: ["The Tabular List", "The patient's insurance", "Nothing"], answer: 0, explanation: "Always verify in the Tabular List." },
    { prompt: "Outpatient: 'possible pneumonia, cough and fever'. You code…", choices: ["Cough and fever", "Pneumonia", "Pneumonia, cough and fever"], answer: 0, explanation: "Uncertain diagnoses are not coded outpatient." },
    { prompt: "Placeholder character used in ICD-10-CM?", choices: ["X", "Z", "0"], answer: 0, explanation: "X is the placeholder." },
    { prompt: "Type 2 diabetes with diabetic CKD stage 3a. Codes?", choices: ["E11.22 + N18.31", "E11.9 + N18.31", "E11.22 only"], answer: 0, explanation: "Combination code plus the stage." },
    { prompt: "An Excludes2 note means…", choices: ["Both codes may be reported if both conditions exist", "Never report together", "Report only one"], answer: 0, explanation: "Excludes2 = not included here, both may be coded." },
    { prompt: "Personal history of a cancer that was removed and is not being treated is coded with…", choices: ["A Z code", "The cancer code", "No code"], answer: 0, explanation: "History of a treated malignancy: Z85.- code." },
  ]),
  mock("risk-and-visits", "Mock test: HCC and E/M round", "Questions for risk adjustment and E/M coder roles.", [
    { prompt: "What does MEAT stand for?", choices: ["Monitor, Evaluate, Assess/Address, Treat", "Medicine, Exam, Assessment, Test", "Monitor, Examine, Admit, Treat"], answer: 0, explanation: "MEAT = Monitor, Evaluate, Assess/Address, Treat." },
    { prompt: "A condition only on the problem list, not addressed. HCC coding?", choices: ["Do not code it", "Code it", "Code it if chronic"], answer: 0, explanation: "No MEAT, no code." },
    { prompt: "Risk adjustment diagnoses must be captured…", choices: ["Every calendar year", "Once in a lifetime", "Every 5 years"], answer: 0, explanation: "Each year is assessed separately." },
    { prompt: "In an HCC hierarchy…", choices: ["Only the most severe condition in a family counts", "All count", "The first coded counts"], answer: 0, explanation: "Hierarchies keep the most severe." },
    { prompt: "How many of the three MDM elements set the E/M level?", choices: ["Two", "One", "All three"], answer: 0, explanation: "Two of three." },
    { prompt: "Decision about hospitalisation is which risk level?", choices: ["High", "Moderate", "Low"], answer: 0, explanation: "High risk." },
    { prompt: "Two or more stable chronic illnesses are which problem level?", choices: ["Moderate", "Low", "Minimal"], answer: 0, explanation: "Moderate." },
    { prompt: "Hypertension with heart failure: hypertension code?", choices: ["I11.0", "I10", "I12.9"], answer: 0, explanation: "Hypertensive heart disease with heart failure: I11.0, plus the I50.- type." },
  ]),
  mock("procedures-and-chart", "Mock test: procedures and chart scenarios", "Questions on procedure concepts, compliance and reading charts.", [
    { prompt: "Which code set is owned by the American Medical Association?", choices: ["CPT", "ICD-10-CM", "HCPCS Level II"], answer: 0, explanation: "CPT is owned by the AMA." },
    { prompt: "Laparoscopic procedure converted to open. Report…", choices: ["The open procedure", "Both", "The laparoscopic one"], answer: 0, explanation: "Report the open procedure only." },
    { prompt: "Which diagnosis do you use for surgery coding?", choices: ["The post-operative diagnosis", "The pre-operative diagnosis", "The referral diagnosis"], answer: 0, explanation: "Post-operative findings are the most accurate." },
    { prompt: "An edit blocks payment, and documentation does not support a separate service. You…", choices: ["Leave the modifier off", "Add a modifier to get paid", "Change the diagnosis"], answer: 0, explanation: "Never use a modifier only to bypass an edit." },
    { prompt: "The note conflicts with itself about the side of surgery. You…", choices: ["Query the provider", "Pick the more likely side", "Code both sides"], answer: 0, explanation: "Unclear documentation: query." },
    { prompt: "A coder's productivity target is met but accuracy is 85% against a 95% target. The priority is…", choices: ["Improve accuracy first", "Code faster", "Nothing, target met"], answer: 0, explanation: "Accuracy comes first; speed follows." },
    { prompt: "Which of these must never be in a training chart?", choices: ["Real patient information", "Fictional names", "Synthetic IDs"], answer: 0, explanation: "Real patient data is protected health information." },
    { prompt: "ICD-10-PCS is used for…", choices: ["Inpatient hospital procedures", "Physician office visits", "Supplies"], answer: 0, explanation: "ICD-10-PCS is inpatient procedures." },
  ]),
];

export const CONCEPT_UNITS: Unit[] = [
  { key: "icdchart", course: "icd10cm", title: "ICD-10-CM on a chart", color: "#2348C7", icon: "FileSearch", blurb: "Read fictional notes and see exactly which phrases become codes, and which do not.", lessons: icdChart },
  { key: "cpt", course: "cpt-concepts", title: "Procedure and CPT concepts on a chart", color: "#E0663F", icon: "ClipboardList", blurb: "How procedure codes work, the surgical package, modifiers and E/M levels, shown on operative and office notes. Uses synthetic IDs.", lessons: cptChart },
  { key: "vocab", course: "medical-abbreviations", title: "Coding terminology", color: "#0E8A7E", icon: "BookA", blurb: "The words and abbreviations used every day in coding jobs. Pair with the glossary and flashcards.", lessons: vocab },
];

export const INTERVIEW_UNIT: Unit = { key: "interview", course: "career-readiness", title: "Mock interview tests", color: "#8E4EC6", icon: "MessagesSquare", blurb: "Timed-style practice tests for coding job interviews.", lessons: interviewTests };
