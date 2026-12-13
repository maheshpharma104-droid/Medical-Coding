-- MedCodeIQ 0003: projects, fictional case library, production worklist, quality audit

create table projects (
  id                 uuid primary key default gen_random_uuid(),
  institution_id     uuid references institutions(id) on delete cascade,  -- null = platform template project
  code               text not null check (code ~ '^[A-Z0-9-]{3,20}$'),      -- e.g. PRJ-HCC-01
  name               text not null,
  fictional_client   text not null,
  specialty          text not null,
  kind               text not null check (kind in ('hcc','em','surgery','ed','inpatient','outpatient','radiology','anesthesia','pathology','oncology','cardiology','orthopaedics','denials','auditing')),
  description        text not null,
  scope_of_work      text not null,
  status             text not null default 'draft' check (status in ('draft','active','archived')),
  productivity_target_per_day numeric(6,2),
  quality_target_pct numeric(5,2) check (quality_target_pct between 0 and 100),
  tat_target_hours   int check (tat_target_hours > 0),
  accuracy_method    text not null default 'code_level' check (accuracy_method in ('code_level','case_level','weighted')),
  error_weights      jsonb not null default '{"critical":5,"major":3,"minor":1}'::jsonb,
  hcc_model_release  uuid references code_set_releases(id),
  created_by         uuid references users(id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index projects_code_scope_idx on projects(coalesce(institution_id, '00000000-0000-0000-0000-000000000000'::uuid), code);
create trigger projects_touch before update on projects for each row execute function touch_updated_at();

create table project_documents (   -- guidelines, SOPs, training documents
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references projects(id) on delete cascade,
  doc_type     text not null check (doc_type in ('guideline','sop','training','reference')),
  title        text not null,
  body_md      text not null,
  version      int not null default 1,
  created_at   timestamptz not null default now()
);

create table project_members (
  project_id   uuid not null references projects(id) on delete cascade,
  user_id      uuid not null references users(id) on delete cascade,
  institution_id uuid not null references institutions(id) on delete cascade,
  project_role text not null check (project_role in ('coder','auditor','lead','trainer')),
  primary key (project_id, user_id, project_role)
);

-- ---------------------------------------------------------------- fictional case library
create table medical_cases (
  id                uuid primary key default gen_random_uuid(),
  institution_id    uuid references institutions(id) on delete cascade,  -- null = platform library
  case_code         text not null unique check (case_code ~ '^[A-Z]{2,4}-[0-9]{4,6}$'),
  project_kind      text not null,
  specialty         text not null,
  encounter_type    text not null,
  place_of_service  text not null,
  difficulty        text not null check (difficulty in ('beginner','intermediate','advanced')),
  synthetic_patient_id text not null,
  patient_name      text not null,
  patient_sex       char(1) not null check (patient_sex in ('F','M','U')),
  patient_age       int not null check (patient_age between 0 and 110),
  encounter_date    date not null,
  provider_specialty text not null,
  teaching_points   text[] not null default '{}',
  has_query_opportunity boolean not null default false,
  is_fictional      boolean not null default true check (is_fictional),     -- every case must be fictional
  review_status     text not null default 'draft' check (review_status in ('draft','sme_reviewed','published','retired')),
  generator_version text,
  created_at        timestamptz not null default now()
);
create index medical_cases_kind_idx on medical_cases(project_kind, difficulty);

create table clinical_documents (
  id           uuid primary key default gen_random_uuid(),
  case_id      uuid not null references medical_cases(id) on delete cascade,
  doc_type     text not null check (doc_type in ('progress_note','hp','consult','ed_note','operative_report','discharge_summary','lab','imaging','pathology','telehealth_note')),
  title        text not null,
  authored_on  date not null,
  sections     jsonb not null,     -- ordered [{heading, text}]
  sort_order   int not null default 0
);
create index clinical_documents_case_idx on clinical_documents(case_id);

-- Reference (answer key) data is never selectable by coders: see RLS in 0005.
create table reference_answers (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid not null references medical_cases(id) on delete cascade,
  answer_set    int not null default 1,       -- >1 = alternative acceptable answer set
  code_system   text not null references code_systems(key),
  code          text not null,
  sequence      int not null,
  is_primary    boolean not null default false,
  modifiers     text[] not null default '{}',
  units         int not null default 1,
  hcc           text,
  evidence      text,
  rationale     text not null,
  unique (case_id, answer_set, code_system, code)
);

-- ---------------------------------------------------------------- worklist
create table case_allocations (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  project_id      uuid not null references projects(id) on delete cascade,
  case_id         uuid not null references medical_cases(id) on delete restrict,
  assigned_to     uuid references users(id) on delete set null,
  assigned_by     uuid references users(id) on delete set null,
  priority        text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status          text not null default 'unassigned' check (status in ('unassigned','assigned','in_progress','on_hold','query_raised','submitted','under_audit','rework_required','resubmitted','approved','completed')),
  assigned_at     timestamptz,
  due_at          timestamptz,
  started_at      timestamptz,
  completed_at    timestamptz,
  time_spent_sec  int not null default 0 check (time_spent_sec >= 0),
  ai_mode         text not null default 'practice' check (ai_mode in ('learning','practice','assessment')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (status = 'unassigned' or assigned_to is not null)
);
create index case_allocations_assignee_idx on case_allocations(institution_id, assigned_to, status);
create index case_allocations_project_idx on case_allocations(project_id, status);
create trigger case_allocations_touch before update on case_allocations for each row execute function touch_updated_at();

create table allocation_status_history (
  id              bigint generated always as identity primary key,
  allocation_id   uuid not null references case_allocations(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  from_status     text,
  to_status       text not null,
  changed_by      uuid references users(id) on delete set null,
  reason          text,
  changed_at      timestamptz not null default now()
);
create index allocation_status_history_alloc_idx on allocation_status_history(allocation_id, changed_at);

-- Allowed workflow transitions are enforced in the database as well as the service layer.
create table allocation_transitions (
  from_status text not null,
  to_status   text not null,
  primary key (from_status, to_status)
);
insert into allocation_transitions values
  ('unassigned','assigned'),
  ('assigned','in_progress'),('assigned','unassigned'),('assigned','assigned'),
  ('in_progress','on_hold'),('in_progress','query_raised'),('in_progress','submitted'),
  ('on_hold','in_progress'),('query_raised','in_progress'),
  ('submitted','under_audit'),
  ('under_audit','approved'),('under_audit','rework_required'),
  ('rework_required','in_progress'),('rework_required','resubmitted'),
  ('resubmitted','under_audit'),
  ('approved','completed');

create or replace function allocation_status_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if not exists (select 1 from allocation_transitions where from_status = old.status and to_status = new.status) then
      raise exception 'invalid allocation transition % -> %', old.status, new.status using errcode = 'check_violation';
    end if;
    insert into allocation_status_history(allocation_id, institution_id, from_status, to_status, changed_by)
      values (new.id, new.institution_id, old.status, new.status, app_user());
  elsif tg_op = 'INSERT' then
    insert into allocation_status_history(allocation_id, institution_id, from_status, to_status, changed_by)
      values (new.id, new.institution_id, null, new.status, app_user());
  end if;
  return new;
end $$;
create trigger case_allocations_status after insert or update of status on case_allocations
  for each row execute function allocation_status_guard();

create table coding_submissions (
  id              uuid primary key default gen_random_uuid(),
  allocation_id   uuid not null references case_allocations(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  submitted_by    uuid not null references users(id) on delete restrict,
  attempt_no      int not null check (attempt_no >= 1),
  state           text not null default 'draft' check (state in ('draft','submitted','superseded')),
  coder_notes     text,
  submitted_at    timestamptz,
  created_at      timestamptz not null default now(),
  unique (allocation_id, attempt_no)
);

create table submitted_codes (
  id              uuid primary key default gen_random_uuid(),
  submission_id   uuid not null references coding_submissions(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  code_system     text not null references code_systems(key),
  code            text not null,
  release_id      uuid references code_set_releases(id),
  sequence        int not null,
  is_primary      boolean not null default false,
  modifiers       text[] not null default '{}',
  units           int not null default 1 check (units > 0),
  diagnosis_pointers int[] not null default '{}',
  hcc             text,
  evidence        text,
  source          text not null default 'coder' check (source in ('coder','ai_suggestion_accepted')),
  unique (submission_id, code_system, code)
);

create table provider_queries (
  id              uuid primary key default gen_random_uuid(),
  allocation_id   uuid not null references case_allocations(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  raised_by       uuid not null references users(id),
  query_type      text not null check (query_type in ('clarification','specificity','conflicting','clinical_validation','meat_support')),
  question        text not null,
  is_leading      boolean,              -- auditor/trainer judgement of compliance
  simulated_response text,
  status          text not null default 'open' check (status in ('open','answered','closed')),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------- quality audit
create table error_categories (
  key            text primary key,
  label          text not null,
  default_severity text not null check (default_severity in ('critical','major','minor'))
);

create table project_error_severity (    -- configurable per project
  project_id   uuid not null references projects(id) on delete cascade,
  category_key text not null references error_categories(key),
  severity     text not null check (severity in ('critical','major','minor')),
  primary key (project_id, category_key)
);

create table quality_audits (
  id               uuid primary key default gen_random_uuid(),
  submission_id    uuid not null references coding_submissions(id) on delete cascade,
  institution_id   uuid not null references institutions(id) on delete cascade,
  auditor_id       uuid not null references users(id),
  outcome          text not null default 'in_progress' check (outcome in ('in_progress','passed','rework','failed')),
  code_level_accuracy numeric(5,2) check (code_level_accuracy between 0 and 100),
  case_level_pass  boolean,
  weighted_score   numeric(6,2),
  summary_comment  text,
  started_at       timestamptz not null default now(),
  completed_at     timestamptz
);
create index quality_audits_institution_idx on quality_audits(institution_id, completed_at);

create table audit_findings (
  id               uuid primary key default gen_random_uuid(),
  audit_id         uuid not null references quality_audits(id) on delete cascade,
  institution_id   uuid not null references institutions(id) on delete cascade,
  category_key     text not null references error_categories(key),
  severity         text not null check (severity in ('critical','major','minor')),
  submitted_code   text,
  expected_code    text,
  accepted_as_alternative boolean not null default false,
  evidence_ref     text,
  comment          text not null,
  root_cause       text check (root_cause in ('knowledge_gap','guideline_misapplied','documentation_misread','oversight','system','other')),
  created_at       timestamptz not null default now()
);

create table audit_disputes (
  id              uuid primary key default gen_random_uuid(),
  finding_id      uuid not null references audit_findings(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  raised_by       uuid not null references users(id),
  argument        text not null,
  status          text not null default 'open' check (status in ('open','upheld','overturned')),
  resolved_by     uuid references users(id),
  resolution_note text,
  created_at      timestamptz not null default now(),
  resolved_at     timestamptz
);

create table capa_actions (       -- corrective and preventive actions
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  project_id      uuid references projects(id) on delete cascade,
  user_id         uuid references users(id) on delete cascade,
  title           text not null,
  action_type     text not null check (action_type in ('corrective','preventive')),
  status          text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
  due_on          date,
  created_at      timestamptz not null default now()
);
