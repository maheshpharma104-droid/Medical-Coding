-- MedCodeIQ 0001: foundation - tenancy, identity, RBAC, audit trail
-- All synthetic/demo data lives in seeds, never in migrations.

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;

-- Request context helpers. The application sets these per transaction with
-- set_config(..., true) so they cannot leak across pooled connections.
create or replace function app_institution() returns uuid
  language sql stable as $$ select nullif(current_setting('app.institution_id', true), '')::uuid $$;
create or replace function app_user() returns uuid
  language sql stable as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
create or replace function app_is_platform() returns boolean
  language sql stable as $$ select coalesce(current_setting('app.is_platform_admin', true), '') = 'on' $$;

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------------------------------------------------------------- tenancy
create table institutions (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(name) between 2 and 200),
  slug          citext not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  kind          text not null check (kind in ('platform','institution','corporate','individual')),
  status        text not null default 'active' check (status in ('active','suspended','archived')),
  is_fictional  boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger institutions_touch before update on institutions for each row execute function touch_updated_at();

-- ---------------------------------------------------------------- RBAC
create table roles (
  key          text primary key check (key ~ '^[a-z_]{3,40}$'),
  name         text not null,
  description  text not null,
  rank         int  not null,           -- display order / seniority, not used for authorization
  is_platform  boolean not null default false  -- only assignable by super admin
);

create table permissions (
  key          text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  module       text not null,
  description  text not null
);

create table role_permissions (
  role_key        text not null references roles(key) on delete cascade,
  permission_key  text not null references permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);

-- ---------------------------------------------------------------- identity
create table users (
  id               uuid primary key default gen_random_uuid(),
  institution_id   uuid not null references institutions(id) on delete restrict,
  email            citext not null unique check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name        text not null check (length(full_name) between 1 and 120),
  password_hash    text,                         -- scrypt; null when using external IdP
  email_verified_at timestamptz,
  status           text not null default 'active' check (status in ('invited','active','suspended','deactivated')),
  is_demo          boolean not null default false,
  failed_logins    int not null default 0,
  locked_until     timestamptz,
  last_login_at    timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index users_institution_idx on users(institution_id);
create trigger users_touch before update on users for each row execute function touch_updated_at();

create table user_roles (
  user_id     uuid not null references users(id) on delete cascade,
  role_key    text not null references roles(key) on delete restrict,
  institution_id uuid not null references institutions(id) on delete cascade,
  granted_by  uuid references users(id) on delete set null,
  granted_at  timestamptz not null default now(),
  primary key (user_id, role_key)
);
create index user_roles_institution_idx on user_roles(institution_id);

create table sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references users(id) on delete cascade,
  token_hash     bytea not null unique,           -- sha256 of the opaque cookie token
  created_at     timestamptz not null default now(),
  last_seen_at   timestamptz not null default now(),
  expires_at     timestamptz not null,
  revoked_at     timestamptz,
  ip             inet,
  user_agent     text
);
create index sessions_user_idx on sessions(user_id);

create table auth_tokens (       -- email verification and password reset (single use, hashed)
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  purpose     text not null check (purpose in ('verify_email','reset_password','invite')),
  token_hash  bytea not null unique,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);

create table rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (bucket, window_start)
);

-- ---------------------------------------------------------------- batches (student cohorts)
create table batches (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid not null references institutions(id) on delete cascade,
  name            text not null,
  starts_on       date,
  ends_on         date,
  trainer_id      uuid references users(id) on delete set null,
  status          text not null default 'active' check (status in ('planned','active','completed','archived')),
  created_at      timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index batches_institution_idx on batches(institution_id);

create table batch_members (
  batch_id   uuid not null references batches(id) on delete cascade,
  user_id    uuid not null references users(id) on delete cascade,
  institution_id uuid not null references institutions(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (batch_id, user_id)
);

-- ---------------------------------------------------------------- audit trail (append-only)
create table audit_trail (
  id              bigint generated always as identity primary key,
  institution_id  uuid references institutions(id) on delete set null,
  actor_id        uuid references users(id) on delete set null,
  action          text not null,                 -- e.g. auth.login, case.status_changed
  entity_type     text,
  entity_id       text,
  before_data     jsonb,
  after_data      jsonb,
  ip              inet,
  created_at      timestamptz not null default now()
);
create index audit_trail_institution_time_idx on audit_trail(institution_id, created_at desc);
create index audit_trail_entity_idx on audit_trail(entity_type, entity_id);

create or replace function audit_trail_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit_trail is append-only'; end $$;
create trigger audit_trail_no_update before update or delete on audit_trail
  for each row execute function audit_trail_immutable();

create table activity_logs (     -- lightweight user activity (page views, time on case)
  id              bigint generated always as identity primary key,
  institution_id  uuid not null references institutions(id) on delete cascade,
  user_id         uuid not null references users(id) on delete cascade,
  kind            text not null,
  detail          jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now()
);
create index activity_logs_user_time_idx on activity_logs(user_id, created_at desc);
