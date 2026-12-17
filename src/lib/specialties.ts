/**
 * Specialty catalogue: the main way people find their work. Each specialty maps to a
 * project kind (projects.kind / medical_cases.project_kind) and to the course tracks
 * that teach it. Counts shown on screen are always read from the database.
 */
export interface Specialty {
  key: string;
  label: string;
  short: string;
  blurb: string;
  tracks: string[];
}

export const SPECIALTIES: Specialty[] = [
  { key: "hcc", label: "HCC Risk Adjustment", short: "HCC", blurb: "Code chronic conditions from outpatient notes with MEAT evidence; see the simulated risk score.", tracks: ["hcc", "icd10cm"] },
  { key: "em", label: "E/M Coding", short: "E/M", blurb: "Choose office, hospital and ED visit levels by medical decision making or time.", tracks: ["em"] },
  { key: "surgery", label: "Surgery Coding", short: "Surgery", blurb: "Read operative notes: approach, laterality, modifiers and diagnosis linkage.", tracks: ["surgery", "cpt", "hcpcs"] },
  { key: "ed", label: "Emergency Department", short: "ED", blurb: "ED facility and professional coding from triage to disposition.", tracks: ["em", "icd10cm"] },
  { key: "inpatient", label: "Inpatient (IP DRG)", short: "Inpatient", blurb: "Principal diagnosis, POA indicators, ICD-10-PCS procedures and DRG impact.", tracks: ["icd10pcs", "icd10cm"] },
  { key: "outpatient", label: "Outpatient / Same-day", short: "Outpatient", blurb: "Hospital outpatient and same-day surgery encounters.", tracks: ["icd10cm", "cpt"] },
  { key: "radiology", label: "Radiology", short: "Radiology", blurb: "Diagnostic imaging reports, contrast and professional/technical components.", tracks: ["cpt", "icd10cm"] },
  { key: "anesthesia", label: "Anesthesia", short: "Anesthesia", blurb: "Anesthesia time, physical status and qualifying circumstances.", tracks: ["cpt"] },
  { key: "pathology", label: "Pathology & Lab", short: "Pathology", blurb: "Surgical pathology levels and laboratory panels.", tracks: ["cpt"] },
  { key: "oncology", label: "Oncology", short: "Oncology", blurb: "Neoplasm table, staging documentation and chemotherapy encounters.", tracks: ["icd10cm"] },
  { key: "cardiology", label: "Cardiology", short: "Cardiology", blurb: "Cardiac catheterisation, echo and device encounters.", tracks: ["cpt", "icd10cm"] },
  { key: "orthopaedics", label: "Orthopaedics", short: "Ortho", blurb: "Fractures, encounters (A/D/S) and joint procedures.", tracks: ["icd10cm", "surgery"] },
  { key: "denials", label: "Denial Management", short: "Denials", blurb: "Read denials, find the root cause and correct the claim (simulation only).", tracks: ["denials", "rcm"] },
  { key: "auditing", label: "Coding Audit", short: "Audit", blurb: "Review other coders' work, classify errors and calculate accuracy.", tracks: ["audit", "compliance"] },
];

export function findSpecialty(key: string): Specialty | undefined {
  return SPECIALTIES.find((s) => s.key === key);
}
