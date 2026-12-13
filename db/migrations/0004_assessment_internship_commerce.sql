-- MedCodeIQ 0004: assessments, simulated internships, certificates, subscriptions, notifications

create table assessments (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid references institutions(id) on delete cascade,
  project_id      uuid references projects(id) on delete set null,
  title           text not null,
  kind            text not null check (kind in ('anatomy','terminology','icd','hcc','em','surgery','scenario','mock_exam','competency','interview')),
  time_limit_min  int check (time_limit_min between 1 and 600),
  max_attempts    int check (max_attempts between 1 and 50),
  pass_pct        numeric(5,2) not null default 70 check (pass_pct between 0 and 100),
  randomize       boolean not null default true,
  question_count  int check (question_count > 0),
  status          text not null default 'draft' check (status in ('draft','published','archived')),
  created_at      timestamptz not null default now()
);

create table assessment_questions (   -- answer keys are never exposed to candidates (RLS 0005)
  id              uuid primary key default gen_random_uuid(),
  assessment_id   uuid not null references assessments(id) on delete cascade,
  prompt          text not null,
  qtype           text not null check (qtype in ('single','multi','code_entry','case')),
  choices         jsonb,
  answer          jsonb not null,
  explanation     text not null,
  points          numeric(5,2) not null default 1,
  case_id         uuid references medical_cases(id)
);

create table assessment_attempts (
  id              uuid primary key default gen_random_uuid(),
  assessment_id   uuid not null references assessments(id) on delete cascade,
  user_id         uuid not null references users(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  attempt_no      int not null,
  question_order  uuid[] not null,
  responses       jsonb not null default '{}'::jsonb,
  started_at      timestamptz not null default now(),
  deadline_at     timestamptz,
  submitted_at    timestamptz,
  score_pct       numeric(5,2),
  passed          boolean,
  unique (assessment_id, user_id, attempt_no)
);

-- ---------------------------------------------------------------- simulated internships
create table internship_programs (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid references institutions(id) on delete cascade,
  name            text not null,
  duration_days   int not null check (duration_days in (30,60,90)),
  description     text not null,
  min_cases       int not null default 0,
  min_accuracy_pct numeric(5,2) not null default 90,
  min_attendance_pct numeric(5,2) not null default 80,
  required_assessments uuid[] not null default '{}',
  disclaimer      text not null default 'Simulated educational internship. Not employment, not clinical or hospital experience, and not externally accredited.'
);

create table internship_enrollments (
  id              uuid primary key default gen_random_uuid(),
  program_id      uuid not null references internship_programs(id) on delete restrict,
  institution_id  uuid not null references institutions(id) on delete cascade,
  batch_id        uuid references batches(id) on delete set null,
  intern_id       uuid not null references users(id) on delete cascade,
  trainer_id      uuid references users(id),
  auditor_id      uuid references users(id),
  phase           text not null default 'onboarding' check (phase in ('onboarding','guidelines','training','assessment','production','final_evaluation','completed','withdrawn')),
  starts_on       date not null,
  ends_on         date not null,
  final_evaluation jsonb,
  created_at      timestamptz not null default now(),
  check (ends_on > starts_on)
);

create table internship_attendance (
  enrollment_id   uuid not null references internship_enrollments(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  day             date not null,
  status          text not null check (status in ('present','absent','leave')),
  minutes_active  int not null default 0,
  primary key (enrollment_id, day)
);

create table internship_daily_logs (
  id              uuid primary key default gen_random_uuid(),
  enrollment_id   uuid not null references internship_enrollments(id) on delete cascade,
  institution_id  uuid not null references institutions(id) on delete cascade,
  day             date not null,
  summary         text not null,
  mentor_feedback text,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------- certificates
create table certificates (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  user_id         uuid not null references users(id) on delete cascade,
  kind            text not null check (kind in ('course','assessment','internship')),
  subject_id      uuid not null,
  verification_code text not null unique check (verification_code ~ '^MCQ-[A-Z0-9]{10}$'),
  title           text not null,
  criteria_snapshot jsonb not null,  -- the requirements and the evidence that satisfied them
  issued_at       timestamptz not null default now(),
  revoked_at      timestamptz,
  revoke_reason   text
);

-- ---------------------------------------------------------------- subscriptions and payments
create table plans (
  key             text primary key check (key in ('free_demo','student','professional','internship','institutional','corporate')),
  name            text not null,
  monthly_price_inr int check (monthly_price_inr >= 0),
  annual_price_inr  int check (annual_price_inr >= 0),
  trial_days      int not null default 0,
  seat_based      boolean not null default false,
  entitlements    text[] not null,       -- feature keys checked server-side
  limits          jsonb not null default '{}'::jsonb,
  is_active       boolean not null default true
);

create table subscriptions (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  user_id         uuid references users(id) on delete cascade,  -- null = institution-wide
  plan_key        text not null references plans(key),
  billing_cycle   text not null check (billing_cycle in ('monthly','annual','none')),
  status          text not null check (status in ('trialing','active','past_due','cancelled','expired')),
  seats           int check (seats > 0),
  current_period_start timestamptz not null,
  current_period_end   timestamptz not null,
  provider        text check (provider in ('razorpay','manual')),
  provider_ref    text,
  created_at      timestamptz not null default now(),
  check (current_period_end > current_period_start)
);
create index subscriptions_lookup_idx on subscriptions(institution_id, user_id, status);

create table coupons (
  code            citext primary key,
  percent_off     int check (percent_off between 1 and 100),
  valid_from      timestamptz not null,
  valid_to        timestamptz not null,
  max_redemptions int,
  redemptions     int not null default 0,
  plan_keys       text[] not null default '{}'
);

create table payments (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  subscription_id uuid references subscriptions(id) on delete set null,
  provider        text not null check (provider in ('razorpay','manual')),
  provider_order_id   text,
  provider_payment_id text unique,
  amount_paise    bigint not null check (amount_paise >= 0),
  currency        char(3) not null default 'INR',
  status          text not null check (status in ('created','authorized','captured','failed','refunded')),
  signature_verified boolean not null default false,
  is_test_mode    boolean not null default true,
  coupon_code     citext references coupons(code),
  created_at      timestamptz not null default now()
);

create table invoices (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  payment_id      uuid references payments(id) on delete set null,
  number          text not null unique,
  amount_paise    bigint not null,
  issued_at       timestamptz not null default now(),
  pdf_object_key  text                       -- private storage key; served via signed URL
);

create table webhook_events (      -- idempotency for payment webhooks
  provider        text not null,
  event_id        text not null,
  received_at     timestamptz not null default now(),
  payload         jsonb not null,
  processed_at    timestamptz,
  primary key (provider, event_id)
);

-- ---------------------------------------------------------------- notifications
create table notifications (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  user_id         uuid not null references users(id) on delete cascade,
  kind            text not null,
  title           text not null,
  body            text not null,
  link            text,
  read_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index notifications_user_unread_idx on notifications(user_id, read_at, created_at desc);
