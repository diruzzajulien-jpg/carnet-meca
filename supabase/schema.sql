-- Carnet Méca V2 — schéma de base.
-- À coller dans l’éditeur SQL Supabase (rôle postgres). Ré-exécutable.
-- oem_code / oem_match_status : préparation V2+, sans comparateur côté app.

do $$ begin
  create type public.market_code as enum ('FR_EU', 'QC_CA');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.evidence_level as enum (
    'dealer_invoice',
    'independent_invoice',
    'diy_documented',
    'diy_parts',
    'declarative'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.criticality as enum ('A', 'B', 'C');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.usage_condition as enum ('standard', 'urbain', 'sportif', 'hiver_rigoureux');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.severity_modifier as enum ('trajets_courts_froid', 'circuit_montagne', 'routes_salees');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.legal_doc_kind as enum ('ct', 'critair', 'histovec', 'carfax', 'inspection');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.score_grade as enum ('A+', 'A', 'B', 'C');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.owner_scope as enum ('current', 'previous');
exception when duplicate_object then null; end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  market public.market_code not null,
  make text not null,
  model text not null,
  year integer not null check (year between 1950 and 2100),
  vin text,
  license_plate text,
  fuel text,
  energy text,
  gearbox text,
  powertrain_label text,
  in_service_on date,
  in_service_odometer_km integer check (in_service_odometer_km is null or in_service_odometer_km >= 0),
  purchased_on date not null,
  purchase_odometer_km integer not null check (purchase_odometer_km >= 0),
  current_odometer_km integer not null check (current_odometer_km >= 0),
  usage_condition public.usage_condition not null default 'standard',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicles_km_order check (current_odometer_km >= purchase_odometer_km),
  constraint vehicles_dates_order check (in_service_on is null or in_service_on <= purchased_on),
  constraint vehicles_usage_market check (
    (market = 'FR_EU' and usage_condition in ('standard', 'urbain', 'sportif'))
    or
    (market = 'QC_CA' and usage_condition in ('standard', 'hiver_rigoureux'))
  )
);

create unique index if not exists vehicles_vin_unique
  on public.vehicles (vin)
  where vin is not null;

create index if not exists vehicles_owner_idx on public.vehicles (owner_id);

drop trigger if exists vehicles_set_updated_at on public.vehicles;
create trigger vehicles_set_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();

create table if not exists public.vehicle_severity_modifiers (
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  modifier public.severity_modifier not null,
  primary key (vehicle_id, modifier)
);

create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  code text not null,
  label text not null,
  criticality public.criticality not null,
  interval_km integer check (interval_km is null or interval_km > 0),
  interval_months integer check (interval_months is null or interval_months > 0),
  is_preventive boolean not null default false,
  is_legal boolean not null default false,
  legal_kind public.legal_doc_kind,
  baseline_on date,
  baseline_odometer_km integer check (baseline_odometer_km is null or baseline_odometer_km >= 0),
  oem_code text,
  oem_match_status text,
  created_at timestamptz not null default now(),
  unique (vehicle_id, code),
  constraint schedules_has_rule check (
    interval_km is not null or interval_months is not null or is_legal
  )
);

create index if not exists schedules_vehicle_idx on public.schedules (vehicle_id);

create table if not exists public.interventions (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  schedule_id uuid references public.schedules (id) on delete set null,
  performed_on date not null,
  odometer_km integer not null check (odometer_km >= 0),
  evidence_level public.evidence_level not null,
  owner_scope public.owner_scope not null default 'current',
  is_preventive boolean not null default false,
  title text not null,
  notes text,
  amount_cents integer check (amount_cents is null or amount_cents >= 0),
  currency text check (currency is null or currency in ('EUR', 'CAD')),
  oem_code text,
  oem_match_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists interventions_vehicle_date_idx
  on public.interventions (vehicle_id, performed_on);

drop trigger if exists interventions_set_updated_at on public.interventions;
create trigger interventions_set_updated_at
  before update on public.interventions
  for each row execute function public.set_updated_at();

-- diy_documented : l'app ne pose ce niveau que si la pièce a
-- au moins une facture de pièces (kind = parts_invoice) ET une photo (kind = photo).
-- diy_parts : facture de pièces seule. Contrôle applicatif, pas un check SQL.
create table if not exists public.evidence_files (
  id uuid primary key default gen_random_uuid(),
  intervention_id uuid not null references public.interventions (id) on delete cascade,
  storage_path text not null,
  kind text not null check (kind in ('invoice', 'parts_invoice', 'photo', 'report')),
  created_at timestamptz not null default now()
);

create index if not exists evidence_files_intervention_idx
  on public.evidence_files (intervention_id);

create table if not exists public.legal_records (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  kind public.legal_doc_kind not null,
  evidence_level public.evidence_level not null default 'declarative',
  issued_on date,
  valid_until date,
  reference text,
  created_at timestamptz not null default now()
);

create index if not exists legal_records_vehicle_idx on public.legal_records (vehicle_id, kind);

-- Le couple marché / document (CT, Crit’Air, Histovec vs Carfax, inspection)
-- est contrôlé par l’application. Le score ignore un document hors marché.

create table if not exists public.score_snapshots (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  computed_at timestamptz not null default now(),
  global_score numeric(5, 1),
  current_owner_score numeric(5, 1),
  global_grade public.score_grade,
  current_owner_grade public.score_grade,
  breakdown jsonb not null
);

create index if not exists score_snapshots_vehicle_idx
  on public.score_snapshots (vehicle_id, computed_at desc);

alter table public.vehicles enable row level security;
alter table public.vehicle_severity_modifiers enable row level security;
alter table public.schedules enable row level security;
alter table public.interventions enable row level security;
alter table public.evidence_files enable row level security;
alter table public.legal_records enable row level security;
alter table public.score_snapshots enable row level security;

drop policy if exists vehicles_all on public.vehicles;
create policy vehicles_all on public.vehicles
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists severity_all on public.vehicle_severity_modifiers;
create policy severity_all on public.vehicle_severity_modifiers
  for all to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ));

drop policy if exists schedules_all on public.schedules;
create policy schedules_all on public.schedules
  for all to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ));

drop policy if exists interventions_all on public.interventions;
create policy interventions_all on public.interventions
  for all to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ));

drop policy if exists evidence_all on public.evidence_files;
create policy evidence_all on public.evidence_files
  for all to authenticated
  using (exists (
    select 1
    from public.interventions i
    join public.vehicles v on v.id = i.vehicle_id
    where i.id = intervention_id and v.owner_id = auth.uid()
  ))
  with check (exists (
    select 1
    from public.interventions i
    join public.vehicles v on v.id = i.vehicle_id
    where i.id = intervention_id and v.owner_id = auth.uid()
  ));

drop policy if exists legal_all on public.legal_records;
create policy legal_all on public.legal_records
  for all to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ));

drop policy if exists scores_all on public.score_snapshots;
create policy scores_all on public.score_snapshots
  for all to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.owner_id = auth.uid()
  ));

-- Bucket privé pour factures et photos. À exécuter si l’extension storage est active.
insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', false)
on conflict (id) do nothing;

drop policy if exists evidence_storage_read on storage.objects;
create policy evidence_storage_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists evidence_storage_write on storage.objects;
create policy evidence_storage_write on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists evidence_storage_delete on storage.objects;
create policy evidence_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Mise à niveau d'une base V1 déjà collée. Sans effet si les colonnes existent.
alter table public.vehicles add column if not exists energy text;
alter table public.vehicles add column if not exists gearbox text;
alter table public.vehicles add column if not exists powertrain_label text;
alter table public.schedules add column if not exists oem_code text;
alter table public.schedules add column if not exists oem_match_status text;
alter table public.interventions add column if not exists oem_code text;
alter table public.interventions add column if not exists oem_match_status text;
