/**
 * Role-based access control catalogue. This file is the single source of truth:
 * scripts/seed.ts writes it to the roles / permissions / role_permissions tables,
 * and server code checks permissions with `can()` / `requirePermission()`.
 * Hiding a button in the UI is never the enforcement point.
 */

export const ROLES = {
  simulated_provider: { name: "Simulated Healthcare Provider", rank: 5, description: "Fictional provider account that answers coders' documentation queries in simulations." },
  student: { name: "Student", rank: 10, description: "Learning modules, beginner cases, assessments and assigned internship projects." },
  intern: { name: "Intern", rank: 15, description: "Simulated virtual internship: allocated project charts, attendance, timesheets and evaluations. Not employment." },
  professional_coder: { name: "Medical Coder", rank: 20, description: "Advanced cases, specialty projects, encoder, productivity reports and competency assessments." },
  billing_specialist: { name: "Billing Specialist", rank: 25, description: "Medical billing and revenue cycle simulation: claims, denials, corrections and A/R. No real claims are transmitted." },
  trainer: { name: "Trainer", rank: 30, description: "Creates lessons, assigns projects, reviews submissions, manages student batches." },
  quality_auditor: { name: "Quality Analyst", rank: 40, description: "Reviews submissions, classifies errors, calculates accuracy, manages rework." },
  team_lead: { name: "Team Leader", rank: 50, description: "Allocates cases, manages work queues, monitors productivity and turnaround time." },
  institution_admin: { name: "Institution Administrator", rank: 60, description: "Manages students, trainers, batches, institutional subscription and reports." },
  super_admin: { name: "Super Administrator", rank: 100, description: "Manages all tenants, users, content, permissions, configuration and audit logs." },
} as const;

export type RoleKey = keyof typeof ROLES;

export const PERMISSIONS = {
  "dashboard.view": "View own overview dashboard",
  "learning.view": "Access learning academy lessons",
  "learning.author": "Create and edit lessons and courses",
  "encoder.use": "Use the coding encoder",
  "cases.view_beginner": "Open beginner-level fictional cases",
  "cases.view_advanced": "Open intermediate and advanced fictional cases",
  "cases.author": "Create and review fictional cases",
  "projects.view": "View projects available to the user",
  "projects.manage": "Create, configure, activate and archive projects",
  "worklist.own": "Work own assigned cases",
  "worklist.allocate": "Assign, reassign and bulk-allocate cases",
  "worklist.view_team": "View team worklists and workload",
  "submissions.review": "Review coding submissions and give feedback",
  "answers.view": "View reference answer keys (never granted to coders)",
  "audit.perform": "Perform quality audits and classify errors",
  "audit.resolve_disputes": "Resolve audit disputes",
  "assessments.take": "Take assessments",
  "assessments.author": "Create and configure assessments",
  "internship.participate": "Participate in a simulated internship",
  "internship.manage": "Manage internship batches, attendance and evaluations",
  "analytics.self": "View own performance analytics",
  "analytics.team": "View team and project analytics",
  "analytics.institution": "View institution-wide analytics",
  "certificates.view_own": "View and download own certificates",
  "certificates.issue": "Issue or revoke certificates",
  "users.manage": "Manage users and batches within the institution",
  "subscription.manage": "Manage institution subscription and seats",
  "reference.manage": "Import and validate reference code sets",
  "platform.admin": "Manage all tenants, permissions, configuration and audit logs",
  "audit_log.view": "View the audit trail",
  "queries.respond": "Respond to provider queries as a simulated provider",
  "billing.work": "Work the medical billing and denial management simulation",
  "branding.manage": "Change application branding (name, logo, colours, templates)",
} as const;

export type Permission = keyof typeof PERMISSIONS;

const STUDENT: Permission[] = [
  "dashboard.view", "learning.view", "encoder.use", "cases.view_beginner", "projects.view",
  "worklist.own", "assessments.take", "internship.participate", "analytics.self", "certificates.view_own",
];
const CODER: Permission[] = [...STUDENT, "cases.view_advanced"];
const INTERN: Permission[] = [...CODER];
const PROVIDER: Permission[] = ["dashboard.view", "queries.respond"];
const BILLING: Permission[] = ["dashboard.view", "learning.view", "encoder.use", "projects.view", "billing.work", "analytics.self", "certificates.view_own"];
const TRAINER: Permission[] = [
  ...CODER, "learning.author", "cases.author", "worklist.allocate", "worklist.view_team",
  "submissions.review", "answers.view", "assessments.author", "internship.manage", "analytics.team",
];
const AUDITOR: Permission[] = [
  ...CODER, "worklist.view_team", "submissions.review", "answers.view", "audit.perform",
  "audit.resolve_disputes", "analytics.team",
];
const LEAD: Permission[] = [
  ...CODER, "worklist.allocate", "worklist.view_team", "submissions.review", "analytics.team", "projects.manage",
];
const INST_ADMIN: Permission[] = [
  "dashboard.view", "learning.view", "projects.view", "projects.manage", "worklist.view_team", "worklist.allocate",
  "analytics.self", "analytics.team", "analytics.institution", "internship.manage", "certificates.issue",
  "users.manage", "subscription.manage", "audit_log.view", "cases.view_beginner", "cases.view_advanced", "encoder.use",
  "branding.manage",
];
const SUPER: Permission[] = Object.keys(PERMISSIONS) as Permission[];

export const ROLE_PERMISSIONS: Record<RoleKey, readonly Permission[]> = {
  simulated_provider: PROVIDER,
  student: STUDENT,
  intern: INTERN,
  professional_coder: CODER,
  billing_specialist: BILLING,
  trainer: TRAINER,
  quality_auditor: AUDITOR,
  team_lead: LEAD,
  institution_admin: INST_ADMIN,
  super_admin: SUPER,
};

export function isRoleKey(v: string): v is RoleKey {
  return Object.prototype.hasOwnProperty.call(ROLES, v);
}

export function permissionsFor(roles: readonly string[]): Set<Permission> {
  const out = new Set<Permission>();
  for (const r of roles) {
    if (!isRoleKey(r)) continue;
    for (const p of ROLE_PERMISSIONS[r]) out.add(p);
  }
  return out;
}

export function can(roles: readonly string[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}

export function canAny(roles: readonly string[], perms: readonly Permission[]): boolean {
  const set = permissionsFor(roles);
  return perms.some((p) => set.has(p));
}
