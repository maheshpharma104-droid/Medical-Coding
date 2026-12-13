# Database schema

Five ordered migrations in `db/migrations`, applied by `npm run db:migrate` and tracked with SHA-256 in `schema_migrations`
(a modified, already-applied migration is refused). 64 tables plus 2 views. Foreign keys, check constraints and indexes are
defined in the SQL files.

| Domain | Tables |
|---|---|
| Tenancy and identity | institutions, users, user_roles, sessions, auth_tokens, rate_limits, batches, batch_members |
| RBAC | roles, permissions, role_permissions (seeded from `src/lib/auth/rbac.ts`) |
| Audit and activity | audit_trail (append-only), activity_logs |
| Reference data | code_systems, code_set_releases, codes, code_notes, code_synonyms, index_terms, hcc_mappings, hcc_categories, hcc_hierarchies, hcc_coefficients, ncci_ptp_edits, ncci_mue, licensed_data_sources |
| Learning | courses, lessons, lesson_checks, lesson_progress, dictionary_terms |
| Projects | projects, project_documents, project_members, project_error_severity |
| Case library | medical_cases (is_fictional must be true), clinical_documents, reference_answers |
| Production | case_allocations, allocation_transitions, allocation_status_history, coding_submissions, submitted_codes, provider_queries |
| Quality | error_categories, quality_audits, audit_findings, audit_disputes, capa_actions |
| Assessment | assessments, assessment_questions, assessment_attempts, view assessment_questions_public |
| Internship | internship_programs, internship_enrollments, internship_attendance, internship_daily_logs |
| Certificates | certificates (verification code MCQ-XXXXXXXXXX, criteria snapshot) |
| Commerce | plans, subscriptions, coupons, payments, invoices, webhook_events (idempotency) |
| Notifications | notifications |

## Key relationships

```mermaid
erDiagram
  institutions ||--o{ users : has
  users ||--o{ user_roles : holds
  roles ||--o{ role_permissions : grants
  projects ||--o{ case_allocations : contains
  medical_cases ||--o{ clinical_documents : has
  medical_cases ||--o{ reference_answers : "answer key"
  case_allocations ||--o{ coding_submissions : attempts
  coding_submissions ||--o{ submitted_codes : lists
  coding_submissions ||--o{ quality_audits : reviewed_by
  quality_audits ||--o{ audit_findings : records
  audit_findings ||--o{ audit_disputes : disputed_by
  code_set_releases ||--o{ codes : contains
  code_set_releases ||--o{ hcc_mappings : maps
  internship_programs ||--o{ internship_enrollments : enrols
  subscriptions ||--o{ payments : paid_by
```

## Versioning rules

- Every code row belongs to exactly one `code_set_releases` row carrying source, version, publication/effective/expiry dates, import date, validation status and licence status.
- Submitted codes record the `release_id` used, so audits can be judged against the release in effect on the date of service.
- HCC mappings and coefficients are per model release and per segment; risk-score calculation (Phase 4) will apply hierarchies and interactions, never a plain coefficient sum.
