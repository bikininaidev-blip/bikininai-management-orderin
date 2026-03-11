-- Xendit disbursement setup
-- Run this in Supabase SQL Editor before enabling disbursement cron and webhooks.

create extension if not exists pgcrypto;

alter table if exists public.orders
  add column if not exists is_disbursed boolean not null default false,
  add column if not exists disbursement_id text null,
  add column if not exists disbursed_at timestamptz null;

create index if not exists idx_orders_disbursement_eligibility
  on public.orders ("businessId", "outletId", updated_at)
  where is_xendit is true and coalesce(is_disbursed, false) is false;

create index if not exists idx_orders_disbursement_id
  on public.orders (disbursement_id)
  where disbursement_id is not null;

create table if not exists public.xendit_bank_channel (
  channel_code text primary key,
  channel_type text not null,
  channel_name text not null,
  country text not null,
  currencies text not null,
  min_amount numeric(18,2) not null,
  max_amount numeric(18,2) not null,
  flight_time text null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.disbursement_fee_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  qris_fee_ratio numeric(12,6) not null check (qris_fee_ratio >= 0 and qris_fee_ratio <= 1),
  payout_fixed_fee numeric(18,2) not null check (payout_fixed_fee >= 0),
  payout_fee_tax_ratio numeric(12,6) not null check (payout_fee_tax_ratio >= 1),
  settlement_hold_days integer not null default 3 check (settlement_hold_days >= 0 and settlement_hold_days <= 30),
  currency text not null default 'IDR',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.disbursement_settings (
  id uuid primary key default gen_random_uuid(),
  business_id text not null,
  outlet_id text not null,
  channel_code text not null references public.xendit_bank_channel(channel_code),
  account_number text not null,
  account_holder_name text not null,
  is_active boolean not null default true,
  last_reauthenticated_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint disbursement_settings_business_fk
    foreign key (business_id) references public.businesses(id) on delete cascade,
  constraint disbursement_settings_outlet_fk
    foreign key (outlet_id) references public.outlets(id) on delete cascade,
  constraint disbursement_settings_business_outlet_unique
    unique (business_id, outlet_id)
);

create table if not exists public.disbursement_requests (
  id uuid primary key default gen_random_uuid(),
  disbursement_id text not null unique check (char_length(disbursement_id) between 12 and 64),
  idempotency_key text not null unique,
  business_id text not null,
  outlet_id text not null,
  disbursement_setting_id uuid null references public.disbursement_settings(id) on delete set null,
  fee_rule_id uuid null references public.disbursement_fee_rules(id) on delete set null,
  channel_code text not null references public.xendit_bank_channel(channel_code),
  account_number text not null,
  account_holder_name text not null,
  currency text not null default 'IDR',
  gross_amount numeric(18,2) not null check (gross_amount > 0),
  qris_fee_amount numeric(18,2) not null default 0,
  payout_fee_amount numeric(18,2) not null default 0,
  net_amount numeric(18,2) not null check (net_amount >= 0),
  order_count integer not null default 0,
  status text not null default 'queued'
    check (status in ('queued', 'requested', 'processing', 'succeeded', 'failed', 'reversed', 'cancelled')),
  xendit_payout_id text null,
  xendit_reference_id text null,
  description text null,
  error_message text null,
  scheduled_for_date date null,
  request_source text not null default 'cloud-scheduler',
  metadata jsonb not null default '{}'::jsonb,
  requested_at timestamptz null,
  processed_at timestamptz null,
  disbursed_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint disbursement_requests_business_fk
    foreign key (business_id) references public.businesses(id) on delete cascade,
  constraint disbursement_requests_outlet_fk
    foreign key (outlet_id) references public.outlets(id) on delete cascade
);

create table if not exists public.disbursement_request_orders (
  id uuid primary key default gen_random_uuid(),
  disbursement_request_id uuid not null references public.disbursement_requests(id) on delete cascade,
  order_id text not null references public.orders(id) on delete restrict,
  business_id text not null,
  outlet_id text not null,
  order_amount numeric(18,2) not null default 0,
  qris_fee_amount numeric(18,2) not null default 0,
  net_amount numeric(18,2) not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  constraint disbursement_request_orders_order_unique unique (order_id),
  constraint disbursement_request_orders_business_fk
    foreign key (business_id) references public.businesses(id) on delete cascade,
  constraint disbursement_request_orders_outlet_fk
    foreign key (outlet_id) references public.outlets(id) on delete cascade
);

create table if not exists public.disbursement_request_logs (
  id uuid primary key default gen_random_uuid(),
  disbursement_request_id uuid null references public.disbursement_requests(id) on delete cascade,
  log_type text not null
    check (log_type in ('scheduler', 'xendit-request', 'xendit-response', 'xendit-error', 'webhook')),
  status_code integer null,
  message text null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.disbursement_webhook_logs (
  id uuid primary key default gen_random_uuid(),
  disbursement_request_id uuid null references public.disbursement_requests(id) on delete set null,
  xendit_payout_id text null,
  reference_id text null,
  event_name text null,
  status text null,
  headers jsonb not null default '{}'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  process_result text null,
  received_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz null
);

create index if not exists idx_disbursement_settings_business_outlet
  on public.disbursement_settings (business_id, outlet_id);

create index if not exists idx_disbursement_requests_status
  on public.disbursement_requests (status, created_at desc);

create index if not exists idx_disbursement_requests_business_outlet
  on public.disbursement_requests (business_id, outlet_id, created_at desc);

create index if not exists idx_disbursement_request_orders_request
  on public.disbursement_request_orders (disbursement_request_id);

create index if not exists idx_disbursement_request_logs_request
  on public.disbursement_request_logs (disbursement_request_id, created_at desc);

create index if not exists idx_disbursement_webhook_logs_ref
  on public.disbursement_webhook_logs (reference_id, received_at desc);

-- Grants for Supabase API roles
grant select on table public.xendit_bank_channel to anon, authenticated, service_role;
grant select on table public.disbursement_fee_rules to authenticated, service_role;

grant select, insert, update on table public.disbursement_settings to authenticated, service_role;
grant select on table public.disbursement_requests to authenticated, service_role;

grant select on table public.disbursement_request_orders to authenticated, service_role;
grant select on table public.disbursement_request_logs to authenticated, service_role;
grant select on table public.disbursement_webhook_logs to authenticated, service_role;

grant insert on table public.disbursement_request_logs to service_role;
grant insert on table public.disbursement_webhook_logs to service_role;

create or replace function public.set_disbursement_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists trg_xendit_bank_channel_updated_at on public.xendit_bank_channel;
create trigger trg_xendit_bank_channel_updated_at
before update on public.xendit_bank_channel
for each row
execute function public.set_disbursement_updated_at();

drop trigger if exists trg_disbursement_fee_rules_updated_at on public.disbursement_fee_rules;
create trigger trg_disbursement_fee_rules_updated_at
before update on public.disbursement_fee_rules
for each row
execute function public.set_disbursement_updated_at();

drop trigger if exists trg_disbursement_settings_updated_at on public.disbursement_settings;
create trigger trg_disbursement_settings_updated_at
before update on public.disbursement_settings
for each row
execute function public.set_disbursement_updated_at();

drop trigger if exists trg_disbursement_requests_updated_at on public.disbursement_requests;
create trigger trg_disbursement_requests_updated_at
before update on public.disbursement_requests
for each row
execute function public.set_disbursement_updated_at();

insert into public.disbursement_fee_rules
  (name, qris_fee_ratio, payout_fixed_fee, payout_fee_tax_ratio, settlement_hold_days, currency, is_active)
values
  ('default_idr_qris', 0.007, 2500, 1.11, 3, 'IDR', true)
on conflict (name) do update
set
  qris_fee_ratio = excluded.qris_fee_ratio,
  payout_fixed_fee = excluded.payout_fixed_fee,
  payout_fee_tax_ratio = excluded.payout_fee_tax_ratio,
  settlement_hold_days = excluded.settlement_hold_days,
  currency = excluded.currency,
  is_active = excluded.is_active;

insert into public.xendit_bank_channel
  (channel_code, channel_type, channel_name, country, currencies, min_amount, max_amount, flight_time, is_active)
values
  ('ID_ACEH', 'Bank', 'Bank Pembangunan Daerah Aceh', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_ACEH_UUS', 'Bank', 'Bank Pembangunan Daerah Aceh Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_AGRONIAGA', 'Bank', 'Bank Raya Indonesia (formerly called Bank BRI Agroniaga)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_ALADIN', 'Bank', 'Bank Aladin Syariah (formerly Bank Maybank Syariah Indonesia)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_ALLO', 'Bank', 'Allo Bank Indonesia (formerly Bank Harda Internasional)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_AMAR', 'Bank', 'Bank Amar Indonesia (formerly called Anglomas International Bank)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_ANZ', 'Bank', 'Bank ANZ Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_ARTHA', 'Bank', 'Bank Artha Graha International', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BALI', 'Bank', 'Bank Pembangunan Daerah Bali', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BAML', 'Bank', 'Bank of America Merill-Lynch', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BANTEN', 'Bank', 'Bank Pembangunan Daerah Banten (formerly called Bank Pundi Indonesia)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BCA', 'Bank', 'Bank Central Asia (BCA)', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_BCA_DIGITAL', 'Bank', 'Bank Central Asia Digital (BluBCA)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BCA_SYR', 'Bank', 'Bank Central Asia (BCA) Syariah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BENGKULU', 'Bank', 'Bank Pembangunan Daerah Bengkulu', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BISNIS_INTERNASIONAL', 'Bank', 'Bank Bisnis Internasional', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BJB', 'Bank', 'Bank BJB', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BJB_SYR', 'Bank', 'Bank BJB Syariah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BNC', 'Bank', 'Bank Neo Commerce (formerly Bank Yudha Bhakti)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BNI', 'Bank', 'Bank Negara Indonesia (BNI)', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_BNP_PARIBAS', 'Bank', 'Bank BNP Paribas', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BOC', 'Bank', 'Bank of China (BOC)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BRI', 'Bank', 'Bank Rakyat Indonesia (BRI)', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_BSI', 'Bank', 'Bank Syariah Indonesia (BSI)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BTN', 'Bank', 'Bank Tabungan Negara (BTN)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BTN_UUS', 'Bank', 'Bank Tabungan Negara Syariah (BTN UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BTPN_SYARIAH', 'Bank', 'BTPN Syariah (formerly called BTPN UUS and Bank Sahabat Purba Danarta)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BUKOPIN', 'Bank', 'Bank Bukopin', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BUKOPIN_SYR', 'Bank', 'Bank Syariah Bukopin', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_BUMI_ARTA', 'Bank', 'Bank Bumi Arta', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_CAPITAL', 'Bank', 'Bank Capital Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_CCB', 'Bank', 'China Construction Bank Indonesia (formerly called Bank Antar Daerah and Bank Windu Kentjana International)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_CHINATRUST', 'Bank', 'Bank Chinatrust Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_CIMB', 'Bank', 'Bank CIMB Niaga', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_CIMB_UUS', 'Bank', 'Bank CIMB Niaga Syariah (UUS)', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_CITIBANK', 'Bank', 'Citibank', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_COMMONWEALTH', 'Bank', 'Bank Commonwealth', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DAERAH_ISTIMEWA', 'Bank', 'Bank Pembangunan Daerah Daerah Istimewa Yogyakarta (DIY)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DAERAH_ISTIMEWA_UUS', 'Bank', 'Bank Pembangunan Daerah Daerah Istimewa Yogyakarta Syariah (DIY UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DANAMON', 'Bank', 'Bank Danamon', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DANAMON_UUS', 'Bank', 'Bank Danamon Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DBS', 'Bank', 'Bank DBS Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DEUTSCHE', 'Bank', 'Deutsche Bank', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DINAR_INDONESIA', 'Bank', 'Bank Dinar Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DKI', 'Bank', 'Bank DKI', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DKI_UUS', 'Bank', 'Bank DKI Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_FAMA', 'Bank', 'Bank Fama International', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_GANESHA', 'Bank', 'Bank Ganesha', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_HANA', 'Bank', 'Bank Hana', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_HSBC', 'Bank', 'HSBC Indonesia (formerly called Bank Ekonomi Raharja)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_HSBC_UUS', 'Bank', 'Hongkong and Shanghai Bank Corporation Syariah (HSBC UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_IBK', 'Bank', 'Bank IBK Indonesia (formerly Bank Agris)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_ICBC', 'Bank', 'Bank ICBC Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_INA_PERDANA', 'Bank', 'Bank Ina Perdania', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_INDEX_SELINDO', 'Bank', 'Bank Index Selindo', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_INDIA', 'Bank', 'Bank of India Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAGO', 'Bank', 'Bank Jago (formerly Bank Artos Indonesia)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAMBI', 'Bank', 'Bank Pembangunan Daerah Jambi', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAMBI_UUS', 'Bank', 'Bank Pembangunan Daerah Jambi Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JASA_JAKARTA', 'Bank', 'Bank Jasa Jakarta', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAWA_TENGAH', 'Bank', 'Bank Pembangunan Daerah Jawa Tengah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAWA_TENGAH_UUS', 'Bank', 'Bank Pembangunan Daerah Jawa Tengah Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAWA_TIMUR', 'Bank', 'Bank Pembangunan Daerah Jawa Timur', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JAWA_TIMUR_UUS', 'Bank', 'Bank Pembangunan Daerah Jawa Timur Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JPMORGAN', 'Bank', 'JP Morgan Chase Bank', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_JTRUST', 'Bank', 'Bank JTrust Indonesia (formerly called Bank Mutiara)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_BARAT', 'Bank', 'Bank Pembangunan Daerah Kalimantan Barat', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_BARAT_UUS', 'Bank', 'Bank Pembangunan Daerah Kalimantan Barat Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_SELATAN', 'Bank', 'Bank Pembangunan Daerah Kalimantan Selatan', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_SELATAN_UUS', 'Bank', 'Bank Pembangunan Daerah Kalimantan Selatan Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_TENGAH', 'Bank', 'Bank Pembangunan Daerah Kalimantan Tengah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_TIMUR', 'Bank', 'Bank Pembangunan Daerah Kalimantan Timur', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_KALIMANTAN_TIMUR_UUS', 'Bank', 'Bank Pembangunan Daerah Kalimantan Timur Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_LAMPUNG', 'Bank', 'Bank Pembangunan Daerah Lampung', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MALUKU', 'Bank', 'Bank Pembangunan Daerah Maluku', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MANDIRI', 'Bank', 'Bank Mandiri', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_MANDIRI_TASPEN', 'Bank', 'Mandiri Taspen Pos (formerly called Bank Sinar Harapan Bali)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MASPION', 'Bank', 'Bank Maspion Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MAYAPADA', 'Bank', 'Bank Mayapada International', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MAYBANK', 'Bank', 'Bank Maybank', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MAYORA', 'Bank', 'Bank Mayora', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MEGA', 'Bank', 'Bank Mega', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MEGA_SYR', 'Bank', 'Bank Syariah Mega', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MESTIKA_DHARMA', 'Bank', 'Bank Mestika Dharma', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MIZUHO', 'Bank', 'Bank Mizuho Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MNC_INTERNASIONAL', 'Bank', 'Bank MNC Internasional', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MUAMALAT', 'Bank', 'Bank Muamalat Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_MULTI_ARTA_SENTOSA', 'Bank', 'Bank Multi Arta Sentosa', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_NATIONALNOBU', 'Bank', 'Bank Nationalnobu', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_NUSA_TENGGARA_BARAT', 'Bank', 'Bank Pembangunan Daerah Nusa Tenggara Barat', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_NUSA_TENGGARA_TIMUR', 'Bank', 'Bank Pembangunan Daerah Nusa Tenggara Timur', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_OCBC', 'Bank', 'Bank OCBC NISP', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_OCBC_UUS', 'Bank', 'Bank OCBC NISP Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_OKE', 'Bank', 'Bank Oke Indonesia (formerly called Bank Andara)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_PANIN', 'Bank', 'Bank Panin', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_PANIN_SYR', 'Bank', 'Bank Panin Syariah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_PAPUA', 'Bank', 'Bank Pembangunan Daerah Papua', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_PERMATA', 'Bank', 'Bank Permata', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_PERMATA_UUS', 'Bank', 'Bank Permata Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_PRIMA_MASTER', 'Bank', 'Prima Master Bank', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_QNB_INDONESIA', 'Bank', 'Bank QNB Indonesia (formerly called Bank QNB Kesawan)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_RABOBANK', 'Bank', 'Bank Rabobank International Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_RESONA', 'Bank', 'Bank Resona Perdania', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_RIAU_DAN_KEPRI', 'Bank', 'Bank Pembangunan Daerah Riau Dan Kepri', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SAHABAT_SAMPOERNA', 'Bank', 'Bank Sahabat Sampoerna', 'Indonesia', 'IDR', 1, 999999999999, '15 minutes', true),
  ('ID_SBI_INDONESIA', 'Bank', 'Bank SBI Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SEABANK', 'Bank', 'Bank Seabank Indonesia (formerly Bank Kesejahteraan Ekonomi)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SHINHAN', 'Bank', 'Bank Shinhan Indonesia (formerly called Bank Metro Express)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SINARMAS', 'Bank', 'Bank Sinarmas', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SINARMAS_UUS', 'Bank', 'Bank Sinarmas Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_STANDARD_CHARTERED', 'Bank', 'Standard Charted Bank', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SULAWESI', 'Bank', 'Bank Pembangunan Daerah Sulawesi Tengah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SULAWESI_TENGGARA', 'Bank', 'Bank Pembangunan Daerah Sulawesi Tenggara', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SULSELBAR', 'Bank', 'Bank Pembangunan Daerah Sulselbar', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SULSELBAR_UUS', 'Bank', 'Bank Pembangunan Daerah Sulselbar Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SULUT', 'Bank', 'Bank Pembangunan Daerah Sulut', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SUMATERA_BARAT', 'Bank', 'Bank Pembangunan Daerah Sumatera Barat', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SUMATERA_BARAT_UUS', 'Bank', 'Bank Pembangunan Daerah Sumatera Barat Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SUMSEL_DAN_BABEL', 'Bank', 'Bank Pembangunan Daerah Sumsel Dan Babel', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SUMSEL_DAN_BABEL_UUS', 'Bank', 'Bank Pembangunan Daerah Sumsel Dan Babel Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SUMUT', 'Bank', 'Bank Pembangunan Daerah Sumut', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_SUMUT_UUS', 'Bank', 'Bank Pembangunan Daerah Sumut Syariah (UUS)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_TABUNGAN_PENSIUNAN_NASIONAL', 'Bank', 'Bank Tabungan Pensiunan Nasional (BTPN)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_TOKYO', 'Bank', 'Bank of Tokyo Mitsubishi UFJ (MUFJ)', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_UOB', 'Bank', 'Bank UOB Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_VICTORIA_INTERNASIONAL', 'Bank', 'Bank Victoria Internasional', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_VICTORIA_SYR', 'Bank', 'Bank Victoria Syariah', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_WOORI', 'Bank', 'Bank Woori Indonesia', 'Indonesia', 'IDR', 1, 250000000, '15 minutes', true),
  ('ID_DANA', 'E-Wallet', 'DANA', 'Indonesia', 'IDR', 1, 20000000, '15 minutes', true),
  ('ID_GOPAY', 'E-Wallet', 'GoPay', 'Indonesia', 'IDR', 1, 20000000, '15 minutes', true),
  ('ID_LINKAJA', 'E-Wallet', 'LinkAja', 'Indonesia', 'IDR', 1, 10000000, '15 minutes', true),
  ('ID_OVO', 'E-Wallet', 'OVO', 'Indonesia', 'IDR', 1, 20000000, '15 minutes', true),
  ('ID_SHOPEEPAY', 'E-Wallet', 'ShopeePay', 'Indonesia', 'IDR', 1, 20000000, '15 minutes', true)
on conflict (channel_code) do update
set
  channel_type = excluded.channel_type,
  channel_name = excluded.channel_name,
  country = excluded.country,
  currencies = excluded.currencies,
  min_amount = excluded.min_amount,
  max_amount = excluded.max_amount,
  flight_time = excluded.flight_time,
  is_active = excluded.is_active;
