import type { Permission } from "./auth/rbac";

/**
 * Application navigation. `phase` is the delivery phase in which the module's
 * working functionality lands; modules not yet built render a clearly labelled
 * "not yet available" state instead of placeholder data.
 */
export type ModuleStatus = "available" | "partial" | "planned";

export interface NavModule {
  key: string;
  label: string;
  href: string;
  icon: string; // lucide icon name, resolved in components/shell/icons.tsx
  group: "Work" | "Team" | "Learn" | "Quality" | "Reference" | "Account";
  anyOf: Permission[];
  phase: number;
  status: ModuleStatus;
  summary: string;
  shortcut?: string; // "g d" style sequence
}

export const NAV: NavModule[] = [
  { key: "overview", label: "Home", href: "/app", icon: "Home", group: "Work", anyOf: ["dashboard.view"], phase: 1, status: "partial", summary: "Your work, learning and quality at a glance, calculated from database records.", shortcut: "g o" },
  { key: "worklist", label: "My charts", href: "/app/worklist", icon: "ListChecks", group: "Work", anyOf: ["worklist.own", "worklist.view_team"], phase: 3, status: "partial", summary: "Your assigned cases. Open one to code it in the three-panel workspace. Bulk allocation arrives in Phase 5.", shortcut: "g w" },
  { key: "encoder", label: "Code lookup", href: "/app/encoder", icon: "Search", group: "Work", anyOf: ["encoder.use"], phase: 3, status: "partial", summary: "Look up ICD-10-CM codes (demo subset now, full official files in Phase 3) and synthetic procedure identifiers, with tabular notes and hierarchy. CPT only via a licensed-data connector.", shortcut: "g e" },
  { key: "specialties", label: "All specialties", href: "/app/specialties", icon: "Layers", group: "Work", anyOf: ["learning.view", "worklist.own", "projects.view"], phase: 2, status: "partial", summary: "HCC, E/M, Surgery and other specialties, each with Learn, Practice charts, Test and My scores.", shortcut: "g s" },
  { key: "assign", label: "Assign charts", href: "/app/assign", icon: "UserPlus", group: "Team", anyOf: ["worklist.allocate"], phase: 3, status: "partial", summary: "Trainers, team leaders and admins pick a specialty, charts and people (or a batch), set a due date and assign.", shortcut: "g n" },
  { key: "projects", label: "Projects", href: "/app/projects", icon: "FolderKanban", group: "Team", anyOf: ["projects.view"], phase: 1, status: "partial", summary: "Specialty projects with SOPs, targets and audit workflow.", shortcut: "g p" },
  { key: "queries", label: "Provider queries", href: "/app/queries", icon: "MessageSquareText", group: "Work", anyOf: ["queries.respond", "worklist.own"], phase: 4, status: "planned", summary: "Simulated provider queries: open, pending, responded, resolved and closed, with non-leading wording checks. Coders can already raise a query from the coding screen." },
  { key: "billing", label: "Billing & denials", href: "/app/billing", icon: "Receipt", group: "Work", anyOf: ["billing.work"], phase: 5, status: "planned", summary: "End-to-end billing and revenue-cycle simulation: registration, eligibility, charge entry, claims, adjudication, denials, A/R and resubmission. No real claims are sent." },
  { key: "internship", label: "Virtual Internship", href: "/app/internship", icon: "Briefcase", group: "Work", anyOf: ["internship.participate", "internship.manage"], phase: 4, status: "planned", summary: "Simulated 30/60/90-day educational internships. Not employment or accredited experience." },
  { key: "cases", label: "Medical Case Library", href: "/app/cases", icon: "FileText", group: "Work", anyOf: ["cases.view_beginner", "cases.view_advanced", "cases.author"], phase: 3, status: "planned", summary: "Fictional medical records for education. No real patient information." },
  { key: "assistant", label: "AI Coding Assistant", href: "/app/assistant", icon: "Sparkles", group: "Work", anyOf: ["encoder.use"], phase: 7, status: "planned", summary: "Standalone educational assistant (language model) with Learning, Practice and Assessment modes. Keyword-based suggestions already work inside the coding screen. Human review required." },
  { key: "learning", label: "Learning", href: "/app/learning", icon: "GraduationCap", group: "Learn", anyOf: ["learning.view", "learning.author"], phase: 2, status: "partial", summary: "Beginner to advanced pathways across 20 tracks.", shortcut: "g l" },
  { key: "assessments", label: "Assessments", href: "/app/assessments", icon: "ClipboardCheck", group: "Learn", anyOf: ["assessments.take", "assessments.author"], phase: 2, status: "planned", summary: "Original timed tests with randomisation, attempt limits and explanations." },
  { key: "certificates", label: "Certificates", href: "/app/certificates", icon: "Award", group: "Learn", anyOf: ["certificates.view_own", "certificates.issue"], phase: 6, status: "planned", summary: "Verifiable certificates issued only when configured requirements are met." },
  { key: "audit", label: "Quality Audit", href: "/app/audit", icon: "ShieldCheck", group: "Quality", anyOf: ["audit.perform", "submissions.review"], phase: 4, status: "planned", summary: "Independent review, error classification, accuracy, disputes and CAPA.", shortcut: "g a" },
  { key: "analytics", label: "Performance Analytics", href: "/app/analytics", icon: "BarChart3", group: "Quality", anyOf: ["analytics.self", "analytics.team", "analytics.institution"], phase: 6, status: "planned", summary: "Productivity, accuracy, turnaround and error trends from real records." },
  { key: "dictionary", label: "Medical Dictionary", href: "/app/dictionary", icon: "BookA", group: "Reference", anyOf: ["learning.view"], phase: 2, status: "planned", summary: "Prefixes, suffixes, roots, abbreviations and clinical terminology." },
  { key: "guidelines", label: "Guidelines", href: "/app/guidelines", icon: "BookOpen", group: "Learn", anyOf: ["learning.view", "encoder.use"], phase: 3, status: "partial", summary: "Versioned reference data registry with source, release and effective dates." },
  { key: "notifications", label: "Notifications", href: "/app/notifications", icon: "Bell", group: "Account", anyOf: ["dashboard.view"], phase: 1, status: "available", summary: "Assignment, audit, feedback and subscription notices." },
  { key: "admin", label: "Administration", href: "/app/admin", icon: "Building2", group: "Account", anyOf: ["users.manage", "platform.admin", "audit_log.view"], phase: 1, status: "partial", summary: "Users, roles, institutions, reference data and audit trail." },
  { key: "settings", label: "Settings", href: "/app/settings", icon: "Settings2", group: "Account", anyOf: ["dashboard.view"], phase: 6, status: "partial", summary: "Profile, theme, branding, plan and payment history (Razorpay test mode in Phase 6)." },
];

export function findModule(key: string): NavModule | undefined {
  return NAV.find((m) => m.key === key);
}
