/* Original MedCodeIQ catalogue content. All client names are fictional.
 * No CPT descriptors, AMA text or proprietary content is reproduced here. */

export const ERROR_CATEGORIES = [
  { key: "incorrect_diagnosis", label: "Incorrect diagnosis", severity: "major" },
  { key: "incorrect_procedure", label: "Incorrect procedure", severity: "major" },
  { key: "missing_diagnosis", label: "Missing diagnosis", severity: "major" },
  { key: "unsupported_diagnosis", label: "Unsupported diagnosis", severity: "critical" },
  { key: "incorrect_modifier", label: "Incorrect modifier", severity: "major" },
  { key: "incorrect_sequencing", label: "Incorrect sequencing", severity: "minor" },
  { key: "incorrect_specificity", label: "Incorrect specificity", severity: "minor" },
  { key: "incorrect_laterality", label: "Incorrect laterality", severity: "major" },
  { key: "overcoding", label: "Overcoding", severity: "critical" },
  { key: "undercoding", label: "Undercoding", severity: "major" },
  { key: "documentation_deficiency", label: "Documentation deficiency", severity: "minor" },
  { key: "compliance_error", label: "Compliance error", severity: "critical" },
] as const;

/** Prices are intentionally null until the business sets them. */
export const PLANS = [
  { key: "free_demo", name: "Free Demo", trialDays: 0, seatBased: false, entitlements: ["learning.basic", "cases.beginner_sample"], limits: { cases_per_month: 5 } },
  { key: "student", name: "Student", trialDays: 7, seatBased: false, entitlements: ["learning.all", "cases.beginner", "assessments.basic", "encoder.basic"], limits: { cases_per_month: 60 } },
  { key: "professional", name: "Professional", trialDays: 7, seatBased: false, entitlements: ["learning.all", "cases.all", "encoder.full", "assessments.all", "analytics.self"], limits: {} },
  { key: "internship", name: "Virtual Internship", trialDays: 0, seatBased: false, entitlements: ["learning.all", "cases.all", "encoder.full", "assessments.all", "internship.enrol", "certificates.internship"], limits: {} },
  { key: "institutional", name: "Institutional", trialDays: 14, seatBased: true, entitlements: ["learning.all", "cases.all", "encoder.full", "assessments.all", "internship.enrol", "batches.manage", "analytics.institution"], limits: {} },
  { key: "corporate", name: "Corporate", trialDays: 14, seatBased: true, entitlements: ["learning.all", "cases.all", "encoder.full", "assessments.all", "audit.workflow", "analytics.institution", "projects.custom"], limits: {} },
] as const;

export const CODE_SYSTEMS = [
  { key: "ICD10CM", name: "ICD-10-CM", steward: "CDC National Center for Health Statistics / CMS", licenceModel: "public_domain", notes: "Annual fiscal-year release effective 1 October, with possible 1 April updates." },
  { key: "ICD10PCS", name: "ICD-10-PCS", steward: "CMS", licenceModel: "public_domain", notes: "Inpatient procedure coding; annual fiscal-year release with possible April updates." },
  { key: "HCPCS", name: "HCPCS Level II", steward: "CMS", licenceModel: "public_domain", notes: "Quarterly alpha-numeric HCPCS file." },
  { key: "CMS_HCC", name: "CMS-HCC Risk Adjustment Model", steward: "CMS", licenceModel: "public_domain", notes: "Model mappings, hierarchies and coefficients by payment year." },
  { key: "NCCI_PTP", name: "NCCI Procedure-to-Procedure edits", steward: "CMS", licenceModel: "public_domain", notes: "Quarterly; practitioner and outpatient hospital tables. Edit pairs reference CPT codes, so loading them requires CPT licensing review." },
  { key: "NCCI_MUE", name: "NCCI Medically Unlikely Edits", steward: "CMS", licenceModel: "public_domain", notes: "Quarterly unit-of-service limits." },
  { key: "CPT", name: "CPT (Current Procedural Terminology)", steward: "American Medical Association", licenceModel: "licence_required", notes: "Not stored until an AMA licence is recorded. Database constraint blocks unlicensed CPT releases." },
  { key: "SYNTH_CPT", name: "Synthetic procedure identifiers (demo)", steward: "Platform (synthetic)", licenceModel: "synthetic", notes: "Clearly labelled placeholder identifiers (format SYN-Pxxxx) used for training until licensed CPT data is available. Not real CPT codes." },
] as const;

export interface ReleaseRow {
  system: string; version: string; source: string; url: string | null;
  published?: string; effective: string; expires?: string;
  validation: "pending" | "validated" | "rejected";
  licence: "public_domain" | "licensed" | "unlicensed" | "synthetic_demo";
  demoSubset: boolean; notes: string;
}

/** Registry rows describe official releases. record_count stays 0 until Phase 3 imports the files. */
export const RELEASE_REGISTRY: ReleaseRow[] = [
  { system: "ICD10CM", version: "FY2027", source: "CMS / CDC NCHS ICD-10-CM files", url: "https://www.cms.gov/medicare/coding-billing/icd-10-codes", effective: "2026-10-01", expires: "2027-04-01", validation: "pending", licence: "public_domain", demoSubset: false, notes: "Registered, not yet imported (Phase 3). April 2027 update listed separately by CMS." },
  { system: "ICD10CM", version: "FY2026", source: "CMS / CDC NCHS ICD-10-CM files", url: "https://www.cms.gov/medicare/coding-billing/icd-10-codes", effective: "2025-10-01", expires: "2026-10-01", validation: "pending", licence: "public_domain", demoSubset: false, notes: "Registered, not yet imported (Phase 3). Needed for encounters dated before 1 Oct 2026." },
  { system: "ICD10PCS", version: "FY2027", source: "CMS ICD-10-PCS files", url: "https://www.cms.gov/medicare/coding-billing/icd-10-codes", effective: "2026-10-01", expires: "2027-04-01", validation: "pending", licence: "public_domain", demoSubset: false, notes: "Registered, not yet imported (Phase 3)." },
  { system: "CMS_HCC", version: "V28 (2024 CMS-HCC model), PY2026", source: "CMS Risk Adjustment model software and mappings", url: "https://www.cms.gov/files/document/cy-2026-risk-adjustment-implementation-memo-g.pdf", effective: "2026-01-01", expires: "2027-01-01", validation: "pending", licence: "public_domain", demoSubset: false, notes: "CY2026 MA (non-PACE) uses the 2024 CMS-HCC model at 100%. Mappings and coefficients not yet imported (Phase 4)." },
  { system: "SYNTH_CPT", version: "Synthetic demo set v1", source: "Platform synthetic identifiers", url: null, effective: "2026-01-01", validation: "validated", licence: "synthetic_demo", demoSubset: true, notes: "Placeholder identifiers only. Not CPT codes and not usable for billing." },
];

export const COURSE_TRACKS = [
  { slug: "anatomy-physiology", title: "Human Anatomy and Physiology", track: "anatomy", level: "beginner", summary: "Body systems, structures and functions as they relate to coding." },
  { slug: "medical-terminology", title: "Medical Terminology", track: "terminology", level: "beginner", summary: "Word roots, prefixes, suffixes and building clinical terms." },
  { slug: "medical-abbreviations", title: "Medical Abbreviations", track: "terminology", level: "beginner", summary: "Common documentation abbreviations and safe interpretation." },
  { slug: "pathophysiology", title: "Pathophysiology", track: "clinical", level: "intermediate", summary: "Disease processes behind common coded conditions." },
  { slug: "pharmacology-intro", title: "Introduction to Pharmacology", track: "clinical", level: "beginner", summary: "Drug classes and linking medications to documented conditions." },
  { slug: "healthcare-documentation", title: "Healthcare Documentation", track: "documentation", level: "beginner", summary: "Note types, structure and what coders can rely on." },
  { slug: "us-healthcare-system", title: "US Healthcare System", track: "rcm", level: "beginner", summary: "Payers, settings, Medicare and Medicaid, and the role of coding." },
  { slug: "revenue-cycle", title: "Revenue Cycle Management", track: "rcm", level: "intermediate", summary: "From registration to payment posting; where coding fits." },
  { slug: "billing-fundamentals", title: "Medical Billing Fundamentals", track: "rcm", level: "beginner", summary: "Claim forms, place of service and claim lifecycle." },
  { slug: "icd10cm", title: "ICD-10-CM Diagnosis Coding", track: "icd10cm", level: "intermediate", summary: "Index, tabular, conventions and official guidelines." },
  { slug: "icd10pcs", title: "ICD-10-PCS Procedure Coding", track: "icd10pcs", level: "advanced", summary: "Seven-character structure, root operations and approaches." },
  { slug: "cpt-concepts", title: "CPT Concepts (licence-aware)", track: "cpt", level: "intermediate", summary: "Section structure and coding logic taught with synthetic identifiers." },
  { slug: "hcpcs-level-ii", title: "HCPCS Level II", track: "hcpcs", level: "intermediate", summary: "Supplies, drugs, DME and HCPCS modifiers." },
  { slug: "hcc-risk-adjustment", title: "HCC Risk Adjustment", track: "hcc", level: "advanced", summary: "CMS-HCC models, MEAT, hierarchies and RAF simulation." },
  { slug: "em-coding", title: "Evaluation and Management Coding", track: "em", level: "intermediate", summary: "MDM elements and time-based leveling by setting." },
  { slug: "surgery-coding", title: "Surgery Coding", track: "surgery", level: "advanced", summary: "Operative report abstraction, bundling, modifiers and global periods." },
  { slug: "coding-compliance", title: "Medical Coding Compliance", track: "compliance", level: "intermediate", summary: "Fraud, abuse, query ethics and compliant coding behaviour." },
  { slug: "quality-auditing", title: "Quality Auditing", track: "audit", level: "advanced", summary: "Audit sampling, error classification and accuracy methods." },
  { slug: "denial-management", title: "Denial Management", track: "denials", level: "advanced", summary: "Denial reasons, root cause and appeal preparation." },
  { slug: "cdi", title: "Clinical Documentation Integrity", track: "cdi", level: "advanced", summary: "Documentation gaps and compliant provider query practice." },
  { slug: "career-readiness", title: "Career Readiness and Interview Practice", track: "career", level: "intermediate", summary: "Mock interview tests and a question bank for coding job interviews. Practice only." },
] as const;

interface ProjectTemplate {
  code: string; name: string; client: string; specialty: string; kind: string; description: string; scope: string;
  status: "draft" | "active"; productivity: number | null; quality: number | null; tatHours: number | null;
  documents: { type: "guideline" | "sop" | "training"; title: string; body: string }[];
}

const expansion = (code: string, name: string, kind: string, specialty: string, client: string): ProjectTemplate => ({
  code, name, client, specialty, kind,
  description: `${name} coding project. Configuration and fictional cases are scheduled for a later phase.`,
  scope: "To be configured by an administrator before activation.",
  status: "draft", productivity: null, quality: null, tatHours: null, documents: [],
});

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    code: "PRJ-HCC-01", name: "HCC Risk Adjustment", client: "Cedarvale Health Partners (fictional)", specialty: "Risk adjustment",
    kind: "hcc", status: "active", productivity: 18, quality: 95, tatHours: 48,
    description: "Retrospective review of fictional outpatient encounters to identify supported chronic conditions and simulate CMS-HCC risk scores.",
    scope: "Abstract every ICD-10-CM diagnosis supported by MEAT evidence in face-to-face encounters; flag unsupported and missed conditions; raise compliant queries for conflicting documentation. Risk scores are educational simulations.",
    documents: [
      { type: "sop", title: "SOP: HCC chart review", body: "1. Confirm the encounter is face-to-face with an acceptable provider type and has a signature.\n2. Read the full note before coding.\n3. For each condition, record evidence for at least one MEAT element (Monitor, Evaluate, Assess/Address, Treat).\n4. Code to the highest supported specificity using the ICD-10-CM release in effect on the date of service.\n5. Do not code conditions documented only in the problem list or history without current-encounter support.\n6. Raise a provider query rather than assume when documentation conflicts.\n7. Risk scores shown on this platform are educational simulations." },
      { type: "guideline", title: "Project rules: model year", body: "Use the CMS-HCC model configured on the project (default: 2024 CMS-HCC model, V28, for payment year 2026). Apply hierarchies before summing coefficients and include demographic and interaction terms for the selected segment." },
    ],
  },
  {
    code: "PRJ-EM-01", name: "Evaluation and Management", client: "Riverbend Physician Group (fictional)", specialty: "Multi-specialty professional",
    kind: "em", status: "active", productivity: 40, quality: 95, tatHours: 24,
    description: "Level-of-service assignment for fictional office, hospital, emergency department, telehealth and nursing facility encounters.",
    scope: "Determine encounter category and patient status, then level the service by medical decision making or, where the setting permits, total time on the date of the encounter. Identify over- and under-coding. Procedure identifiers are synthetic until licensed CPT data is available.",
    documents: [
      { type: "sop", title: "SOP: E/M leveling", body: "1. Identify setting and new vs established status.\n2. Score the three MDM elements: problems addressed, data reviewed and analysed, and risk of patient management. Two of three elements determine the level.\n3. If time is documented and the setting allows time-based selection, compare the time-based level with the MDM level.\n4. Apply the rules in effect on the date of service. Do not use history/examination scoring for services where current rules no longer use it.\n5. Record your evidence for each element in the MDM worksheet." },
    ],
  },
  {
    code: "PRJ-SURG-01", name: "Surgery Coding", client: "Summit Ridge Surgical Center (fictional)", specialty: "Multi-specialty surgery",
    kind: "surgery", status: "active", productivity: 12, quality: 95, tatHours: 48,
    description: "Abstraction of fictional operative reports across ten surgical specialties.",
    scope: "Identify procedures performed, anatomical site, laterality and approach; sequence primary and secondary procedures; review NCCI PTP and MUE edits and global surgery concepts. Modifiers are applied only when documentation supports them, never to increase reimbursement.",
    documents: [
      { type: "sop", title: "SOP: Operative report abstraction", body: "1. Read the full operative report, not just the header.\n2. List each distinct procedure with site, laterality and approach.\n3. Check bundling (NCCI PTP) and unit limits (MUE) using the edit release in effect on the date of service.\n4. Apply a modifier only when the documentation establishes a separate site, session or service.\n5. Code diagnoses from the post-operative findings and pathology when available." },
    ],
  },
  expansion("PRJ-ED-01", "Emergency Department", "ed", "Emergency medicine", "Lakeshore Emergency Physicians (fictional)"),
  expansion("PRJ-IP-01", "Inpatient Coding", "inpatient", "Inpatient facility", "Northfield Regional Hospital (fictional)"),
  expansion("PRJ-OP-01", "Outpatient Coding", "outpatient", "Outpatient facility", "Brookhaven Ambulatory Centre (fictional)"),
  expansion("PRJ-RAD-01", "Radiology", "radiology", "Radiology", "Clearview Imaging Associates (fictional)"),
  expansion("PRJ-ANES-01", "Anesthesia", "anesthesia", "Anesthesiology", "Stillwater Anesthesia Group (fictional)"),
  expansion("PRJ-PATH-01", "Pathology and Laboratory", "pathology", "Pathology", "Meridian Laboratory Services (fictional)"),
  expansion("PRJ-ONC-01", "Oncology", "oncology", "Oncology", "Ashgrove Cancer Clinic (fictional)"),
  expansion("PRJ-CARD-01", "Cardiology", "cardiology", "Cardiology", "Halden Heart Institute (fictional)"),
  expansion("PRJ-ORTH-01", "Orthopaedics", "orthopaedics", "Orthopaedic surgery", "Granite Peak Orthopaedics (fictional)"),
  expansion("PRJ-DEN-01", "Denial Management", "denials", "Revenue cycle", "Pinecrest Billing Services (fictional)"),
  expansion("PRJ-AUD-01", "Medical Coding Auditing", "auditing", "Quality", "Westmoor Compliance Partners (fictional)"),
];
