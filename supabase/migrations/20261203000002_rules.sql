-- REPHAIR booking demo: booking rules.
-- All mutations are security-definer functions that re-derive the caller from auth.uid(); nothing trusts the client.
-- Errors are short machine codes (slot_taken, too_soon, ...) that the app maps to friendly copy.

set search_path = public, extensions;

-- ---------------------------------------------------------------- clock and identity helpers
create function public.app_now() returns timestamptz
language sql stable set search_path = public as $$
  select coalesce((select fixed_now from public.demo_clock where id), now())
$$;

create function public.studio_tz() returns text
language sql stable set search_path = public as $$
  select timezone from public.studio where id
$$;

create function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships m where m.user_id = auth.uid() and m.role = 'owner')
$$;

create function public.my_barber_id() returns uuid
language sql stable security definer set search_path = public as $$
  select m.barber_id from public.memberships m where m.user_id = auth.uid() and m.role = 'barber'
$$;

create function public.my_customer_id() returns uuid
language sql stable security definer set search_path = public as $$
  select c.id from public.customers c where c.user_id = auth.uid()
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships m where m.user_id = auth.uid())
$$;

-- Owner: any lane. Barber: own lane only. Total function: never NULL, because `if not can_staff(...)` must raise
-- for everyone who is not staff (a NULL here would silently skip the guard).
create function public.can_staff(p_barber uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_owner() or coalesce(public.my_barber_id() = p_barber, false)
$$;

create function public.actor_role() returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_owner() then 'owner'
              when public.my_barber_id() is not null then 'barber'
              else 'customer' end
$$;

create function public.current_policy() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'cutoff_minutes', p.cutoff_minutes,
    'late_cancel_fee_pct', p.late_cancel_fee_pct, 'no_show_fee_pct', p.no_show_fee_pct)
  from public.policy_versions p
  where p.effective_from <= public.app_now()
  order by p.effective_from desc limit 1
$$;

create function public.gen_reference() returns text
language plpgsql volatile as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  r text := '';
begin
  for i in 1..6 loop
    r := r || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return 'RPH-' || r;
end $$;

-- ---------------------------------------------------------------- the one slot predicate
-- Returns null when [p_start, p_end) is bookable for the barber, otherwise a short reason code.
-- p_mode 'customer' also enforces lead time, horizon and "not in the past"; 'staff' skips those three.
create function public.slot_problem(
  p_barber uuid, p_start timestamptz, p_end timestamptz, p_occupied_until timestamptz,
  p_ignore uuid, p_mode text
) returns text
language plpgsql stable security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  s public.studio%rowtype;
  local_start timestamp;
  d date;
  inside boolean;
begin
  select * into s from public.studio where id;
  local_start := p_start at time zone s.timezone;

  if date_trunc('minute', local_start) <> local_start then return 'off_grid'; end if;
  if p_mode = 'customer'
     and (extract(hour from local_start) * 60 + extract(minute from local_start))::int % s.slot_step_minutes <> 0
  then return 'off_grid'; end if;

  if p_mode = 'customer' then
    if p_start < public.app_now() then return 'in_past'; end if;
    if p_start < public.app_now() + make_interval(mins => s.lead_time_minutes) then return 'too_soon'; end if;
    if p_start >= public.app_now() + make_interval(days => s.booking_horizon_days) then return 'beyond_horizon'; end if;
  end if;

  -- Working period: compared as instants so DST days measure real elapsed time.
  d := local_start::date;
  select exists (
    select 1 from public.working_periods w
    where w.barber_id = p_barber
      and w.weekday = extract(isodow from d)::int
      and w.effective_from <= d
      and (w.effective_to is null or w.effective_to >= d)
      and p_start >= ((d + w.starts_at) at time zone s.timezone)
      and p_end <= ((d + w.ends_at) at time zone s.timezone)
  ) into inside;
  if not inside then return 'outside_hours'; end if;

  if exists (
    select 1 from public.schedule_exceptions e
    where (e.barber_id is null or e.barber_id = p_barber)
      and e.during && tstzrange(p_start, p_end, '[)')
  ) then return 'time_off'; end if;

  if exists (
    select 1 from public.diary_entries x
    where x.active and x.barber_id = p_barber
      and x.id is distinct from p_ignore
      and tstzrange(x.starts_at, x.occupied_until, '[)') && tstzrange(p_start, p_occupied_until, '[)')
  ) then return 'slot_taken'; end if;

  return null;
end $$;

-- ---------------------------------------------------------------- availability (public, read-only)
-- Free start times only. Never returns who is booked or why a time is unavailable.
create function public.available_slots(p_offering uuid, p_from date, p_to date)
returns table (barber_id uuid, offering_id uuid, starts_at timestamptz, ends_at timestamptz)
language plpgsql stable security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  o record;
  s public.studio%rowtype;
  d date;
  w record;
  t timestamptz;
  pend timestamptz;
  e timestamptz;
begin
  select * into s from public.studio where id;
  select so.id, so.barber_id, so.duration_min, so.buffer_after_min into o
  from public.service_offerings so join public.barbers b on b.id = so.barber_id
  where so.id = p_offering and so.status = 'active' and b.active;
  if not found then return; end if;

  d := greatest(p_from, (public.app_now() at time zone s.timezone)::date);
  while d <= least(p_to, p_from + 31) loop
    for w in
      select wp.starts_at as ws, wp.ends_at as we from public.working_periods wp
      where wp.barber_id = o.barber_id and wp.weekday = extract(isodow from d)::int
        and wp.effective_from <= d and (wp.effective_to is null or wp.effective_to >= d)
      order by wp.starts_at
    loop
      t := (d + w.ws) at time zone s.timezone;
      pend := (d + w.we) at time zone s.timezone;
      while t + make_interval(mins => o.duration_min) <= pend loop
        e := t + make_interval(mins => o.duration_min);
        if public.slot_problem(o.barber_id, t, e, e + make_interval(mins => o.buffer_after_min), null, 'customer') is null then
          barber_id := o.barber_id; offering_id := o.id; starts_at := t; ends_at := e;
          return next;
        end if;
        t := t + make_interval(mins => s.slot_step_minutes);
      end loop;
    end loop;
    d := d + 1;
  end loop;
end $$;

-- "Any available barber": all barbers' equivalent offerings for a family.
create function public.available_slots_any(p_family text, p_from date, p_to date)
returns table (barber_id uuid, offering_id uuid, starts_at timestamptz, ends_at timestamptz)
language plpgsql stable security definer set search_path = public, extensions as $$
declare o record;
begin
  for o in select so.id from public.service_offerings so
           where so.any_family = p_family and so.status = 'active' order by so.sort_order
  loop
    return query select * from public.available_slots(o.id, p_from, p_to);
  end loop;
end $$;

-- Deterministic pick for "Any available barber": the free barber with the fewest bookings that day.
create function public.pick_any_offering(p_family text, p_start timestamptz)
returns uuid
language sql stable security definer set search_path = public, extensions as $$
  select so.id
  from public.service_offerings so
  join public.barbers b on b.id = so.barber_id and b.active
  where so.any_family = p_family and so.status = 'active'
    and public.slot_problem(
      so.barber_id, p_start, p_start + make_interval(mins => so.duration_min),
      p_start + make_interval(mins => so.duration_min + so.buffer_after_min), null, 'customer') is null
  order by (
      select count(*) from public.appointments ap
      where ap.barber_id = so.barber_id and ap.status = 'booked'
        and (ap.starts_at at time zone public.studio_tz())::date = (p_start at time zone public.studio_tz())::date
    ), b.sort_order
  limit 1
$$;

-- Earliest free start for an offering within the horizon (hero live "next slot").
create function public.next_slot(p_offering uuid)
returns timestamptz
language sql stable security definer set search_path = public, extensions as $$
  select min(x.starts_at) from public.available_slots(
    p_offering,
    (public.app_now() at time zone public.studio_tz())::date,
    (public.app_now() at time zone public.studio_tz())::date + 14) x
$$;

-- ---------------------------------------------------------------- internal helpers
create function public.log_event(p_appt uuid, p_role text, p_event text, p_detail jsonb default '{}', p_staff_only boolean default false)
returns void language sql security definer set search_path = public as $$
  insert into public.appointment_events (appointment_id, at, actor_id, actor_role, event, detail, staff_only)
  values (p_appt, public.app_now(), auth.uid(), p_role, p_event, coalesce(p_detail, '{}'), p_staff_only)
$$;

create function public.log_audit(p_action text, p_entity text, p_entity_id text, p_detail jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into public.audit_events (at, actor_id, actor_role, action, entity, entity_id, detail)
  values (public.app_now(), auth.uid(), public.actor_role(), p_action, p_entity, p_entity_id, coalesce(p_detail, '{}'))
$$;

create function public.enqueue_email(p_appt uuid, p_template text, p_send_after timestamptz, p_dedupe text, p_extra jsonb default '{}')
returns void
language plpgsql security definer set search_path = public as $$
declare
  a record;
begin
  select ap.reference, ap.service_name, ap.price_minor, ap.starts_at, ap.ends_at, ap.booked_for, ap.dependant_label,
         ap.policy, ap.fee_simulated_minor, c.full_name as cname, c.email as cemail, b.name as bname, b.slug as bslug
    into a
  from public.appointments ap
  join public.customers c on c.id = ap.customer_id
  join public.barbers b on b.id = ap.barber_id
  where ap.id = p_appt;
  if not found or a.cemail is null then return; end if;

  insert into public.email_outbox (appointment_id, to_email, template, payload, dedupe_key, send_after)
  values (p_appt, a.cemail, p_template,
    jsonb_build_object(
      'reference', a.reference, 'service', a.service_name, 'price_minor', a.price_minor,
      'starts_at', a.starts_at, 'ends_at', a.ends_at, 'barber', a.bname, 'barber_slug', a.bslug,
      'name', a.cname, 'booked_for', a.booked_for, 'dependant_label', a.dependant_label,
      'policy', a.policy, 'fee_simulated_minor', a.fee_simulated_minor) || coalesce(p_extra, '{}'),
    p_dedupe, p_send_after)
  on conflict (dedupe_key) do nothing;
end $$;

create function public.supersede_reminders(p_appt uuid, p_reason text)
returns void language sql security definer set search_path = public as $$
  update public.email_outbox
     set status = 'superseded', superseded_reason = p_reason
   where appointment_id = p_appt and template = 'reminder' and status = 'queued'
$$;

-- ---------------------------------------------------------------- customer booking
create function public.book_appointment(
  p_offering uuid, p_start timestamptz, p_idem text,
  p_booked_for text default 'self', p_dependant text default null, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  o record;
  cust uuid;
  em text;
  nm text;
  prior jsonb;
  prob text;
  a_end timestamptz;
  occ timestamptz;
  did uuid;
  aid uuid;
  ref text;
  pol jsonb;
  res jsonb;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_idem is null or length(p_idem) < 8 then raise exception 'idempotency_key_required'; end if;
  if p_booked_for not in ('self', 'dependant') then raise exception 'invalid_input'; end if;
  if p_booked_for = 'dependant' and (p_dependant is null or length(btrim(p_dependant)) not between 1 and 40) then
    raise exception 'dependant_name_required';
  end if;
  if p_note is not null and length(p_note) > 500 then raise exception 'note_too_long'; end if;

  select so.id, so.barber_id, so.name, so.price_minor, so.duration_min, so.buffer_after_min into o
  from public.service_offerings so join public.barbers b on b.id = so.barber_id
  where so.id = p_offering and so.status = 'active' and b.active;
  if not found then raise exception 'offering_unavailable'; end if;

  perform pg_advisory_xact_lock(hashtextextended(o.barber_id::text, 0));

  select k.result into prior from public.idempotency_keys k where k.scope = 'book' and k.actor = uid and k.key = p_idem;
  if found then return prior; end if;

  a_end := p_start + make_interval(mins => o.duration_min);
  occ := a_end + make_interval(mins => o.buffer_after_min);
  prob := public.slot_problem(o.barber_id, p_start, a_end, occ, null, 'customer');
  if prob is not null then raise exception '%', prob; end if;

  select c.id into cust from public.customers c where c.user_id = uid;
  if cust is null then
    select u.email into em from auth.users u where u.id = uid;
    select p.full_name into nm from public.profiles p where p.id = uid;
    insert into public.customers (user_id, full_name, email, kind)
    values (uid, coalesce(nm, split_part(em, '@', 1), 'Guest'), em, 'account')
    returning id into cust;
  end if;

  if (select count(*) from public.appointments ap
      where ap.customer_id = cust and ap.status = 'booked' and ap.starts_at > public.app_now()) >= 5
  then raise exception 'booking_limit'; end if;

  if p_booked_for = 'self' and exists (
    select 1 from public.appointments ap
    where ap.customer_id = cust and ap.status = 'booked' and ap.booked_for = 'self'
      and tstzrange(ap.starts_at, ap.ends_at, '[)') && tstzrange(p_start, a_end, '[)'))
  then raise exception 'customer_overlap'; end if;

  pol := public.current_policy();
  ref := public.gen_reference();
  while exists (select 1 from public.appointments ap where ap.reference = ref) loop
    ref := public.gen_reference();
  end loop;

  begin
    insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until, created_by)
    values (o.barber_id, 'appointment', p_start, a_end, occ, uid) returning id into did;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  insert into public.appointments (
    reference, diary_entry_id, customer_id, barber_id, offering_id, service_name, price_minor,
    duration_min, buffer_min, policy, starts_at, ends_at, original_starts_at, source,
    booked_for, dependant_label, customer_note, created_by)
  values (
    ref, did, cust, o.barber_id, o.id, o.name, o.price_minor,
    o.duration_min, o.buffer_after_min, pol, p_start, a_end, p_start, 'web',
    p_booked_for, nullif(btrim(p_dependant), ''), nullif(btrim(p_note), ''), uid)
  returning id into aid;

  perform public.log_event(aid, 'customer', 'booked', jsonb_build_object('starts_at', p_start));
  perform public.enqueue_email(aid, 'confirmed', public.app_now(), 'confirmed:' || aid);
  if p_start - interval '24 hours' > public.app_now() then
    perform public.enqueue_email(aid, 'reminder', p_start - interval '24 hours', 'reminder:' || aid || ':0');
  end if;

  res := jsonb_build_object('id', aid, 'reference', ref, 'starts_at', p_start, 'ends_at', a_end, 'barber_id', o.barber_id);
  insert into public.idempotency_keys (scope, actor, key, result) values ('book', uid, p_idem, res);
  return res;
end $$;

-- What would cancelling cost right now? (UI shows this before the customer confirms.)
create function public.cancel_preview(p_appointment uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a record; late boolean; fee int;
begin
  select ap.* into a from public.appointments ap where ap.id = p_appointment;
  if not found
     or not (coalesce(a.customer_id = public.my_customer_id(), false) or public.can_staff(a.barber_id)) then
    raise exception 'not_found';
  end if;
  late := a.starts_at - public.app_now() < make_interval(mins => (a.policy ->> 'cutoff_minutes')::int);
  fee := case when late then round(a.price_minor * (a.policy ->> 'late_cancel_fee_pct')::numeric / 100)::int else 0 end;
  return jsonb_build_object('late', late, 'fee_simulated_minor', fee,
    'cutoff_minutes', (a.policy ->> 'cutoff_minutes')::int,
    'fee_pct', (a.policy ->> 'late_cancel_fee_pct')::int);
end $$;

create function public.reschedule_appointment(p_appointment uuid, p_new_start timestamptz, p_reason text default null)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  a record;
  staff boolean;
  late boolean;
  mode text;
  new_end timestamptz;
  occ timestamptz;
  prob text;
  role text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select ap.* into a from public.appointments ap where ap.id = p_appointment;
  if not found then raise exception 'not_found'; end if;
  staff := public.can_staff(a.barber_id);
  if not staff and a.customer_id is distinct from public.my_customer_id() then raise exception 'not_found'; end if;

  perform pg_advisory_xact_lock(hashtextextended(a.barber_id::text, 0));
  select ap.* into a from public.appointments ap where ap.id = p_appointment for update;

  role := case when staff then public.actor_role() else 'customer' end;
  if a.status <> 'booked' then raise exception 'invalid_state'; end if;
  if a.starts_at <= public.app_now() and not staff then raise exception 'already_started'; end if;
  if p_new_start = a.starts_at then raise exception 'no_change'; end if;

  late := a.starts_at - public.app_now() < make_interval(mins => (a.policy ->> 'cutoff_minutes')::int);

  if late and not staff then
    -- inside the notice window a customer cannot move the booking themselves: the studio reviews the request
    update public.appointments
       set late_review_requested_at = public.app_now(), late_review_to = p_new_start
     where id = a.id;
    perform public.log_event(a.id, 'customer', 'late_review_requested', jsonb_build_object('requested_start', p_new_start));
    return jsonb_build_object('outcome', 'review_requested');
  end if;
  if late and staff and (p_reason is null or btrim(p_reason) = '') then raise exception 'reason_required'; end if;

  new_end := p_new_start + make_interval(mins => a.duration_min);
  occ := new_end + make_interval(mins => a.buffer_min);
  mode := case when staff then 'staff' else 'customer' end;
  prob := public.slot_problem(a.barber_id, p_new_start, new_end, occ, a.diary_entry_id, mode);
  if prob is not null then raise exception '%', prob; end if;

  if not staff and exists (
    select 1 from public.appointments ap
    where ap.customer_id = a.customer_id and ap.id <> a.id and ap.status = 'booked' and ap.booked_for = 'self'
      and a.booked_for = 'self' and tstzrange(ap.starts_at, ap.ends_at, '[)') && tstzrange(p_new_start, new_end, '[)'))
  then raise exception 'customer_overlap'; end if;

  -- update in place: if anything fails the original booking is untouched
  begin
    update public.diary_entries set starts_at = p_new_start, ends_at = new_end, occupied_until = occ
     where id = a.diary_entry_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  update public.appointments
     set starts_at = p_new_start, ends_at = new_end, rescheduled_count = rescheduled_count + 1,
         late_review_requested_at = null, late_review_to = null
   where id = a.id;

  perform public.log_event(a.id, role, 'rescheduled',
    jsonb_build_object('from', a.starts_at, 'to', p_new_start));
  if late and staff then
    perform public.log_event(a.id, role, 'late_override', jsonb_build_object('reason', p_reason), true);
    perform public.log_audit('reschedule_override', 'appointment', a.id::text,
      jsonb_build_object('reason', p_reason, 'reference', a.reference));
  end if;

  perform public.supersede_reminders(a.id, 'rescheduled');
  perform public.enqueue_email(a.id, 'rescheduled', public.app_now(),
    'rescheduled:' || a.id || ':' || (a.rescheduled_count + 1),
    jsonb_build_object('previous_starts_at', a.starts_at));
  if p_new_start - interval '24 hours' > public.app_now() then
    perform public.enqueue_email(a.id, 'reminder', p_new_start - interval '24 hours',
      'reminder:' || a.id || ':' || (a.rescheduled_count + 1));
  end if;

  return jsonb_build_object('outcome', 'rescheduled', 'starts_at', p_new_start, 'ends_at', new_end);
end $$;

create function public.cancel_appointment(
  p_appointment uuid, p_reason text default null, p_waive_fee boolean default false, p_waive_reason text default null
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  uid uuid := auth.uid();
  a record;
  staff boolean;
  late boolean;
  fee int := 0;
  role text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select ap.* into a from public.appointments ap where ap.id = p_appointment for update;
  if not found then raise exception 'not_found'; end if;
  staff := public.can_staff(a.barber_id);
  if not staff and a.customer_id is distinct from public.my_customer_id() then raise exception 'not_found'; end if;
  if a.status <> 'booked' then raise exception 'invalid_state'; end if;
  if a.starts_at <= public.app_now() and not staff then raise exception 'already_started'; end if;

  role := case when staff then public.actor_role() else 'customer' end;
  late := a.starts_at - public.app_now() < make_interval(mins => (a.policy ->> 'cutoff_minutes')::int);
  if late then
    fee := round(a.price_minor * (a.policy ->> 'late_cancel_fee_pct')::numeric / 100)::int;
  end if;
  if p_waive_fee and not staff then raise exception 'forbidden'; end if;
  if p_waive_fee and fee > 0 and (p_waive_reason is null or btrim(p_waive_reason) = '') then
    raise exception 'reason_required';
  end if;

  update public.diary_entries set active = false where id = a.diary_entry_id;
  update public.appointments
     set status = 'cancelled', cancelled_at = public.app_now(), cancelled_by_role = role,
         cancel_reason = nullif(btrim(p_reason), ''),
         fee_simulated_minor = case when p_waive_fee then 0 else fee end,
         fee_waived = (p_waive_fee and fee > 0),
         fee_waiver_reason = case when p_waive_fee and fee > 0 then btrim(p_waive_reason) end
   where id = a.id;

  perform public.log_event(a.id, role, 'cancelled',
    jsonb_build_object('late', late, 'fee_simulated_minor', case when p_waive_fee then 0 else fee end));
  if p_waive_fee and fee > 0 then
    perform public.log_event(a.id, role, 'fee_waived', jsonb_build_object('reason', p_waive_reason, 'amount', fee), true);
    perform public.log_audit('fee_waived', 'appointment', a.id::text,
      jsonb_build_object('reason', p_waive_reason, 'amount_minor', fee, 'reference', a.reference));
  end if;
  perform public.supersede_reminders(a.id, 'cancelled');
  perform public.enqueue_email(a.id, 'cancelled', public.app_now(), 'cancelled:' || a.id);

  return jsonb_build_object('outcome', 'cancelled', 'late', late, 'fee_simulated_minor', case when p_waive_fee then 0 else fee end);
end $$;

-- ---------------------------------------------------------------- staff actions
create function public.mark_appointment(
  p_appointment uuid, p_outcome text, p_waive_fee boolean default false, p_waive_reason text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  a record;
  fee int := 0;
  role text;
begin
  if p_outcome not in ('completed', 'no_show') then raise exception 'invalid_input'; end if;
  select ap.* into a from public.appointments ap where ap.id = p_appointment for update;
  if not found or not public.can_staff(a.barber_id) then raise exception 'not_found'; end if;
  if a.status <> 'booked' then raise exception 'invalid_state'; end if;
  if a.starts_at > public.app_now() then raise exception 'not_started'; end if;
  role := public.actor_role();

  if p_outcome = 'completed' then
    update public.appointments set status = 'completed', completed_at = public.app_now() where id = a.id;
    perform public.log_event(a.id, role, 'completed');
    return jsonb_build_object('outcome', 'completed');
  end if;

  fee := round(a.price_minor * (a.policy ->> 'no_show_fee_pct')::numeric / 100)::int;
  if p_waive_fee and fee > 0 and (p_waive_reason is null or btrim(p_waive_reason) = '') then
    raise exception 'reason_required';
  end if;
  update public.appointments
     set status = 'no_show', no_show_at = public.app_now(),
         fee_simulated_minor = case when p_waive_fee then 0 else fee end,
         fee_waived = (p_waive_fee and fee > 0),
         fee_waiver_reason = case when p_waive_fee and fee > 0 then btrim(p_waive_reason) end
   where id = a.id;
  perform public.log_event(a.id, role, 'no_show',
    jsonb_build_object('fee_simulated_minor', case when p_waive_fee then 0 else fee end));
  if p_waive_fee and fee > 0 then
    perform public.log_event(a.id, role, 'fee_waived', jsonb_build_object('reason', p_waive_reason, 'amount', fee), true);
    perform public.log_audit('fee_waived', 'appointment', a.id::text,
      jsonb_build_object('reason', p_waive_reason, 'amount_minor', fee, 'reference', a.reference));
  end if;
  return jsonb_build_object('outcome', 'no_show', 'fee_simulated_minor', case when p_waive_fee then 0 else fee end);
end $$;

-- Phone and walk-in bookings made by staff.
create function public.staff_create_appointment(
  p_offering uuid, p_start timestamptz, p_name text, p_phone text default null, p_email text default null,
  p_source text default 'phone', p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  o record;
  cust uuid;
  prob text;
  a_end timestamptz;
  occ timestamptz;
  did uuid;
  aid uuid;
  ref text;
  role text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if p_source not in ('phone', 'walk_in') then raise exception 'invalid_input'; end if;
  if p_name is null or length(btrim(p_name)) < 1 then raise exception 'name_required'; end if;

  select so.id, so.barber_id, so.name, so.price_minor, so.duration_min, so.buffer_after_min into o
  from public.service_offerings so join public.barbers b on b.id = so.barber_id
  where so.id = p_offering and so.status = 'active' and b.active;
  if not found then raise exception 'offering_unavailable'; end if;
  if not public.can_staff(o.barber_id) then raise exception 'forbidden'; end if;
  role := public.actor_role();

  perform pg_advisory_xact_lock(hashtextextended(o.barber_id::text, 0));
  a_end := p_start + make_interval(mins => o.duration_min);
  occ := a_end + make_interval(mins => o.buffer_after_min);
  prob := public.slot_problem(o.barber_id, p_start, a_end, occ, null, 'staff');
  if prob is not null then raise exception '%', prob; end if;

  if p_email is not null and btrim(p_email) <> '' then
    select c.id into cust from public.customers c where lower(c.email) = lower(btrim(p_email)) limit 1;
  end if;
  if cust is null then
    insert into public.customers (full_name, email, phone, kind)
    values (btrim(p_name), nullif(btrim(p_email), ''), nullif(btrim(p_phone), ''), p_source)
    returning id into cust;
  end if;

  ref := public.gen_reference();
  while exists (select 1 from public.appointments ap where ap.reference = ref) loop
    ref := public.gen_reference();
  end loop;

  begin
    insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until, created_by)
    values (o.barber_id, 'appointment', p_start, a_end, occ, uid) returning id into did;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  insert into public.appointments (
    reference, diary_entry_id, customer_id, barber_id, offering_id, service_name, price_minor,
    duration_min, buffer_min, policy, starts_at, ends_at, original_starts_at, source, customer_note, created_by)
  values (
    ref, did, cust, o.barber_id, o.id, o.name, o.price_minor,
    o.duration_min, o.buffer_after_min, public.current_policy(), p_start, a_end, p_start, p_source,
    nullif(btrim(p_note), ''), uid)
  returning id into aid;

  perform public.log_event(aid, role, 'booked', jsonb_build_object('source', p_source));
  perform public.enqueue_email(aid, 'confirmed', public.app_now(), 'confirmed:' || aid);
  if p_start - interval '24 hours' > public.app_now() then
    perform public.enqueue_email(aid, 'reminder', p_start - interval '24 hours', 'reminder:' || aid || ':0');
  end if;
  return jsonb_build_object('id', aid, 'reference', ref, 'starts_at', p_start, 'ends_at', a_end);
end $$;

-- A block (break, admin, anything) occupies the diary like an appointment, so slots vanish immediately.
create function public.create_block(p_barber uuid, p_start timestamptz, p_end timestamptz, p_reason text default null)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  did uuid;
  clashes int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not public.can_staff(p_barber) then raise exception 'forbidden'; end if;
  if p_end <= p_start then raise exception 'invalid_input'; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_barber::text, 0));
  select count(*) into clashes from public.diary_entries x
  where x.active and x.barber_id = p_barber
    and tstzrange(x.starts_at, x.occupied_until, '[)') && tstzrange(p_start, p_end, '[)');
  if clashes > 0 then
    raise exception 'block_conflict' using detail = clashes::text;
  end if;

  begin
    insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until, reason, created_by)
    values (p_barber, 'block', p_start, p_end, p_end, nullif(btrim(p_reason), ''), auth.uid())
    returning id into did;
  exception when exclusion_violation then
    raise exception 'block_conflict';
  end;
  perform public.log_audit('block_created', 'diary_entry', did::text,
    jsonb_build_object('barber_id', p_barber, 'starts_at', p_start, 'ends_at', p_end, 'reason', p_reason));
  return jsonb_build_object('id', did);
end $$;

create function public.remove_block(p_entry uuid) returns void
language plpgsql security definer set search_path = public as $$
declare x record;
begin
  select d.* into x from public.diary_entries d where d.id = p_entry and d.kind = 'block' and d.active for update;
  if not found or not public.can_staff(x.barber_id) then raise exception 'not_found'; end if;
  update public.diary_entries set active = false where id = x.id;
  perform public.log_audit('block_removed', 'diary_entry', x.id::text, jsonb_build_object('barber_id', x.barber_id));
end $$;

-- ---------------------------------------------------------------- time off (owner)
create function public.time_off_conflicts(p_barber uuid, p_from timestamptz, p_to timestamptz)
returns table (appointment_id uuid, reference text, customer_name text, service_name text, starts_at timestamptz, barber_id uuid)
language sql stable security definer set search_path = public as $$
  select ap.id, ap.reference, c.full_name, ap.service_name, ap.starts_at, ap.barber_id
  from public.appointments ap join public.customers c on c.id = ap.customer_id
  where ap.status = 'booked'
    and (p_barber is null or ap.barber_id = p_barber)
    and tstzrange(ap.starts_at, ap.ends_at, '[)') && tstzrange(p_from, p_to, '[)')
    and (public.is_owner() or ap.barber_id = public.my_barber_id())
  order by ap.starts_at
$$;

create function public.add_time_off(
  p_barber uuid, p_from timestamptz, p_to timestamptz, p_kind text, p_reason text default null,
  p_acknowledge boolean default false
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  n int;
  eid uuid;
begin
  if not public.is_owner() then raise exception 'forbidden'; end if;
  if p_to <= p_from or p_kind not in ('time_off', 'holiday', 'studio_closure') then raise exception 'invalid_input'; end if;
  select count(*) into n from public.time_off_conflicts(p_barber, p_from, p_to);
  if n > 0 and not p_acknowledge then
    raise exception 'time_off_conflict' using detail = n::text;
  end if;
  insert into public.schedule_exceptions (barber_id, kind, during, reason, created_by)
  values (p_barber, p_kind, tstzrange(p_from, p_to, '[)'), coalesce(btrim(p_reason), ''), auth.uid())
  returning id into eid;
  perform public.log_audit('time_off_added', 'schedule_exception', eid::text,
    jsonb_build_object('barber_id', p_barber, 'from', p_from, 'to', p_to, 'conflicts', n, 'reason', p_reason));
  return jsonb_build_object('id', eid, 'conflicts', n);
end $$;

create function public.remove_time_off(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'forbidden'; end if;
  delete from public.schedule_exceptions where id = p_id;
  perform public.log_audit('time_off_removed', 'schedule_exception', p_id::text);
end $$;

-- ---------------------------------------------------------------- owner settings
-- New policy applies to bookings made from now on; existing appointments keep their snapshot.
create function public.set_policy(p_cutoff int, p_late_pct int, p_no_show_pct int, p_note text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if not public.is_owner() then raise exception 'forbidden'; end if;
  insert into public.policy_versions (effective_from, cutoff_minutes, late_cancel_fee_pct, no_show_fee_pct, source_note, created_by)
  values (public.app_now(), p_cutoff, p_late_pct, p_no_show_pct, p_note, auth.uid())
  returning id into pid;
  perform public.log_audit('policy_changed', 'policy_version', pid::text,
    jsonb_build_object('cutoff', p_cutoff, 'late', p_late_pct, 'no_show', p_no_show_pct));
  return pid;
end $$;

-- ---------------------------------------------------------------- counts (RLS applies: security invoker)
create function public.studio_counts(p_from timestamptz, p_to timestamptz, p_barber uuid default null)
returns table (booked bigint, completed bigint, cancelled bigint, no_show bigint, fees_simulated_minor bigint, scope text)
language sql stable security invoker set search_path = public as $$
  select
    count(*) filter (where ap.status = 'booked'),
    count(*) filter (where ap.status = 'completed'),
    count(*) filter (where ap.status = 'cancelled'),
    count(*) filter (where ap.status = 'no_show'),
    coalesce(sum(ap.fee_simulated_minor), 0)::bigint,
    case when public.is_owner() then 'whole studio' else 'your appointments' end
  from public.appointments ap
  where ap.starts_at >= p_from and ap.starts_at < p_to
    and (p_barber is null or ap.barber_id = p_barber)
$$;
