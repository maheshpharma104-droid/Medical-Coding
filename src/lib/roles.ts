const ROLE_LABELS: Record<string, string> = {
  student: "Student", professional_coder: "Professional Coder", trainer: "Trainer", quality_auditor: "Quality Auditor",
  team_lead: "Team Lead", institution_admin: "Institution Admin", super_admin: "Super Admin",
};
export function roleLabel(r: string) { return ROLE_LABELS[r] ?? r; }
