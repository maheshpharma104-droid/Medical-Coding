-- MedCodeIQ 0002: versioned reference data registry and learning academy

-- ---------------------------------------------------------------- reference data
create table code_systems (
  key           text primary key check (key in ('ICD10CM','ICD10PCS','CPT','HCPCS','CMS_HCC','NCCI_PTP','NCCI_MUE','SYNTH_CPT')),
  name          text not null,
  steward       text not null,                  -- e.g. CDC/NCHS, CMS, AMA
  licence_model text not null check (licence_model in ('public_domain','licence_required','synthetic')),
  notes         text
);

-- One row per imported release. Nothing is usable until validation_status = 'validated'.
create table code_set_releases (
  id                uuid primary key default gen_random_uuid(),
  code_system       text not null references code_systems(key),
  version_label     text not null,               -- e.g. 'FY2026', '2026 Q1', 'V28 (2024 model)'
  source_name       text not null,
  source_url        text,
  publication_date  date,
  effective_date    date not null,
  expiration_date   date,
  imported_at       timestamptz not null default now(),
  imported_by       uuid references users(id) on delete set null,
  file_sha256       text,
  record_count      int not null default 0,
  validation_status text not null default 'pending' check (validation_status in ('pending','validated','rejected')),
  licence_status    text not null check (licence_status in ('public_domain','licensed','unlicensed','synthetic_demo')),
  is_demo_subset    boolean not null default false,  -- true when only a small educational subset is loaded
  notes             text,
  unique (code_system, version_label),
  check (expiration_date is null or expiration_date > effective_date),
  -- CPT content can never be stored unless a licence is recorded.
  check (code_system <> 'CPT' or licence_status = 'licensed')
);

create table codes (
  id               bigint generated always as identity primary key,
  release_id       uuid not null references code_set_releases(id) on delete cascade,
  code             text not null,
  short_desc       text,
  long_desc        text not null,
  parent_code      text,                     -- hierarchy within the same release
  is_billable      boolean not null default false,
  chapter          text,
  attributes       jsonb not null default '{}'::jsonb,   -- laterality, 7th character rules, PCS axis values, etc.
  search_tsv       tsvector generated always as (to_tsvector('english', coalesce(code,'') || ' ' || coalesce(long_desc,''))) stored,
  unique (release_id, code)
);
create index codes_search_idx on codes using gin(search_tsv);
create index codes_desc_trgm_idx on codes using gin(long_desc gin_trgm_ops);
create index codes_parent_idx on codes(release_id, parent_code);

create table code_notes (        -- includes/excludes1/excludes2/code first/use additional/code also
  id          bigint generated always as identity primary key,
  code_id     bigint not null references codes(id) on delete cascade,
  note_type   text not null check (note_type in ('includes','inclusion_term','excludes1','excludes2','code_first','use_additional','code_also','seventh_character','other')),
  text        text not null,
  ref_codes   text[] not null default '{}'
);
create index code_notes_code_idx on code_notes(code_id);

create table code_synonyms (
  id       bigint generated always as identity primary key,
  code_id  bigint not null references codes(id) on delete cascade,
  term     text not null
);
create index code_synonyms_term_trgm_idx on code_synonyms using gin(term gin_trgm_ops);

create table index_terms (       -- ICD-10-CM alphabetic index entries
  id          bigint generated always as identity primary key,
  release_id  uuid not null references code_set_releases(id) on delete cascade,
  term        text not null,
  parent_id   bigint references index_terms(id) on delete cascade,
  code        text,
  see         text,
  see_also    text
);
create index index_terms_term_trgm_idx on index_terms using gin(term gin_trgm_ops);

-- CMS-HCC model (e.g. V28) mappings and coefficients, per model release
create table hcc_mappings (
  release_id   uuid not null references code_set_releases(id) on delete cascade,
  icd10_code   text not null,
  hcc          text not null,
  primary key (release_id, icd10_code, hcc)
);
create table hcc_categories (
  release_id   uuid not null references code_set_releases(id) on delete cascade,
  hcc          text not null,
  label        text not null,
  primary key (release_id, hcc)
);
create table hcc_hierarchies (    -- if 'hcc' present, drop each of 'drops'
  release_id   uuid not null references code_set_releases(id) on delete cascade,
  hcc          text not null,
  drops        text not null,
  primary key (release_id, hcc, drops)
);
create table hcc_coefficients (   -- per segment (e.g. CNA, CND, CFA, INS, NE)
  release_id   uuid not null references code_set_releases(id) on delete cascade,
  segment      text not null,
  variable     text not null,        -- HCC, demographic cell (F70-74), interaction (DIABETES_HF), payment HCC count
  coefficient  numeric(8,4) not null,
  primary key (release_id, segment, variable)
);

create table ncci_ptp_edits (
  release_id        uuid not null references code_set_releases(id) on delete cascade,
  column1           text not null,
  column2           text not null,
  effective_date    date not null,
  deletion_date     date,
  modifier_indicator char(1) not null check (modifier_indicator in ('0','1','9')),
  rationale         text,
  primary key (release_id, column1, column2, effective_date)
);
create table ncci_mue (
  release_id        uuid not null references code_set_releases(id) on delete cascade,
  code              text not null,
  mue_value         int not null check (mue_value >= 0),
  adjudication_indicator char(1) not null check (adjudication_indicator in ('1','2','3')),
  rationale         text,
  primary key (release_id, code)
);

-- Licensed-data connector configuration (e.g. AMA CPT). Credentials are referenced by
-- secret name only; secret values are never stored in the database.
create table licensed_data_sources (
  id             uuid primary key default gen_random_uuid(),
  code_system    text not null references code_systems(key),
  provider       text not null,
  licence_ref    text,
  secret_name    text,
  status         text not null default 'not_configured' check (status in ('not_configured','configured','active','expired')),
  licence_expires_on date,
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------- learning academy
create table courses (
  id              uuid primary key default gen_random_uuid(),
  institution_id  uuid references institutions(id) on delete cascade,   -- null = platform course
  slug            text not null,
  title           text not null,
  track           text not null,               -- e.g. anatomy, icd10cm, hcc, em
  level           text not null check (level in ('beginner','intermediate','advanced')),
  summary         text not null,
  status          text not null default 'draft' check (status in ('draft','published','archived')),
  sort_order      int not null default 0,
  created_by      uuid references users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create unique index courses_slug_scope_idx on courses(coalesce(institution_id, '00000000-0000-0000-0000-000000000000'::uuid), slug);
create trigger courses_touch before update on courses for each row execute function touch_updated_at();

create table lessons (
  id             uuid primary key default gen_random_uuid(),
  course_id      uuid not null references courses(id) on delete cascade,
  slug           text not null,
  title          text not null,
  objectives     text[] not null default '{}',
  body_md        text not null default '',
  est_minutes    int not null default 10 check (est_minutes between 1 and 600),
  sort_order     int not null default 0,
  status         text not null default 'draft' check (status in ('draft','published','archived')),
  unique (course_id, slug)
);

create table lesson_checks (    -- knowledge check items; answer stays server-side
  id           uuid primary key default gen_random_uuid(),
  lesson_id    uuid not null references lessons(id) on delete cascade,
  prompt       text not null,
  choices      jsonb not null,
  answer_index int not null,
  explanation  text not null
);

create table lesson_progress (
  user_id        uuid not null references users(id) on delete cascade,
  lesson_id      uuid not null references lessons(id) on delete cascade,
  institution_id uuid not null references institutions(id) on delete cascade,
  status         text not null check (status in ('started','completed')),
  score          numeric(5,2),
  updated_at     timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table dictionary_terms (
  id           uuid primary key default gen_random_uuid(),
  term         text not null,
  kind         text not null check (kind in ('prefix','suffix','root','anatomy','disease','abbreviation','surgical','diagnostic','medication_class','documentation')),
  definition   text not null,
  example      text,
  related_lesson_slugs text[] not null default '{}',
  unique (term, kind)
);
create index dictionary_terms_trgm_idx on dictionary_terms using gin(term gin_trgm_ops);
