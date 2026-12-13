-- MedCodeIQ 0006: coding workspace support
alter table coding_submissions
  add column validation jsonb,
  add column validated_at timestamptz,
  add column auto_score jsonb,          -- preliminary comparison with the reference answer (not a QA audit)
  add column updated_at timestamptz not null default now();

alter table case_allocations add column last_saved_at timestamptz;

-- Allow resuming from hold or query back to work, and returning a submitted case for rework in demos
insert into allocation_transitions values ('submitted','rework_required') on conflict do nothing;
