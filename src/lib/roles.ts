const ROLE_LABELS: Record<string, string> = {
  student: "Student", intern: "Intern", professional_coder: "Medical Coder", billing_specialist: "Billing Specialist",
  simulated_provider: "Simulated Provider", trainer: "Trainer", quality_auditor: "Quality Analyst",
  team_lead: "Team Leader", institution_admin: "Institution Admin", super_admin: "Super Admin",
};
export function roleLabel(r: string) { return ROLE_LABELS[r] ?? r; }
