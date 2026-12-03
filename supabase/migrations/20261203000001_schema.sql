-- REPHAIR booking demo: schema.
-- Money in minor units (pence). Instants are timestamptz (UTC). Booking boundaries are evaluated in studio.timezone (Europe/London).
-- Everything writes through narrowly granted functions (see 0002) and is protected by RLS (see 0003).

create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

create type public.app_role as enum ('owner', 'barber');
create type public.appointment_status as enum ('booked', 'completed', 'cancelled', 'no_show');
create type public.diary_kind as enum ('appointment', 'block');

-- ---------------------------------------------------------------- studio (exactly one row)
create table public.studio (
  id boolean primary key default true check (id),
  name text not null,
  timezone text not null default 'Europe/London',
  slot_step_minutes int not null default 15 check (slot_step_minutes in (5, 10, 15, 20, 30)),
  lead_time_minutes int not null default 120 check (lead_time_minutes >= 0),
  booking_horizon_days int not null default 28 check (booking_horizon_days between 1 and 120),
  updated_at timestamptz not null default now()
);

-- Public opening hours for display (weekday 1=Monday..7=Sunday). null opens/closes = closed.
create table public.studio_hours (
  weekday smallint primary key check (weekday between 1 and 7),
  opens time,
  closes time,
  check ((opens is null) = (closes is null)),
  check (opens is null or closes > opens)
);

-- Append-only policy versions. Each appointment snapshots the version in force when it was booked.
create table public.policy_versions (
  id uuid primary key default gen_random_uuid(),
  effective_from timestamptz not null,
  cutoff_minutes int not null check (cutoff_minutes >= 0),
  late_cancel_fee_pct int not null check (late_cancel_fee_pct between 0 and 100),
  no_show_fee_pct int not null check (no_show_fee_pct between 0 and 100),
  source_note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- people
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  bio_line text not null default '',
  active boolean not null default true,
  sort_order int not null default 0,
  user_id uuid unique references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Studio membership and barber ownership: one row per staff login.
create table public.memberships (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  barber_id uuid references public.barbers (id) on delete restrict,
  created_at timestamptz not null default now(),
  check ((role = 'barber') = (barber_id is not null))
);

-- Studio CRM record. A customer is either an account holder (user_id set) or a phone/walk-in record.
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  kind text not null default 'account' check (kind in ('account', 'phone', 'walk_in')),
  created_at timestamptz not null default now()
);
create index customers_email_idx on public.customers (lower(email));

-- ---------------------------------------------------------------- services
create table public.service_offerings (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers (id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  category text not null check (category in ('haircuts', 'sides_fades', 'cut_beard', 'shape_ups', 'age_banded')),
  -- offerings with the same any_family are interchangeable for "Any available barber"
  any_family text check (any_family in ('haircut', 'haircut_beard', 'sides_only', 'sides_beard', 'shape_up')),
  age_band text,
  price_minor int not null check (price_minor >= 0),
  duration_min int check (duration_min between 5 and 240),
  buffer_after_min int not null default 0 check (buffer_after_min between 0 and 60),
  status text not null default 'active' check (status in ('active', 'pending', 'retired')),
  sort_order int not null default 0,
  unique (barber_id, slug),
  check (status <> 'active' or duration_min is not null)
);

-- ---------------------------------------------------------------- availability
-- Weekly working periods in studio-local wall-clock time. A break is the gap between two periods.
create table public.working_periods (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  starts_at time not null,
  ends_at time not null,
  effective_from date not null default date '2000-01-01',
  effective_to date,
  check (ends_at > starts_at),
  check (effective_to is null or effective_to >= effective_from)
);
create index working_periods_barber_idx on public.working_periods (barber_id, weekday);

-- Time off (barber_id set) and studio closures (barber_id null), as absolute ranges.
create table public.schedule_exceptions (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid references public.barbers (id) on delete cascade,
  kind text not null check (kind in ('time_off', 'holiday', 'studio_closure')),
  during tstzrange not null check (not isempty(during)),
  reason text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index schedule_exceptions_idx on public.schedule_exceptions using gist (during);

-- One table for everything that occupies a barber's time: appointments and blocks.
-- occupied_until = ends_at + buffer. The exclusion constraint is the last line of defence against double booking.
create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers (id) on delete cascade,
  kind public.diary_kind not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  occupied_until timestamptz not null,
  active boolean not null default true,
  reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (occupied_until >= ends_at),
  constraint diary_no_overlap exclude using gist (
    barber_id with =,
    tstzrange(starts_at, occupied_until, '[)') with &&
  ) where (active)
);

-- ---------------------------------------------------------------- appointments
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  diary_entry_id uuid not null unique references public.diary_entries (id) on delete restrict,
  customer_id uuid not null references public.customers (id) on delete restrict,
  barber_id uuid not null references public.barbers (id) on delete restrict,
  offering_id uuid references public.service_offerings (id) on delete set null,
  -- snapshots: later price/duration/policy edits never rewrite history
  service_name text not null,
  price_minor int not null check (price_minor >= 0),
  duration_min int not null check (duration_min > 0),
  buffer_min int not null default 0,
  policy jsonb not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  original_starts_at timestamptz not null,
  status public.appointment_status not null default 'booked',
  source text not null default 'web' check (source in ('web', 'phone', 'walk_in')),
  booked_for text not null default 'self' check (booked_for in ('self', 'dependant')),
  dependant_label text,           -- first name only; no date of birth is collected
  customer_note text,             -- visible to the customer; staff-only notes live in appointment_staff_notes
  rescheduled_count int not null default 0,
  late_review_requested_at timestamptz,
  late_review_to timestamptz,
  cancelled_at timestamptz,
  cancelled_by_role text,
  cancel_reason text,
  completed_at timestamptz,
  no_show_at timestamptz,
  fee_simulated_minor int not null default 0,   -- SIMULATED amount; no payment is ever taken
  fee_waived boolean not null default false,
  fee_waiver_reason text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index appointments_customer_idx on public.appointments (customer_id, starts_at desc);
create index appointments_barber_idx on public.appointments (barber_id, starts_at);

create table public.appointment_staff_notes (
  appointment_id uuid primary key references public.appointments (id) on delete cascade,
  note text not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.appointment_events (
  id bigint generated always as identity primary key,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_role text not null,            -- customer | barber | owner | system
  event text not null,
  detail jsonb not null default '{}',
  staff_only boolean not null default false
);
create index appointment_events_idx on public.appointment_events (appointment_id, at);

-- Owner-visible audit trail for overrides, waivers and settings changes (reasons live here, not in customer-visible events).
create table public.audit_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_role text not null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'
);

-- ---------------------------------------------------------------- email
create table public.email_templates (
  key text primary key check (key in ('confirmed', 'reminder', 'rescheduled', 'cancelled', 'sign_in')),
  subject text not null,
  heading text not null,
  intro text not null,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments (id) on delete cascade,
  to_email text not null,
  template text not null references public.email_templates (key),
  payload jsonb not null,
  dedupe_key text not null unique,
  send_after timestamptz not null,
  status text not null default 'queued' check (status in ('queued', 'captured', 'superseded', 'failed')),
  attempts int not null default 0,
  rendered_subject text,
  rendered_text text,
  rendered_html text,
  captured_at timestamptz,
  superseded_reason text,
  created_at timestamptz not null default now()
);
create index email_outbox_status_idx on public.email_outbox (status, send_after);

-- ---------------------------------------------------------------- demo support
create table public.demo_clock (
  id boolean primary key default true check (id),
  fixed_now timestamptz
);
insert into public.demo_clock (id, fixed_now) values (true, null);

create table public.idempotency_keys (
  scope text not null,
  actor uuid not null,
  key text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (scope, actor, key)
);

-- New auth users get a profile row.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
