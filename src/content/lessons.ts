/* Learning path content. Original educational text written for this platform; it summarises general coding concepts
 * and is not a copy of any official manual or course. Official guidelines and code books remain the authority. */
import { SYSTEMS } from "./anatomy";
import { CONCEPT_UNITS, INTERVIEW_UNIT, type ChartSample } from "./concepts";

export interface Card { title: string; body: string; diagram?: string; tip?: string; chart?: ChartSample }
export interface Check { prompt: string; choices: string[]; answer: number; explanation: string }
export interface Lesson { slug: string; title: string; minutes: number; objectives: string[]; cards: Card[]; checks: Check[] }
export interface Unit { key: string; course: string; title: string; blurb: string; color: string; icon: string; lessons: Lesson[]; area?: "learn" | "interview" }

/* Body-system lessons are built from the anatomy content so the diagrams and quiz always match. */
const systemLessons: Lesson[] = SYSTEMS.map((s, i) => {
  const other = SYSTEMS[(i + 3) % SYSTEMS.length];
  const p0 = s.parts[0], p1 = s.parts[Math.min(3, s.parts.length - 1)];
  return {
    slug: s.key, title: s.name, minutes: 8,
    objectives: [`Name the main parts of the ${s.organ.toLowerCase()}`, "Recognise the word parts used in notes", `Know where these conditions sit in ICD-10-CM (${s.chapter.range})`],
    cards: [
      { title: "How it works", body: s.summary, diagram: s.key, tip: "Tap each numbered part on the diagram to read what it does." },
      { title: "Word parts you will see in notes", body: s.wordParts.map((w) => `**${w.part}** = ${w.meaning}. Example: ${w.example}.`).join("\n") },
      { title: "Conditions coders meet most", body: s.conditions.map((c) => `**${c.name}**: ${c.plain} *Coder note:* ${c.coderNote}`).join("\n") },
      { title: "Where it lives in ICD-10-CM", body: `Most diseases of this system are in chapter **${s.chapter.range}: ${s.chapter.title}**. Always start in the Alphabetic Index, then confirm the code in the Tabular List.` },
    ],
    checks: [
      { prompt: `What does the ${p0.name.toLowerCase()} do?`, choices: [p0.what, s.parts[1].what, other.parts[0].what].sort(), answer: -1, explanation: p0.what },
      { prompt: `The word part "${s.wordParts[0].part}" means…`, choices: [s.wordParts[0].meaning, other.wordParts[0].meaning, other.wordParts[1].meaning], answer: 0, explanation: `${s.wordParts[0].part} = ${s.wordParts[0].meaning} (${s.wordParts[0].example}).` },
      { prompt: `Which ICD-10-CM range covers most ${s.name.toLowerCase()} diseases?`, choices: [s.chapter.range, other.chapter.range, "R00–R99"], answer: 0, explanation: `${s.chapter.range}: ${s.chapter.title}.` },
      { prompt: `Which of these is part of the ${s.name.toLowerCase()}?`, choices: [p1.name, other.parts[1].name, other.parts[2].name], answer: 0, explanation: `${p1.name}: ${p1.what}` },
    ].map((c) => (c.answer === -1 ? { ...c, answer: c.choices.indexOf(p0.what) } : c)),
  };
});

const CORE_UNITS: Unit[] = [
  {
    key: "systems", course: "anatomy-physiology", title: "Body systems", color: "#E5484D", icon: "HeartPulse",
    blurb: "See each system as a clickable diagram, learn its parts and the conditions coders meet.",
    lessons: systemLessons,
  },
  {
    key: "terms", course: "medical-terminology", title: "Medical words", color: "#8E4EC6", icon: "Puzzle",
    blurb: "Break any medical word into prefix, root and suffix.",
    lessons: [
      {
        slug: "word-building", title: "Building medical words", minutes: 6,
        objectives: ["Split a term into prefix, root and suffix", "Guess the meaning of a new word"],
        cards: [
          { title: "Three building blocks", body: "Most medical words are made of a **prefix** (start), a **root** (main meaning) and a **suffix** (end).\n**peri** + **card** + **itis** = inflammation around the heart.\nA linking vowel, usually **o**, joins parts that would be hard to say: gastr**o**enter**o**logy." },
          { title: "Suffixes that change everything", body: "**-itis** inflammation · **-ectomy** removal · **-otomy** cutting into · **-ostomy** making an opening · **-plasty** repair · **-scopy** looking inside · **-algia** pain · **-megaly** enlargement.", tip: "Appendectomy (removed) and appendicitis (inflamed) are coded completely differently." },
          { title: "Prefixes for position and amount", body: "**hyper-** above · **hypo-** below · **brady-** slow · **tachy-** fast · **peri-** around · **sub-** under · **bi-** two · **hemi-** half · **poly-** many." },
        ],
        checks: [
          { prompt: "Cholecystectomy means…", choices: ["Removal of the gallbladder", "Inflammation of the gallbladder", "Looking inside the gallbladder"], answer: 0, explanation: "chole (bile) + cyst (sac) + -ectomy (removal)." },
          { prompt: "Which suffix means 'surgical repair'?", choices: ["-plasty", "-ostomy", "-algia"], answer: 0, explanation: "-plasty = repair, as in arthroplasty." },
          { prompt: "Bradycardia means…", choices: ["Slow heart rate", "Fast heart rate", "Enlarged heart"], answer: 0, explanation: "brady- = slow." },
        ],
      },
    ],
  },
  {
    key: "icd", course: "icd10cm", title: "ICD-10-CM basics", color: "#2348C7", icon: "Binary",
    blurb: "How diagnosis codes are built and how to find the right one.",
    lessons: [
      {
        slug: "code-structure", title: "Anatomy of a diagnosis code", minutes: 7,
        objectives: ["Read the parts of an ICD-10-CM code", "Know when a code is complete (billable)"],
        cards: [
          { title: "3 to 7 characters", body: "Every code starts with a **letter**, then numbers (and sometimes letters). The first three characters are the **category**. More characters add detail: cause, site, severity, side.\nExample: **E11** type 2 diabetes → **E11.2** with kidney complications → **E11.22** with diabetic chronic kidney disease.", diagram: "code-structure" },
          { title: "Only complete codes are reported", body: "A code is reportable only at its **highest level of detail**. E11.2 is a heading; E11.22 is complete.\nSome injury codes need a **7th character** (A initial, D subsequent, S sequela). If a code is shorter than 6 characters but needs a 7th, the placeholder **X** fills the gap." },
          { title: "Laterality", body: "Many codes say which side: right, left or bilateral. When both sides are affected and a bilateral code exists, use it." },
        ],
        checks: [
          { prompt: "Can you report E11.2 on its own?", choices: ["No, it is not the most detailed level", "Yes, it is a valid category", "Only for inpatient records"], answer: 0, explanation: "E11.2 has more detailed codes below it (such as E11.22), so it is not complete." },
          { prompt: "The 7th character A on an injury code means…", choices: ["Initial encounter (active treatment)", "Accident", "Acute"], answer: 0, explanation: "A = initial encounter, D = subsequent, S = sequela." },
          { prompt: "What fills empty positions before a required 7th character?", choices: ["X", "0", "Z"], answer: 0, explanation: "The placeholder X." },
        ],
      },
      {
        slug: "index-tabular", title: "Index first, tabular always", minutes: 6,
        objectives: ["Use the Alphabetic Index to find a code", "Confirm it in the Tabular List and read its notes"],
        cards: [
          { title: "Two books, one process", body: "1. Find the **main term** (the condition, not the body part) in the **Alphabetic Index**.\n2. Follow sub-terms to a code.\n3. **Always** check that code in the **Tabular List**, where the instructions live.", tip: "Never code straight from the Index: the Tabular notes can change the answer." },
          { title: "Notes that matter", body: "**Excludes1**: never together (the two conditions cannot coexist in this coding sense).\n**Excludes2**: not included here, but both can be coded if both exist.\n**Use additional code**: add a second code for more detail.\n**Code first**: another code must be sequenced before this one." },
          { title: "Combination codes", body: "One code can describe two conditions together, like diabetes **with** kidney disease. ICD-10-CM presumes certain links (for example diabetes with CKD, hypertension with CKD) unless the provider says they are unrelated." },
        ],
        checks: [
          { prompt: "Where do you look up 'pneumonia' first?", choices: ["Alphabetic Index, main term 'Pneumonia'", "Tabular List, chapter J", "Index under 'Lung'"], answer: 0, explanation: "Look up the condition (main term) in the Index, then verify in the Tabular." },
          { prompt: "An Excludes2 note means…", choices: ["Both codes may be reported if both conditions exist", "Never report both", "Report only the second code"], answer: 0, explanation: "Excludes2 = not included here; both may be coded together." },
          { prompt: "A 'use additional code' note tells you to…", choices: ["Add another code for more detail", "Replace this code", "Sequence this code second"], answer: 0, explanation: "It asks for an extra code, such as the CKD stage." },
        ],
      },
      {
        slug: "outpatient-rules", title: "Outpatient rules that trip people up", minutes: 6,
        objectives: ["Handle uncertain diagnoses in outpatient records", "Know when to code symptoms"],
        cards: [
          { title: "Do not code 'probable' outpatient", body: "In office, clinic and ED records, do **not** code diagnoses written as probable, suspected, rule out or likely. Code the signs and symptoms instead.\nInpatient records follow a different rule for uncertain diagnoses at discharge." },
          { title: "Symptoms", body: "Code a symptom when no definite diagnosis has been made. Do not code a symptom that is routinely part of a confirmed diagnosis (such as fever with confirmed pneumonia)." },
          { title: "History versus current", body: "A condition that is gone and not being treated is history (often a **Z** code). A chronic condition that is being managed is current." },
        ],
        checks: [
          { prompt: "ED note: 'chest pain, rule out heart attack'. What do you code?", choices: ["The chest pain", "Heart attack", "Both"], answer: 0, explanation: "Outpatient: do not code rule-out diagnoses; code the symptom." },
          { prompt: "Prostate cancer removed 8 years ago, no treatment now. This is…", choices: ["Personal history (Z85.46)", "Active prostate cancer", "Not coded"], answer: 0, explanation: "Treated and gone, no current treatment: personal history code." },
        ],
      },
    ],
  },
  {
    key: "hcc", course: "hcc-risk-adjustment", title: "HCC risk adjustment", color: "#0B7A5A", icon: "Activity",
    blurb: "Find chronic conditions with MEAT support and understand why they matter.",
    lessons: [
      {
        slug: "what-is-risk-adjustment", title: "What risk adjustment is", minutes: 6,
        objectives: ["Explain risk adjustment in one sentence", "Know why every chronic condition must be documented every year"],
        cards: [
          { title: "Paying for sicker patients", body: "Medicare Advantage plans are paid more for members with more serious chronic conditions. Diagnoses are grouped into **Hierarchical Condition Categories (HCCs)**, and each HCC adds to a **risk score**.", tip: "Risk scores shown on this platform are educational simulations." },
          { title: "Every calendar year", body: "Risk adjustment looks at each calendar year separately. A condition documented last year but not this year does not count this year, so chronic conditions must be assessed at least once a year." },
          { title: "Hierarchies", body: "Within a disease family, only the **most severe** HCC counts. Diabetes with complications outranks diabetes without complications, so coding the right level of detail matters." },
        ],
        checks: [
          { prompt: "A condition documented in 2025 only counts for…", choices: ["The 2025 risk year", "Every year after", "Both 2025 and 2026"], answer: 0, explanation: "Risk adjustment resets each calendar year." },
          { prompt: "In a hierarchy, which HCC counts?", choices: ["The most severe one", "All of them", "The first one coded"], answer: 0, explanation: "Hierarchies keep only the most severe condition in a family." },
        ],
      },
      {
        slug: "meat", title: "MEAT: proving a condition", minutes: 8,
        objectives: ["Find MEAT evidence in a note", "Decide whether a condition can be coded"],
        cards: [
          { title: "M · E · A · T", body: "A chronic condition is supported when the note shows at least one of:\n**M**onitor: symptoms, progress, signs\n**E**valuate: test results, exam findings\n**A**ssess/Address: discussion, counselling, status\n**T**reat: medication, referral, procedure", diagram: "meat" },
          { title: "Example", body: "'CKD stage 3b, stable: repeat renal panel in 3 months' shows **Assess** (stable) and **Treat/Monitor** (repeat labs). Codeable.\n'Problem list: CKD' with nothing else: **not** codeable." },
          { title: "Things that are never enough", body: "A problem list alone · a past history entry · a diagnosis only in a test order · a condition written only by a non-provider." },
        ],
        checks: [
          { prompt: "'COPD, stable: continue tiotropium.' Which MEAT elements are present?", choices: ["Assess and Treat", "Monitor only", "None"], answer: 0, explanation: "'Stable' is an assessment; 'continue tiotropium' is treatment." },
          { prompt: "The only mention of depression is on the problem list. Do you code it?", choices: ["No", "Yes", "Only if the patient is over 65"], answer: 0, explanation: "No MEAT, no code." },
        ],
      },
      {
        slug: "combinations", title: "Diabetes, hypertension, kidneys and heart", minutes: 9,
        objectives: ["Apply the presumed links between diabetes, hypertension, CKD and heart failure"],
        cards: [
          { title: "Diabetes + CKD", body: "Diabetes 'with' CKD is presumed linked: **E11.22** plus the **CKD stage** (N18.31, N18.32, N18.4…).", diagram: "urinary" },
          { title: "Hypertension + CKD or heart failure", body: "Hypertension + CKD → **I12.9** (stage 1–4) plus the stage, never I10.\nHypertension + heart failure → **I11.0** plus the heart-failure type (I50.-).\nAll three → **I13.0** plus heart failure type and CKD stage.", diagram: "cardiovascular" },
          { title: "Medication Z codes", body: "Long-term insulin → **Z79.4**. Oral diabetes drug → **Z79.84**. Both → report both." },
        ],
        checks: [
          { prompt: "Hypertension and CKD stage 3b. Which pair?", choices: ["I12.9 + N18.32", "I10 + N18.32", "I13.0 + N18.32"], answer: 0, explanation: "Hypertension with CKD is presumed linked: I12.9 with the stage." },
          { prompt: "Hypertension, chronic systolic heart failure and CKD stage 4. The hypertension code is…", choices: ["I13.0", "I11.0", "I12.9"], answer: 0, explanation: "Heart failure and CKD together with hypertension: I13.0." },
          { prompt: "Patient on insulin and metformin. Which Z codes?", choices: ["Z79.4 and Z79.84", "Z79.4 only", "Z79.84 only"], answer: 0, explanation: "Report both drug-use codes." },
        ],
      },
    ],
  },
  {
    key: "em", course: "em-coding", title: "E/M visit levels", color: "#D4A72C", icon: "Stethoscope",
    blurb: "Choose office and ED visit levels from medical decision making.",
    lessons: [
      {
        slug: "mdm", title: "Medical decision making", minutes: 9,
        objectives: ["Name the three MDM elements", "Apply the two-of-three rule"],
        cards: [
          { title: "Three elements", body: "**Problems** addressed · **Data** reviewed or ordered · **Risk** of the management.\nThe level is set by **two of the three** elements.", diagram: "mdm" },
          { title: "Problems", body: "Minimal: one self-limited problem (a cold).\nLow: an acute uncomplicated illness or injury, or one stable chronic illness.\nModerate: a chronic illness getting worse, two or more stable chronic illnesses, or an undiagnosed new problem with uncertain prognosis.\nHigh: a severe exacerbation, or an acute illness posing a threat to life or bodily function." },
          { title: "Data and risk", body: "**Data** counts unique tests ordered or reviewed, external notes, independent historians and independent interpretation.\n**Risk**: over-the-counter drugs are low; **prescription drug management** is moderate; a **decision about hospitalisation** is high." },
        ],
        checks: [
          { prompt: "Problems low, data minimal, risk moderate (prescription). MDM is…", choices: ["Low", "Moderate", "Straightforward"], answer: 0, explanation: "Two of three must meet a level: problems low and risk moderate meet low; only one is moderate." },
          { prompt: "A decision to admit the patient is what level of risk?", choices: ["High", "Moderate", "Low"], answer: 0, explanation: "Decision regarding hospitalisation is high risk." },
        ],
      },
    ],
  },
  {
    key: "surgery", course: "surgery-coding", title: "Surgery coding", color: "#7C8597", icon: "Scissors",
    blurb: "Read an operative note and pick the right procedure, side and diagnosis.",
    lessons: [
      {
        slug: "op-note", title: "Reading an operative note", minutes: 8,
        objectives: ["Find what was really done", "Pick the diagnosis from post-operative findings"],
        cards: [
          { title: "Read the whole note", body: "The **Procedure** line is a summary. The **Description** tells you what was actually done: approach, extra steps, conversions. Code from the description." },
          { title: "Approach and conversion", body: "Laparoscopic and open procedures have different identifiers. If a laparoscopic operation is **converted to open**, report only the open procedure.", diagram: "digestive" },
          { title: "Bundling and side", body: "Some steps are part of the main operation and are not reported separately (on this platform, a synthetic edit table shows which). Add **RT** or **LT** for the operated side; the diagnosis must agree.", diagram: "musculoskeletal" },
        ],
        checks: [
          { prompt: "Laparoscopic cholecystectomy converted to open. Report…", choices: ["The open procedure only", "Both", "The laparoscopic procedure only"], answer: 0, explanation: "Converted procedures are reported as the open procedure." },
          { prompt: "Pre-op 'rule out bile duct stone', post-op 'gallstones, no bile duct stones'. Diagnosis?", choices: ["Gallstones without cholecystitis", "Bile duct stone", "Both"], answer: 0, explanation: "Use the confirmed post-operative diagnosis." },
        ],
      },
    ],
  },
];

/* Order on the Learn page: basics first, then coding on charts, then specialties, then terminology. */
const order = ["systems", "terms", "icd", "icdchart", "cpt", "hcc", "em", "surgery", "vocab"];
export const UNITS: Unit[] = [...[...CORE_UNITS, ...CONCEPT_UNITS].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)), { ...INTERVIEW_UNIT, area: "interview" }];
export const LEARN_UNITS = UNITS.filter((u) => u.area !== "interview");

export function findLesson(unitKey: string, slug: string) {
  const u = UNITS.find((x) => x.key === unitKey);
  const l = u?.lessons.find((x) => x.slug === slug);
  return u && l ? { unit: u, lesson: l } : null;
}
export const lessonKey = (u: string, l: string) => `${u}--${l}`;
