-- Demo order scheduler tables
-- Run this in Supabase SQL Editor before enabling Cloud Scheduler calls.

create table if not exists public.demo_order_seed_targets (
  id uuid primary key default gen_random_uuid(),
  business_id text not null,
  outlet_id text not null,
  min_orders_per_day integer not null default 10
    check (min_orders_per_day >= 1 and min_orders_per_day <= 200),
  max_orders_per_day integer not null default 20
    check (max_orders_per_day >= min_orders_per_day and max_orders_per_day <= 200),
  is_active boolean not null default true,
  notes text null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint demo_order_seed_targets_business_fk
    foreign key (business_id) references public.businesses(id) on delete cascade,
  constraint demo_order_seed_targets_outlet_fk
    foreign key (outlet_id) references public.outlets(id) on delete cascade,
  constraint demo_order_seed_targets_business_outlet_unique
    unique (business_id, outlet_id)
);

create index if not exists idx_demo_order_seed_targets_active
  on public.demo_order_seed_targets (is_active, business_id, outlet_id);

create or replace function public.set_demo_order_seed_targets_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_demo_order_seed_targets_updated_at on public.demo_order_seed_targets;

create trigger trg_demo_order_seed_targets_updated_at
before update on public.demo_order_seed_targets
for each row
execute function public.set_demo_order_seed_targets_updated_at();

create table if not exists public.demo_order_seed_logs (
  id uuid primary key default gen_random_uuid(),
  request_id text not null,
  trigger_source text not null default 'cloud-scheduler',
  seed_date date not null,
  target_id uuid null references public.demo_order_seed_targets(id) on delete set null,
  business_id text not null,
  outlet_id text not null,
  status text not null check (status in ('success', 'failed', 'skipped')),
  orders_target integer not null default 0,
  orders_inserted integer not null default 0,
  orders_updated integer not null default 0,
  orders_reused integer not null default 0,
  message text null,
  error_message text null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_demo_order_seed_logs_seed_date
  on public.demo_order_seed_logs (seed_date desc);

create index if not exists idx_demo_order_seed_logs_business_outlet
  on public.demo_order_seed_logs (business_id, outlet_id, created_at desc);

create index if not exists idx_demo_order_seed_logs_request_id
  on public.demo_order_seed_logs (request_id);

create unique index if not exists uq_demo_order_seed_logs_success_once_per_day
  on public.demo_order_seed_logs (seed_date, business_id, outlet_id)
  where status = 'success';

-- Seed target upsert examples:
-- Safe to re-run due to ON CONFLICT.
insert into public.demo_order_seed_targets
  (business_id, outlet_id, min_orders_per_day, max_orders_per_day, is_active, notes)
values
  ('84000b68-fd5b-467c-9b0e-cfb819aee754', 'OUT-1772699434968', 10, 20, true, 'Daily demo orders'),
  ('84000b68-fd5b-467c-9b0e-cfb819aee754', 'OUT-1772699461756', 10, 20, true, 'Daily demo orders'),
  ('84000b68-fd5b-467c-9b0e-cfb819aee754', 'OUT-1772699517366', 10, 20, true, 'Daily demo orders'),
  ('ece6649a-6058-492f-83bf-fa75f8012618', 'OUT-1772824024614', 10, 20, true, 'Daily demo orders'),
  ('61a44fe2-aeee-43a5-95ad-ebccc8719e17', 'OUT-1772823811091', 10, 20, true, 'Daily demo orders'),
  ('61a44fe2-aeee-43a5-95ad-ebccc8719e17', 'OUT-1772823831938', 10, 20, true, 'Daily demo orders')
on conflict (business_id, outlet_id) do update
set
  min_orders_per_day = excluded.min_orders_per_day,
  max_orders_per_day = excluded.max_orders_per_day,
  is_active = excluded.is_active,
  notes = excluded.notes;
