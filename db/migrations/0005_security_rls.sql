-- MedCodeIQ 0005: row-level security, tenant isolation, answer-key protection
-- The application connects as role medcodeiq_app (no BYPASSRLS, not table owner).
-- Each request runs inside a transaction that sets app.user_id, app.institution_id
-- and, for super administrators only, app.is_platform_admin = 'on'.

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'medcodeiq_app') then
    create role medcodeiq_app login noinherit nobypassrls;
  end if;
end $$;

grant usage on schema public to medcodeiq_app;
grant select, insert, update, delete on all tables in schema public to medcodeiq_app;
grant usage, select on all sequences in schema public to medcodeiq_app;
revoke update, delete on audit_trail from medcodeiq_app;
revoke insert, update, delete on allocation_transitions from medcodeiq_app;

-- 1) Strictly tenant-scoped tables: institution_id not null
do $$
declare t text;
begin
  foreach t in array array[
    'users','user_roles','batches','batch_members','activity_logs','project_members',
    'case_allocations','allocation_status_history','coding_submissions','submitted_codes',
    'provider_queries','quality_audits','audit_findings','audit_disputes','capa_actions',
    'lesson_progress','assessment_attempts','internship_enrollments','internship_attendance',
    'internship_daily_logs','certificates','subscriptions','payments','invoices','notifications'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format($p$create policy tenant_isolation on %I
      using (app_is_platform() or institution_id = app_institution())
      with check (app_is_platform() or institution_id = app_institution())$p$, t);
  end loop;
end $$;

-- 2) Shared-or-tenant content: institution_id null = platform content, readable by every tenant,
--    writable only by platform administrators.
do $$
declare t text;
begin
  foreach t in array array['courses','projects','medical_cases','assessments','internship_programs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format($p$create policy read_shared on %I for select
      using (app_is_platform() or institution_id is null or institution_id = app_institution())$p$, t);
    execute format($p$create policy write_own on %I for all
      using (app_is_platform() or (institution_id is not null and institution_id = app_institution()))
      with check (app_is_platform() or (institution_id is not null and institution_id = app_institution()))$p$, t);
  end loop;
end $$;

-- 3) Children of shared content inherit the parent's visibility.
alter table lessons enable row level security; alter table lessons force row level security;
create policy via_parent on lessons using (exists (select 1 from courses c where c.id = course_id));
alter table project_documents enable row level security; alter table project_documents force row level security;
create policy via_parent on project_documents using (exists (select 1 from projects p where p.id = project_id));
alter table clinical_documents enable row level security; alter table clinical_documents force row level security;
create policy via_parent on clinical_documents using (exists (select 1 from medical_cases m where m.id = case_id));
alter table project_error_severity enable row level security; alter table project_error_severity force row level security;
create policy via_parent on project_error_severity using (exists (select 1 from projects p where p.id = project_id));

-- 4) Answer keys: readable only when the server has verified an answer-viewing permission
--    for this transaction (auditor/trainer/admin flows) and set app.answer_access = 'on'.
--    Coders and candidates can never read them, even with a crafted API call.
do $$
declare t text;
begin
  foreach t in array array['reference_answers','assessment_questions','lesson_checks'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format($p$create policy answer_access on %I
      using (app_is_platform() or coalesce(current_setting('app.answer_access', true), '') = 'on')
      with check (app_is_platform())$p$, t);
  end loop;
end $$;
-- Candidates read question stems through this view, which omits answers and explanations.
create view assessment_questions_public with (security_barrier, security_invoker = false) as
  select q.id, q.assessment_id, q.prompt, q.qtype, q.choices, q.points, q.case_id
  from assessment_questions q
  join assessments a on a.id = q.assessment_id
  where a.institution_id is null or a.institution_id = app_institution() or app_is_platform();
create view lesson_checks_public with (security_barrier, security_invoker = false) as
  select lc.id, lc.lesson_id, lc.prompt, lc.choices
  from lesson_checks lc
  join lessons l on l.id = lc.lesson_id
  join courses c on c.id = l.course_id
  where c.institution_id is null or c.institution_id = app_institution() or app_is_platform();
grant select on assessment_questions_public, lesson_checks_public to medcodeiq_app;

-- 5) Global reference data: read for all, write for platform administrators only.
do $$
declare t text;
begin
  foreach t in array array[
    'roles','permissions','role_permissions','code_systems','code_set_releases','codes','code_notes',
    'code_synonyms','index_terms','hcc_mappings','hcc_categories','hcc_hierarchies','hcc_coefficients',
    'ncci_ptp_edits','ncci_mue','licensed_data_sources','dictionary_terms','plans','coupons','error_categories'
  ] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('create policy read_all on %I for select using (true)', t);
    execute format('create policy platform_write on %I for all using (app_is_platform()) with check (app_is_platform())', t);
  end loop;
end $$;

-- 6) Institutions: see your own; platform sees all.
alter table institutions enable row level security; alter table institutions force row level security;
create policy own_institution on institutions
  using (app_is_platform() or id = app_institution())
  with check (app_is_platform());

-- 7) Audit trail: append within your tenant, read your tenant.
alter table audit_trail enable row level security; alter table audit_trail force row level security;
create policy audit_read on audit_trail for select using (app_is_platform() or institution_id = app_institution());
create policy audit_append on audit_trail for insert with check (app_is_platform() or institution_id = app_institution());

-- 8) Sessions/tokens: a user sees only their own; lookups before identity is known go through
--    the SECURITY DEFINER functions below, which return the minimum needed.
do $$
declare t text;
begin
  foreach t in array array['sessions','auth_tokens'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('create policy own_rows on %I using (app_is_platform() or user_id = app_user()) with check (app_is_platform() or user_id = app_user())', t);
  end loop;
end $$;
alter table webhook_events enable row level security; alter table webhook_events force row level security;
create policy platform_only on webhook_events using (app_is_platform()) with check (app_is_platform());

-- ---------------------------------------------------------------- auth functions
create or replace function auth_find_user_for_login(p_email text)
returns table(id uuid, institution_id uuid, password_hash text, status text, locked_until timestamptz)
language sql security definer set search_path = public stable as $$
  select u.id, u.institution_id, u.password_hash, u.status, u.locked_until
  from users u where u.email = p_email::citext
$$;

create or replace function auth_record_login(p_user uuid, p_success boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_success then
    update users set failed_logins = 0, locked_until = null, last_login_at = now() where id = p_user;
  else
    update users set failed_logins = failed_logins + 1,
      locked_until = case when failed_logins + 1 >= 5 then now() + interval '15 minutes' else locked_until end
    where id = p_user;
  end if;
end $$;

create or replace function auth_create_session(p_user uuid, p_token_hash bytea, p_ttl_hours int, p_ip inet, p_ua text)
returns uuid language sql security definer set search_path = public as $$
  insert into sessions(user_id, token_hash, expires_at, ip, user_agent)
  values (p_user, p_token_hash, now() + make_interval(hours => p_ttl_hours), p_ip, left(p_ua, 300))
  returning id
$$;

create or replace function auth_resolve_session(p_token_hash bytea)
returns table(session_id uuid, user_id uuid, institution_id uuid, email text, full_name text, roles text[], is_demo boolean)
language sql security definer set search_path = public as $$
  update sessions s set last_seen_at = now()
  from users u
  where s.token_hash = p_token_hash and s.revoked_at is null and s.expires_at > now()
    and u.id = s.user_id and u.status = 'active'
  returning s.id, u.id, u.institution_id, u.email::text, u.full_name,
    array(select role_key from user_roles r where r.user_id = u.id order by role_key), u.is_demo
$$;

create or replace function auth_revoke_session(p_token_hash bytea)
returns void language sql security definer set search_path = public as $$
  update sessions set revoked_at = now() where token_hash = p_token_hash and revoked_at is null
$$;

create or replace function rate_limit_hit(p_bucket text, p_window_sec int, p_limit int)
returns boolean language plpgsql security definer set search_path = public as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_sec) * p_window_sec);
        n int;
begin
  insert into rate_limits(bucket, window_start, hits) values (p_bucket, w, 1)
  on conflict (bucket, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  delete from rate_limits where window_start < now() - interval '1 day';
  return n <= p_limit;
end $$;

revoke all on function auth_find_user_for_login(text), auth_record_login(uuid, boolean),
  auth_create_session(uuid, bytea, int, inet, text), auth_resolve_session(bytea),
  auth_revoke_session(bytea), rate_limit_hit(text, int, int) from public;
grant execute on function auth_find_user_for_login(text), auth_record_login(uuid, boolean),
  auth_create_session(uuid, bytea, int, inet, text), auth_resolve_session(bytea),
  auth_revoke_session(bytea), rate_limit_hit(text, int, int) to medcodeiq_app;
revoke all on rate_limits from medcodeiq_app;
