import type { Permission } from "./auth/rbac";

/**
 * Application areas. `top` items form the main navigation bar; the rest are reached from the account menu
 * or from inside other pages. The proxy (src/proxy.ts) uses `anyOf` to guard each route on the server.
 */
export interface NavModule {
  key: string;
  label: string;
  href: string;
  icon: string;
  place: "top" | "menu" | "hidden";
  anyOf: Permission[];
  summary: string;
}

export const NAV: NavModule[] = [
  { key: "home", label: "Home", href: "/app", icon: "Home", place: "top", anyOf: ["dashboard.view"], summary: "Your day: what to learn, what to code and how you are doing." },
  { key: "learn", label: "Learn", href: "/app/learn", icon: "GraduationCap", place: "top", anyOf: ["learning.view", "learning.author"], summary: "Visual lessons from anatomy to HCC, E/M and surgery, with quizzes." },
  { key: "practice", label: "Practice", href: "/app/practice", icon: "FileText", place: "top", anyOf: ["worklist.own"], summary: "Pick a fictional chart by specialty and level and code it in the coding tool." },
  { key: "internship", label: "Internship", href: "/app/internship", icon: "Briefcase", place: "top", anyOf: ["internship.participate", "internship.manage"], summary: "Simulated 30/60/90-day internship with daily chart targets and feedback. Not employment." },
  { key: "interview", label: "Interview prep", href: "/app/interview", icon: "MessagesSquare", place: "top", anyOf: ["learning.view", "learning.author"], summary: "After the internship: readiness checklist, mock technical tests and practice questions." },
  { key: "encoder", label: "Code lookup", href: "/app/encoder", icon: "Search", place: "top", anyOf: ["encoder.use"], summary: "Search ICD-10-CM (current subset) and synthetic procedure identifiers." },
  { key: "team", label: "Team", href: "/app/assign", icon: "Users", place: "top", anyOf: ["worklist.allocate"], summary: "Assign charts to learners or a batch and follow their progress." },
  { key: "worklist", label: "My charts", href: "/app/worklist", icon: "ListChecks", place: "hidden", anyOf: ["worklist.own", "worklist.view_team"], summary: "Charts assigned to you, and the coding tool." },
  { key: "projects", label: "Projects", href: "/app/projects", icon: "FolderKanban", place: "menu", anyOf: ["projects.manage"], summary: "Specialty projects with SOPs and targets." },
  { key: "notifications", label: "Notifications", href: "/app/notifications", icon: "Bell", place: "menu", anyOf: ["dashboard.view"], summary: "Assignments, feedback and system notices." },
  { key: "admin", label: "Administration", href: "/app/admin", icon: "Building2", place: "menu", anyOf: ["users.manage", "platform.admin", "audit_log.view"], summary: "Users, roles and the audit trail." },
  { key: "settings", label: "Settings", href: "/app/settings", icon: "Settings2", place: "menu", anyOf: ["dashboard.view"], summary: "Profile, theme and branding." },
];

export function findModule(key: string): NavModule | undefined {
  return NAV.find((m) => m.key === key);
}
