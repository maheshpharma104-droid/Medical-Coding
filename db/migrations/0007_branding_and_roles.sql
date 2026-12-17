-- 0007: centralised branding configuration and the roles added by the December 2026 specification
create table branding_settings (
  id                    uuid primary key default gen_random_uuid(),
  institution_id        uuid references institutions(id) on delete cascade,   -- null = platform default
  app_name              text not null check (length(app_name) between 2 and 60),
  company_name          text check (length(company_name) <= 80),
  tagline               text check (length(tagline) <= 120),
  logo_data_url         text check (logo_data_url is null or (length(logo_data_url) <= 400000
                          and logo_data_url ~ '^data:image/(png|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$')),
  primary_color         text not null check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  primary_hover         text not null check (primary_hover ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color          text not null check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  highlight_color       text not null check (highlight_color ~ '^#[0-9A-Fa-f]{6}$'),
  login_headline        text check (length(login_headline) <= 160),
  login_subtext         text check (length(login_subtext) <= 400),
  certificate_signatory text check (length(certificate_signatory) <= 120),
  certificate_title     text check (length(certificate_title) <= 120),
  report_footer         text check (length(report_footer) <= 300),
  email_footer          text check (length(email_footer) <= 300),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  updated_by            uuid references users(id) on delete set null
);
create unique index branding_one_per_scope on branding_settings (coalesce(institution_id, '00000000-0000-0000-0000-000000000000'::uuid));

alter table branding_settings enable row level security;
alter table branding_settings force row level security;
create policy read_shared on branding_settings for select
  using (app_is_platform() or institution_id is null or institution_id = app_institution());
create policy write_own on branding_settings for all
  using (app_is_platform() or (institution_id is not null and institution_id = app_institution()))
  with check (app_is_platform() or (institution_id is not null and institution_id = app_institution()));
grant select, insert, update, delete on branding_settings to medcodeiq_app;
