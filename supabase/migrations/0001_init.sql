-- Jotno 0001_init: schema, indexes, pgvector, row level security, audit triggers.
-- Each row keeps the Zod-validated entity in "data" (jsonb). The columns beside it are generated from "data" for indexes and joins.
-- Safe to run twice. Run it on Supabase Postgres (it uses auth.jwt() and the authenticated role).

create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------
-- Organisations. tenant_id equals id so one policy shape fits every table
create table if not exists public.tenants (
  id text primary key,
  tenant_id text not null check (tenant_id = id),
  data jsonb not null,
  name text generated always as (data->>'name') stored,
  status text generated always as (data->>'status') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tenants_tenant_idx on public.tenants (tenant_id, created_at desc);

-- Staff profiles. P2
create table if not exists public.users (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  role text generated always as (data->>'role') stored,
  area text generated always as (data->>'area') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists users_tenant_idx on public.users (tenant_id, created_at desc);

-- Which signed-in user belongs to which tenant, and in which role
create table if not exists public.memberships (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  user_id uuid not null,
  role text not null check (role in ('chw','supervisor','platform_admin','auditor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists memberships_tenant_idx on public.memberships (tenant_id, created_at desc);

-- Household register. P2
create table if not exists public.households (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  village text generated always as (data->>'village') stored,
  chw_id text generated always as (data->>'chwId') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists households_tenant_idx on public.households (tenant_id, created_at desc);

-- People in a household. P3
create table if not exists public.members (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  household_id text generated always as (data->>'householdId') stored,
  confidential boolean generated always as ((data->>'confidential')::boolean) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists members_tenant_idx on public.members (tenant_id, created_at desc);

-- Pregnancy register. P3
create table if not exists public.pregnancies (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  member_id text generated always as (data->>'memberId') stored,
  risk text generated always as (data->>'risk') stored,
  edd text generated always as (data->>'edd') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists pregnancies_tenant_idx on public.pregnancies (tenant_id, created_at desc);

-- Home visits. P3
create table if not exists public.visits (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  household_id text generated always as (data->>'householdId') stored,
  member_id text generated always as (data->>'memberId') stored,
  visit_date text generated always as (data->>'date') stored,
  level text generated always as (data->>'level') stored,
  score numeric generated always as ((data->>'score')::numeric) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists visits_tenant_idx on public.visits (tenant_id, created_at desc);

-- Voice note transcripts. Audio is not kept. P3
create table if not exists public.voice_notes (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  visit_id text generated always as (data->>'visitId') stored,
  transcript_status text generated always as (data->>'status') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists voice_notes_tenant_idx on public.voice_notes (tenant_id, created_at desc);

-- One row per reading set. P3
create table if not exists public.vitals (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  visit_id text generated always as (data->>'visitId') stored,
  member_id text generated always as (data->>'memberId') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vitals_tenant_idx on public.vitals (tenant_id, created_at desc);

-- Doses due and given. P3
create table if not exists public.vaccinations (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  member_id text generated always as (data->>'memberId') stored,
  code text generated always as (data->>'code') stored,
  due_date text generated always as (data->>'dueDate') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vaccinations_tenant_idx on public.vaccinations (tenant_id, created_at desc);

-- Triage results with reasons. P3
create table if not exists public.triage_cases (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  visit_id text generated always as (data->>'visitId') stored,
  member_id text generated always as (data->>'memberId') stored,
  level text generated always as (data->>'level') stored,
  score numeric generated always as ((data->>'score')::numeric) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists triage_cases_tenant_idx on public.triage_cases (tenant_id, created_at desc);

-- Referral slips and their status history. P3
create table if not exists public.referrals (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  member_id text generated always as (data->>'memberId') stored,
  facility_id text generated always as (data->>'facilityId') stored,
  status text generated always as (data->>'status') stored,
  level text generated always as (data->>'level') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists referrals_tenant_idx on public.referrals (tenant_id, created_at desc);

-- Hospitals and clinics. P0
create table if not exists public.facilities (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  kind text generated always as (data->>'kind') stored,
  is_open boolean generated always as ((data->>'open')::boolean) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists facilities_tenant_idx on public.facilities (tenant_id, created_at desc);

-- Stock on hand. P1
create table if not exists public.medicines (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  name text generated always as (data->>'name') stored,
  expiry text generated always as (data->>'expiry') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists medicines_tenant_idx on public.medicines (tenant_id, created_at desc);

-- Issue, receive, request, discard. P1
create table if not exists public.stock_movements (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  medicine_id text generated always as (data->>'medicineId') stored,
  kind text generated always as (data->>'kind') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists stock_movements_tenant_idx on public.stock_movements (tenant_id, created_at desc);

-- Ordered daily route. P2
create table if not exists public.visit_plans (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  chw_id text generated always as (data->>'chwId') stored,
  household_id text generated always as (data->>'householdId') stored,
  status text generated always as (data->>'status') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists visit_plans_tenant_idx on public.visit_plans (tenant_id, created_at desc);

-- Weekly reports. P1
create table if not exists public.supervisor_reports (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  period_end text generated always as (data->>'periodEnd') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists supervisor_reports_tenant_idx on public.supervisor_reports (tenant_id, created_at desc);

-- Outbox items received from phones. P2
create table if not exists public.sync_queue (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  entity text generated always as (data->>'entity') stored,
  entity_id text generated always as (data->>'entityId') stored,
  status text generated always as (data->>'status') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sync_queue_tenant_idx on public.sync_queue (tenant_id, created_at desc);

-- Every agent run, with redacted input. P1
create table if not exists public.agent_runs (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  agent text generated always as (data->>'agent') stored,
  decision text generated always as (data->>'decision') stored,
  fallback boolean generated always as ((data->>'fallback')::boolean) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists agent_runs_tenant_idx on public.agent_runs (tenant_id, created_at desc);

-- Enable switch and autonomy level per agent per tenant
create table if not exists public.agent_settings (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  agent text generated always as (data->>'agent') stored,
  autonomy text generated always as (data->>'autonomy') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists agent_settings_tenant_idx on public.agent_settings (tenant_id, created_at desc);

-- Long-term memory with source and confidence. P2
create table if not exists public.memory_facts (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  scope text generated always as (data->>'scope') stored,
  subject text generated always as (data->>'subject') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists memory_facts_tenant_idx on public.memory_facts (tenant_id, created_at desc);

-- Protocol documents. P0
create table if not exists public.kb_documents (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  title text generated always as (data->>'title') stored,
  source text generated always as (data->>'source') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kb_documents_tenant_idx on public.kb_documents (tenant_id, created_at desc);

-- Protocol chunks with embeddings. P0
create table if not exists public.kb_chunks (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  embedding extensions.vector(768),
  document_id text generated always as (data->>'docId') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists kb_chunks_tenant_idx on public.kb_chunks (tenant_id, created_at desc);

-- Consent per person and purpose. P2
create table if not exists public.consents (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  member_id text generated always as (data->>'memberId') stored,
  purpose text generated always as (data->>'purpose') stored,
  granted boolean generated always as ((data->>'granted')::boolean) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists consents_tenant_idx on public.consents (tenant_id, created_at desc);

-- Trigger, conditions, actions
create table if not exists public.automations (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  trigger_type text generated always as (data->>'trigger') stored,
  enabled boolean generated always as ((data->>'enabled')::boolean) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists automations_tenant_idx on public.automations (tenant_id, created_at desc);

-- Run history of the rules engine
create table if not exists public.automation_runs (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  automation_id text generated always as (data->>'automationId') stored,
  event_id text generated always as (data->>'eventId') stored,
  result text generated always as (data->>'result') stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists automation_runs_tenant_idx on public.automation_runs (tenant_id, created_at desc);

-- Feature flags and kill switches per tenant
create table if not exists public.feature_flags (
  id text primary key,
  tenant_id text not null,
  data jsonb not null,
  flag text generated always as (data->>'flag') stored,
  enabled boolean generated always as ((data->>'enabled')::boolean) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists feature_flags_tenant_idx on public.feature_flags (tenant_id, created_at desc);

-- Append-only application audit log. The SHA-256 chain is computed by the app (src/lib/audit.ts).
create table if not exists public.audit_events (
  seq bigserial primary key,
  tenant_id text not null,
  data jsonb not null,
  prev_hash text not null check (length(prev_hash) = 64),
  hash text not null check (length(hash) = 64),
  linked boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists audit_events_tenant_idx on public.audit_events (tenant_id, seq desc);

-- Append-only record of direct row changes on sensitive tables. Stores a fingerprint, never the health data itself.
create table if not exists public.row_changes (
  seq bigserial primary key,
  tenant_id text not null,
  table_name text not null,
  row_id text not null,
  operation text not null,
  actor text,
  row_sha256 text not null,
  created_at timestamptz not null default now()
);
create index if not exists row_changes_tenant_idx on public.row_changes (tenant_id, seq desc);

-- ---------- extra indexes ----------
create index if not exists members_household_idx on public.members (tenant_id, household_id);
create index if not exists visits_member_idx on public.visits (tenant_id, member_id);
create index if not exists visits_level_idx on public.visits (tenant_id, level);
create index if not exists vaccinations_due_idx on public.vaccinations (tenant_id, due_date);
create index if not exists referrals_status_idx on public.referrals (tenant_id, status);
create index if not exists agent_runs_agent_idx on public.agent_runs (tenant_id, agent);
create unique index if not exists memberships_user_idx on public.memberships (tenant_id, user_id);
create unique index if not exists automation_runs_once_idx on public.automation_runs (tenant_id, automation_id, event_id) where result = 'executed';
create index if not exists kb_chunks_embedding_idx on public.kb_chunks using hnsw (embedding extensions.vector_cosine_ops);

-- ---------- access helpers ----------
-- Tenant from the signed token (app_metadata cannot be edited by the user), or from a membership row.
create or replace function public.has_tenant_access(p_tenant text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'tenant_id') = p_tenant, false)
      or exists (select 1 from public.memberships m where m.tenant_id = p_tenant and m.user_id = auth.uid());
$$;

create or replace function public.has_tenant_role(p_tenant text, p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'tenant_id') = p_tenant
               and (auth.jwt() -> 'app_metadata' ->> 'role') = any (p_roles), false)
      or exists (select 1 from public.memberships m where m.tenant_id = p_tenant and m.user_id = auth.uid() and m.role = any (p_roles));
$$;
revoke all on function public.has_tenant_access(text) from public;
revoke all on function public.has_tenant_role(text, text[]) from public;
grant execute on function public.has_tenant_access(text) to authenticated, service_role;
grant execute on function public.has_tenant_role(text, text[]) to authenticated, service_role;

-- ---------- row level security: every table, on and forced ----------
alter table public.tenants enable row level security;
alter table public.tenants force row level security;
revoke all on public.tenants from anon;
grant select, insert, update, delete on public.tenants to authenticated, service_role;
drop policy if exists tenants_tenant_read on public.tenants;
create policy tenants_tenant_read on public.tenants for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists tenants_tenant_insert on public.tenants;
create policy tenants_tenant_insert on public.tenants for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists tenants_tenant_update on public.tenants;
create policy tenants_tenant_update on public.tenants for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists tenants_tenant_delete on public.tenants;
create policy tenants_tenant_delete on public.tenants for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.users enable row level security;
alter table public.users force row level security;
revoke all on public.users from anon;
grant select, insert, update, delete on public.users to authenticated, service_role;
drop policy if exists users_tenant_read on public.users;
create policy users_tenant_read on public.users for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists users_tenant_insert on public.users;
create policy users_tenant_insert on public.users for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists users_tenant_update on public.users;
create policy users_tenant_update on public.users for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists users_tenant_delete on public.users;
create policy users_tenant_delete on public.users for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.memberships enable row level security;
alter table public.memberships force row level security;
revoke all on public.memberships from anon;
grant select, insert, update, delete on public.memberships to authenticated, service_role;
drop policy if exists memberships_tenant_read on public.memberships;
create policy memberships_tenant_read on public.memberships for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists memberships_tenant_insert on public.memberships;
create policy memberships_tenant_insert on public.memberships for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists memberships_tenant_update on public.memberships;
create policy memberships_tenant_update on public.memberships for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists memberships_tenant_delete on public.memberships;
create policy memberships_tenant_delete on public.memberships for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.households enable row level security;
alter table public.households force row level security;
revoke all on public.households from anon;
grant select, insert, update, delete on public.households to authenticated, service_role;
drop policy if exists households_tenant_read on public.households;
create policy households_tenant_read on public.households for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists households_tenant_insert on public.households;
create policy households_tenant_insert on public.households for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists households_tenant_update on public.households;
create policy households_tenant_update on public.households for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists households_tenant_delete on public.households;
create policy households_tenant_delete on public.households for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.members enable row level security;
alter table public.members force row level security;
revoke all on public.members from anon;
grant select, insert, update, delete on public.members to authenticated, service_role;
drop policy if exists members_tenant_read on public.members;
create policy members_tenant_read on public.members for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists members_tenant_insert on public.members;
create policy members_tenant_insert on public.members for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists members_tenant_update on public.members;
create policy members_tenant_update on public.members for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists members_tenant_delete on public.members;
create policy members_tenant_delete on public.members for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.pregnancies enable row level security;
alter table public.pregnancies force row level security;
revoke all on public.pregnancies from anon;
grant select, insert, update, delete on public.pregnancies to authenticated, service_role;
drop policy if exists pregnancies_tenant_read on public.pregnancies;
create policy pregnancies_tenant_read on public.pregnancies for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists pregnancies_tenant_insert on public.pregnancies;
create policy pregnancies_tenant_insert on public.pregnancies for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists pregnancies_tenant_update on public.pregnancies;
create policy pregnancies_tenant_update on public.pregnancies for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists pregnancies_tenant_delete on public.pregnancies;
create policy pregnancies_tenant_delete on public.pregnancies for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.visits enable row level security;
alter table public.visits force row level security;
revoke all on public.visits from anon;
grant select, insert, update, delete on public.visits to authenticated, service_role;
drop policy if exists visits_tenant_read on public.visits;
create policy visits_tenant_read on public.visits for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists visits_tenant_insert on public.visits;
create policy visits_tenant_insert on public.visits for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists visits_tenant_update on public.visits;
create policy visits_tenant_update on public.visits for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists visits_tenant_delete on public.visits;
create policy visits_tenant_delete on public.visits for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.voice_notes enable row level security;
alter table public.voice_notes force row level security;
revoke all on public.voice_notes from anon;
grant select, insert, update, delete on public.voice_notes to authenticated, service_role;
drop policy if exists voice_notes_tenant_read on public.voice_notes;
create policy voice_notes_tenant_read on public.voice_notes for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists voice_notes_tenant_insert on public.voice_notes;
create policy voice_notes_tenant_insert on public.voice_notes for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists voice_notes_tenant_update on public.voice_notes;
create policy voice_notes_tenant_update on public.voice_notes for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists voice_notes_tenant_delete on public.voice_notes;
create policy voice_notes_tenant_delete on public.voice_notes for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.vitals enable row level security;
alter table public.vitals force row level security;
revoke all on public.vitals from anon;
grant select, insert, update, delete on public.vitals to authenticated, service_role;
drop policy if exists vitals_tenant_read on public.vitals;
create policy vitals_tenant_read on public.vitals for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists vitals_tenant_insert on public.vitals;
create policy vitals_tenant_insert on public.vitals for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists vitals_tenant_update on public.vitals;
create policy vitals_tenant_update on public.vitals for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists vitals_tenant_delete on public.vitals;
create policy vitals_tenant_delete on public.vitals for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.vaccinations enable row level security;
alter table public.vaccinations force row level security;
revoke all on public.vaccinations from anon;
grant select, insert, update, delete on public.vaccinations to authenticated, service_role;
drop policy if exists vaccinations_tenant_read on public.vaccinations;
create policy vaccinations_tenant_read on public.vaccinations for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists vaccinations_tenant_insert on public.vaccinations;
create policy vaccinations_tenant_insert on public.vaccinations for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists vaccinations_tenant_update on public.vaccinations;
create policy vaccinations_tenant_update on public.vaccinations for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists vaccinations_tenant_delete on public.vaccinations;
create policy vaccinations_tenant_delete on public.vaccinations for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.triage_cases enable row level security;
alter table public.triage_cases force row level security;
revoke all on public.triage_cases from anon;
grant select, insert, update, delete on public.triage_cases to authenticated, service_role;
drop policy if exists triage_cases_tenant_read on public.triage_cases;
create policy triage_cases_tenant_read on public.triage_cases for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists triage_cases_tenant_insert on public.triage_cases;
create policy triage_cases_tenant_insert on public.triage_cases for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists triage_cases_tenant_update on public.triage_cases;
create policy triage_cases_tenant_update on public.triage_cases for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists triage_cases_tenant_delete on public.triage_cases;
create policy triage_cases_tenant_delete on public.triage_cases for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.referrals enable row level security;
alter table public.referrals force row level security;
revoke all on public.referrals from anon;
grant select, insert, update, delete on public.referrals to authenticated, service_role;
drop policy if exists referrals_tenant_read on public.referrals;
create policy referrals_tenant_read on public.referrals for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists referrals_tenant_insert on public.referrals;
create policy referrals_tenant_insert on public.referrals for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists referrals_tenant_update on public.referrals;
create policy referrals_tenant_update on public.referrals for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists referrals_tenant_delete on public.referrals;
create policy referrals_tenant_delete on public.referrals for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.facilities enable row level security;
alter table public.facilities force row level security;
revoke all on public.facilities from anon;
grant select, insert, update, delete on public.facilities to authenticated, service_role;
drop policy if exists facilities_tenant_read on public.facilities;
create policy facilities_tenant_read on public.facilities for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists facilities_tenant_insert on public.facilities;
create policy facilities_tenant_insert on public.facilities for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists facilities_tenant_update on public.facilities;
create policy facilities_tenant_update on public.facilities for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists facilities_tenant_delete on public.facilities;
create policy facilities_tenant_delete on public.facilities for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.medicines enable row level security;
alter table public.medicines force row level security;
revoke all on public.medicines from anon;
grant select, insert, update, delete on public.medicines to authenticated, service_role;
drop policy if exists medicines_tenant_read on public.medicines;
create policy medicines_tenant_read on public.medicines for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists medicines_tenant_insert on public.medicines;
create policy medicines_tenant_insert on public.medicines for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists medicines_tenant_update on public.medicines;
create policy medicines_tenant_update on public.medicines for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists medicines_tenant_delete on public.medicines;
create policy medicines_tenant_delete on public.medicines for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.stock_movements enable row level security;
alter table public.stock_movements force row level security;
revoke all on public.stock_movements from anon;
grant select, insert, update, delete on public.stock_movements to authenticated, service_role;
drop policy if exists stock_movements_tenant_read on public.stock_movements;
create policy stock_movements_tenant_read on public.stock_movements for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists stock_movements_tenant_insert on public.stock_movements;
create policy stock_movements_tenant_insert on public.stock_movements for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists stock_movements_tenant_update on public.stock_movements;
create policy stock_movements_tenant_update on public.stock_movements for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists stock_movements_tenant_delete on public.stock_movements;
create policy stock_movements_tenant_delete on public.stock_movements for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.visit_plans enable row level security;
alter table public.visit_plans force row level security;
revoke all on public.visit_plans from anon;
grant select, insert, update, delete on public.visit_plans to authenticated, service_role;
drop policy if exists visit_plans_tenant_read on public.visit_plans;
create policy visit_plans_tenant_read on public.visit_plans for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists visit_plans_tenant_insert on public.visit_plans;
create policy visit_plans_tenant_insert on public.visit_plans for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists visit_plans_tenant_update on public.visit_plans;
create policy visit_plans_tenant_update on public.visit_plans for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists visit_plans_tenant_delete on public.visit_plans;
create policy visit_plans_tenant_delete on public.visit_plans for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.supervisor_reports enable row level security;
alter table public.supervisor_reports force row level security;
revoke all on public.supervisor_reports from anon;
grant select, insert, update, delete on public.supervisor_reports to authenticated, service_role;
drop policy if exists supervisor_reports_tenant_read on public.supervisor_reports;
create policy supervisor_reports_tenant_read on public.supervisor_reports for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists supervisor_reports_tenant_insert on public.supervisor_reports;
create policy supervisor_reports_tenant_insert on public.supervisor_reports for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists supervisor_reports_tenant_update on public.supervisor_reports;
create policy supervisor_reports_tenant_update on public.supervisor_reports for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists supervisor_reports_tenant_delete on public.supervisor_reports;
create policy supervisor_reports_tenant_delete on public.supervisor_reports for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.sync_queue enable row level security;
alter table public.sync_queue force row level security;
revoke all on public.sync_queue from anon;
grant select, insert, update, delete on public.sync_queue to authenticated, service_role;
drop policy if exists sync_queue_tenant_read on public.sync_queue;
create policy sync_queue_tenant_read on public.sync_queue for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists sync_queue_tenant_insert on public.sync_queue;
create policy sync_queue_tenant_insert on public.sync_queue for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists sync_queue_tenant_update on public.sync_queue;
create policy sync_queue_tenant_update on public.sync_queue for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists sync_queue_tenant_delete on public.sync_queue;
create policy sync_queue_tenant_delete on public.sync_queue for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.agent_runs enable row level security;
alter table public.agent_runs force row level security;
revoke all on public.agent_runs from anon;
grant select, insert, update, delete on public.agent_runs to authenticated, service_role;
drop policy if exists agent_runs_tenant_read on public.agent_runs;
create policy agent_runs_tenant_read on public.agent_runs for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists agent_runs_tenant_insert on public.agent_runs;
create policy agent_runs_tenant_insert on public.agent_runs for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists agent_runs_tenant_update on public.agent_runs;
create policy agent_runs_tenant_update on public.agent_runs for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists agent_runs_tenant_delete on public.agent_runs;
create policy agent_runs_tenant_delete on public.agent_runs for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.agent_settings enable row level security;
alter table public.agent_settings force row level security;
revoke all on public.agent_settings from anon;
grant select, insert, update, delete on public.agent_settings to authenticated, service_role;
drop policy if exists agent_settings_tenant_read on public.agent_settings;
create policy agent_settings_tenant_read on public.agent_settings for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists agent_settings_tenant_insert on public.agent_settings;
create policy agent_settings_tenant_insert on public.agent_settings for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists agent_settings_tenant_update on public.agent_settings;
create policy agent_settings_tenant_update on public.agent_settings for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists agent_settings_tenant_delete on public.agent_settings;
create policy agent_settings_tenant_delete on public.agent_settings for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.memory_facts enable row level security;
alter table public.memory_facts force row level security;
revoke all on public.memory_facts from anon;
grant select, insert, update, delete on public.memory_facts to authenticated, service_role;
drop policy if exists memory_facts_tenant_read on public.memory_facts;
create policy memory_facts_tenant_read on public.memory_facts for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists memory_facts_tenant_insert on public.memory_facts;
create policy memory_facts_tenant_insert on public.memory_facts for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists memory_facts_tenant_update on public.memory_facts;
create policy memory_facts_tenant_update on public.memory_facts for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists memory_facts_tenant_delete on public.memory_facts;
create policy memory_facts_tenant_delete on public.memory_facts for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.kb_documents enable row level security;
alter table public.kb_documents force row level security;
revoke all on public.kb_documents from anon;
grant select, insert, update, delete on public.kb_documents to authenticated, service_role;
drop policy if exists kb_documents_tenant_read on public.kb_documents;
create policy kb_documents_tenant_read on public.kb_documents for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists kb_documents_tenant_insert on public.kb_documents;
create policy kb_documents_tenant_insert on public.kb_documents for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists kb_documents_tenant_update on public.kb_documents;
create policy kb_documents_tenant_update on public.kb_documents for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists kb_documents_tenant_delete on public.kb_documents;
create policy kb_documents_tenant_delete on public.kb_documents for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.kb_chunks enable row level security;
alter table public.kb_chunks force row level security;
revoke all on public.kb_chunks from anon;
grant select, insert, update, delete on public.kb_chunks to authenticated, service_role;
drop policy if exists kb_chunks_tenant_read on public.kb_chunks;
create policy kb_chunks_tenant_read on public.kb_chunks for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists kb_chunks_tenant_insert on public.kb_chunks;
create policy kb_chunks_tenant_insert on public.kb_chunks for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists kb_chunks_tenant_update on public.kb_chunks;
create policy kb_chunks_tenant_update on public.kb_chunks for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists kb_chunks_tenant_delete on public.kb_chunks;
create policy kb_chunks_tenant_delete on public.kb_chunks for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.consents enable row level security;
alter table public.consents force row level security;
revoke all on public.consents from anon;
grant select, insert, update, delete on public.consents to authenticated, service_role;
drop policy if exists consents_tenant_read on public.consents;
create policy consents_tenant_read on public.consents for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists consents_tenant_insert on public.consents;
create policy consents_tenant_insert on public.consents for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists consents_tenant_update on public.consents;
create policy consents_tenant_update on public.consents for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists consents_tenant_delete on public.consents;
create policy consents_tenant_delete on public.consents for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.automations enable row level security;
alter table public.automations force row level security;
revoke all on public.automations from anon;
grant select, insert, update, delete on public.automations to authenticated, service_role;
drop policy if exists automations_tenant_read on public.automations;
create policy automations_tenant_read on public.automations for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists automations_tenant_insert on public.automations;
create policy automations_tenant_insert on public.automations for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['supervisor','platform_admin'])));
drop policy if exists automations_tenant_update on public.automations;
create policy automations_tenant_update on public.automations for update to authenticated using ((select public.has_tenant_role(tenant_id, array['supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['supervisor','platform_admin'])));
drop policy if exists automations_tenant_delete on public.automations;
create policy automations_tenant_delete on public.automations for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.automation_runs enable row level security;
alter table public.automation_runs force row level security;
revoke all on public.automation_runs from anon;
grant select, insert, update, delete on public.automation_runs to authenticated, service_role;
drop policy if exists automation_runs_tenant_read on public.automation_runs;
create policy automation_runs_tenant_read on public.automation_runs for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists automation_runs_tenant_insert on public.automation_runs;
create policy automation_runs_tenant_insert on public.automation_runs for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists automation_runs_tenant_update on public.automation_runs;
create policy automation_runs_tenant_update on public.automation_runs for update to authenticated using ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['chw','supervisor','platform_admin'])));
drop policy if exists automation_runs_tenant_delete on public.automation_runs;
create policy automation_runs_tenant_delete on public.automation_runs for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.feature_flags enable row level security;
alter table public.feature_flags force row level security;
revoke all on public.feature_flags from anon;
grant select, insert, update, delete on public.feature_flags to authenticated, service_role;
drop policy if exists feature_flags_tenant_read on public.feature_flags;
create policy feature_flags_tenant_read on public.feature_flags for select to authenticated using ((select public.has_tenant_access(tenant_id)));
drop policy if exists feature_flags_tenant_insert on public.feature_flags;
create policy feature_flags_tenant_insert on public.feature_flags for insert to authenticated with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists feature_flags_tenant_update on public.feature_flags;
create policy feature_flags_tenant_update on public.feature_flags for update to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin']))) with check ((select public.has_tenant_role(tenant_id, array['platform_admin'])));
drop policy if exists feature_flags_tenant_delete on public.feature_flags;
create policy feature_flags_tenant_delete on public.feature_flags for delete to authenticated using ((select public.has_tenant_role(tenant_id, array['platform_admin'])));

alter table public.audit_events enable row level security;
alter table public.audit_events force row level security;
revoke all on public.audit_events from anon, authenticated;
grant select on public.audit_events to authenticated;
grant select, insert on public.audit_events to service_role;
grant usage on sequence public.audit_events_seq_seq to service_role;
drop policy if exists audit_events_tenant_read on public.audit_events;
create policy audit_events_tenant_read on public.audit_events for select to authenticated using ((select public.has_tenant_role(tenant_id, array['supervisor','platform_admin','auditor'])));

alter table public.row_changes enable row level security;
alter table public.row_changes force row level security;
revoke all on public.row_changes from anon, authenticated;
grant select on public.row_changes to authenticated;
grant select, insert on public.row_changes to service_role;
grant usage on sequence public.row_changes_seq_seq to service_role;
drop policy if exists row_changes_tenant_read on public.row_changes;
create policy row_changes_tenant_read on public.row_changes for select to authenticated using ((select public.has_tenant_role(tenant_id, array['supervisor','platform_admin','auditor'])));

-- ---------- append-only and chain checks ----------
create or replace function public.reject_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception '% is append-only: % is not allowed', tg_table_name, tg_op;
end $$;

drop trigger if exists audit_events_append_only on public.audit_events;
create trigger audit_events_append_only before update or delete on public.audit_events for each row execute function public.reject_change();
drop trigger if exists audit_events_no_truncate on public.audit_events;
create trigger audit_events_no_truncate before truncate on public.audit_events for each statement execute function public.reject_change();
drop trigger if exists row_changes_append_only on public.row_changes;
create trigger row_changes_append_only before update or delete on public.row_changes for each row execute function public.reject_change();
drop trigger if exists row_changes_no_truncate on public.row_changes;
create trigger row_changes_no_truncate before truncate on public.row_changes for each statement execute function public.reject_change();

-- Compares prev_hash with the last stored hash. A mismatch is stored with linked = false instead of being dropped:
-- losing evidence is worse than flagging a break. A new server instance starts a new segment this way.
create or replace function public.check_audit_chain() returns trigger language plpgsql security definer set search_path = '' as $$
declare last_hash text;
begin
  perform pg_advisory_xact_lock(hashtext('audit:' || new.tenant_id));
  if new.data->>'hash' is distinct from new.hash or new.data->>'prevHash' is distinct from new.prev_hash then
    raise exception 'audit event hash columns do not match the event body';
  end if;
  select hash into last_hash from public.audit_events where tenant_id = new.tenant_id order by seq desc limit 1;
  new.linked := last_hash is null or last_hash = new.prev_hash;
  return new;
end $$;
drop trigger if exists audit_events_chain on public.audit_events;
create trigger audit_events_chain before insert on public.audit_events for each row execute function public.check_audit_chain();

-- ---------- audit trigger on sensitive tables ----------
create or replace function public.record_row_change() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if tg_op = 'DELETE' then r := old; else r := new; end if;
  insert into public.row_changes (tenant_id, table_name, row_id, operation, actor, row_sha256)
  values (r.tenant_id, tg_table_name, r.id, tg_op, coalesce(auth.uid()::text, current_user), encode(sha256(convert_to(r.data::text, 'UTF8')), 'hex'));
  return null;
end $$;
drop trigger if exists members_row_audit on public.members;
create trigger members_row_audit after insert or update or delete on public.members for each row execute function public.record_row_change();
drop trigger if exists pregnancies_row_audit on public.pregnancies;
create trigger pregnancies_row_audit after insert or update or delete on public.pregnancies for each row execute function public.record_row_change();
drop trigger if exists visits_row_audit on public.visits;
create trigger visits_row_audit after insert or update or delete on public.visits for each row execute function public.record_row_change();
drop trigger if exists voice_notes_row_audit on public.voice_notes;
create trigger voice_notes_row_audit after insert or update or delete on public.voice_notes for each row execute function public.record_row_change();
drop trigger if exists vitals_row_audit on public.vitals;
create trigger vitals_row_audit after insert or update or delete on public.vitals for each row execute function public.record_row_change();
drop trigger if exists vaccinations_row_audit on public.vaccinations;
create trigger vaccinations_row_audit after insert or update or delete on public.vaccinations for each row execute function public.record_row_change();
drop trigger if exists triage_cases_row_audit on public.triage_cases;
create trigger triage_cases_row_audit after insert or update or delete on public.triage_cases for each row execute function public.record_row_change();
drop trigger if exists referrals_row_audit on public.referrals;
create trigger referrals_row_audit after insert or update or delete on public.referrals for each row execute function public.record_row_change();
drop trigger if exists consents_row_audit on public.consents;
create trigger consents_row_audit after insert or update or delete on public.consents for each row execute function public.record_row_change();

-- ---------- updated_at ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists tenants_touch on public.tenants;
create trigger tenants_touch before update on public.tenants for each row execute function public.touch_updated_at();
drop trigger if exists users_touch on public.users;
create trigger users_touch before update on public.users for each row execute function public.touch_updated_at();
drop trigger if exists memberships_touch on public.memberships;
create trigger memberships_touch before update on public.memberships for each row execute function public.touch_updated_at();
drop trigger if exists households_touch on public.households;
create trigger households_touch before update on public.households for each row execute function public.touch_updated_at();
drop trigger if exists members_touch on public.members;
create trigger members_touch before update on public.members for each row execute function public.touch_updated_at();
drop trigger if exists pregnancies_touch on public.pregnancies;
create trigger pregnancies_touch before update on public.pregnancies for each row execute function public.touch_updated_at();
drop trigger if exists visits_touch on public.visits;
create trigger visits_touch before update on public.visits for each row execute function public.touch_updated_at();
drop trigger if exists voice_notes_touch on public.voice_notes;
create trigger voice_notes_touch before update on public.voice_notes for each row execute function public.touch_updated_at();
drop trigger if exists vitals_touch on public.vitals;
create trigger vitals_touch before update on public.vitals for each row execute function public.touch_updated_at();
drop trigger if exists vaccinations_touch on public.vaccinations;
create trigger vaccinations_touch before update on public.vaccinations for each row execute function public.touch_updated_at();
drop trigger if exists triage_cases_touch on public.triage_cases;
create trigger triage_cases_touch before update on public.triage_cases for each row execute function public.touch_updated_at();
drop trigger if exists referrals_touch on public.referrals;
create trigger referrals_touch before update on public.referrals for each row execute function public.touch_updated_at();
drop trigger if exists facilities_touch on public.facilities;
create trigger facilities_touch before update on public.facilities for each row execute function public.touch_updated_at();
drop trigger if exists medicines_touch on public.medicines;
create trigger medicines_touch before update on public.medicines for each row execute function public.touch_updated_at();
drop trigger if exists stock_movements_touch on public.stock_movements;
create trigger stock_movements_touch before update on public.stock_movements for each row execute function public.touch_updated_at();
drop trigger if exists visit_plans_touch on public.visit_plans;
create trigger visit_plans_touch before update on public.visit_plans for each row execute function public.touch_updated_at();
drop trigger if exists supervisor_reports_touch on public.supervisor_reports;
create trigger supervisor_reports_touch before update on public.supervisor_reports for each row execute function public.touch_updated_at();
drop trigger if exists sync_queue_touch on public.sync_queue;
create trigger sync_queue_touch before update on public.sync_queue for each row execute function public.touch_updated_at();
drop trigger if exists agent_runs_touch on public.agent_runs;
create trigger agent_runs_touch before update on public.agent_runs for each row execute function public.touch_updated_at();
drop trigger if exists agent_settings_touch on public.agent_settings;
create trigger agent_settings_touch before update on public.agent_settings for each row execute function public.touch_updated_at();
drop trigger if exists memory_facts_touch on public.memory_facts;
create trigger memory_facts_touch before update on public.memory_facts for each row execute function public.touch_updated_at();
drop trigger if exists kb_documents_touch on public.kb_documents;
create trigger kb_documents_touch before update on public.kb_documents for each row execute function public.touch_updated_at();
drop trigger if exists kb_chunks_touch on public.kb_chunks;
create trigger kb_chunks_touch before update on public.kb_chunks for each row execute function public.touch_updated_at();
drop trigger if exists consents_touch on public.consents;
create trigger consents_touch before update on public.consents for each row execute function public.touch_updated_at();
drop trigger if exists automations_touch on public.automations;
create trigger automations_touch before update on public.automations for each row execute function public.touch_updated_at();
drop trigger if exists automation_runs_touch on public.automation_runs;
create trigger automation_runs_touch before update on public.automation_runs for each row execute function public.touch_updated_at();
drop trigger if exists feature_flags_touch on public.feature_flags;
create trigger feature_flags_touch before update on public.feature_flags for each row execute function public.touch_updated_at();

-- ---------- knowledge search ----------
-- Runs with the caller's rights, so row level security applies on top of the tenant filter.
create or replace function public.match_kb_chunks(query_embedding extensions.vector(768), p_tenant text, match_count int default 4, min_similarity float default 0)
returns table (id text, document_id text, data jsonb, similarity float)
language sql stable security invoker set search_path = public, extensions as $$
  select c.id, c.document_id, c.data, 1 - (c.embedding <=> query_embedding) as similarity
  from public.kb_chunks c
  where c.tenant_id = p_tenant and c.embedding is not null and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 20);
$$;
revoke all on function public.match_kb_chunks(extensions.vector, text, int, float) from public, anon;
grant execute on function public.match_kb_chunks(extensions.vector, text, int, float) to authenticated, service_role;
