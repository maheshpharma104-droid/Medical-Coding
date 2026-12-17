import { notFound } from "next/navigation";
import { requireAnyPermission } from "@/lib/auth/session";
import { NAV } from "@/lib/nav";
import { Badge, NotYetAvailable, PageHeader } from "@/components/ui/page";

const PLANNED_SCOPE: Record<string, string[]> = {
  encoder: ["ICD-10-CM search by term or code, index, tabular hierarchy, notes, laterality and 7th characters", "ICD-10-PCS guided seven-axis code builder", "HCPCS Level II search and modifiers", "CPT via licensed-data connector only; synthetic SYN-P identifiers until licensed", "Every result shows source, release version and effective date"],
  internship: ["30, 60 and 90-day simulated pathways", "Onboarding → guidelines → training → assessment → production → audit → feedback → rework → final evaluation", "Attendance, daily logs, mentor feedback and completion report", "Labelled as a simulated educational internship, not employment or accredited experience"],
  cases: ["90 initial fictional records (30 HCC, 30 E/M, 30 Surgery)", "Synthetic generation framework with consistency checks", "Every record labelled: Fictional medical record — educational use only."],
  assistant: ["Learning, Practice and Assessment modes", "Suggestions validated against versioned reference data; never auto-approved", "Answer keys inaccessible to coders at the database level (row-level security already in place)"],
  assessments: ["Original questions only", "Randomisation, time limits, attempt limits, passing scores and explanations"],
  certificates: ["Issued only when configured criteria are met", "Public verification by code (MCQ-XXXXXXXXXX)"],
  audit: ["Side-by-side comparison with reference answers and alternative valid answers", "12 error categories with configurable severity per project", "Code-level and case-level accuracy, disputes, root cause and CAPA"],
  analytics: ["Productivity, accuracy, turnaround and error heatmaps from database records", "Individual, team, project and specialty views"],
  queries: ["Query ID, chart and encounter reference, category, documentation issue and supporting evidence", "Assigned simulated provider with due date and fictional responses", "Open, pending, responded, resolved and closed states with full history"],
  billing: ["Patient registration, insurance and eligibility verification, prior authorisation", "Charge entry, claim creation and validation, simulated submission and adjudication", "Payment posting, rejections, denials, A/R ageing, correction and resubmission", "Fictional payers, policies, member IDs and claim amounts; no real claims are transmitted"],
  dictionary: ["Prefixes, suffixes, roots, abbreviations and clinical terms", "Links to lessons and practice cases"],
};

export default async function PlannedModule({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const m = NAV.find((n) => n.href === `/app/${module}`);
  if (!m) notFound();
  await requireAnyPermission(m.anyOf);
  return (
    <div className="space-y-4">
      <PageHeader title={m.label} badge={<Badge>Planned · Phase {m.phase}</Badge>} description={m.summary} />
      <NotYetAvailable phase={m.phase} summary="This module's database tables and permissions exist. Its screens and APIs are built in the phase shown." items={PLANNED_SCOPE[m.key]} />
    </div>
  );
}
