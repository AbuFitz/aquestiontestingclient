-- REPHAIR booking demo: row-level security and grants.
-- Default-deny: Supabase grants tables/functions to anon and authenticated by default, so everything is revoked first
-- and then re-granted narrowly. Clients can read what their role may see, and can only write through the functions in 0002.

set search_path = public, extensions;

-- ---------------------------------------------------------------- revoke the defaults
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from public, anon, authenticated;

-- ---------------------------------------------------------------- enable RLS everywhere
alter table public.studio enable row level security;
alter table public.studio_hours enable row level security;
alter table public.policy_versions enable row level security;
alter table public.profiles enable row level security;
alter table public.barbers enable row level security;
alter table public.memberships enable row level security;
alter table public.customers enable row level security;
alter table public.service_offerings enable row level security;
alter table public.working_periods enable row level security;
alter table public.schedule_exceptions enable row level security;
alter table public.diary_entries enable row level security;
alter table public.appointments enable row level security;
alter table public.appointment_staff_notes enable row level security;
alter table public.appointment_events enable row level security;
alter table public.audit_events enable row level security;
alter table public.email_templates enable row level security;
alter table public.email_outbox enable row level security;
alter table public.demo_clock enable row level security;
alter table public.idempotency_keys enable row level security;  -- no policies: only security-definer functions touch it

-- ---------------------------------------------------------------- public read (what the website itself shows)
grant select on public.studio, public.studio_hours, public.policy_versions, public.demo_clock to anon, authenticated;
create policy studio_read on public.studio for select to anon, authenticated using (true);
create policy studio_hours_read on public.studio_hours for select to anon, authenticated using (true);
create policy policy_read on public.policy_versions for select to anon, authenticated using (true);
create policy demo_clock_read on public.demo_clock for select to anon, authenticated using (true);

grant select (id, slug, name, bio_line, active, sort_order) on public.barbers to anon, authenticated;
create policy barbers_read on public.barbers for select to anon, authenticated using (active or public.is_owner());

grant select on public.service_offerings to anon, authenticated;
create policy offerings_read on public.service_offerings for select to anon, authenticated
  using (status in ('active', 'pending') or public.is_owner());

-- ---------------------------------------------------------------- owner-managed settings
grant update (name, timezone, slot_step_minutes, lead_time_minutes, booking_horizon_days, updated_at) on public.studio to authenticated;
create policy studio_owner_update on public.studio for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant update (opens, closes) on public.studio_hours to authenticated;
create policy studio_hours_owner_update on public.studio_hours for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant update (name, bio_line, active, sort_order) on public.barbers to authenticated;
create policy barbers_owner_update on public.barbers for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant update (name, description, price_minor, duration_min, buffer_after_min, status, sort_order) on public.service_offerings to authenticated;
create policy offerings_owner_update on public.service_offerings for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant select, insert, update, delete on public.working_periods to authenticated;
create policy working_periods_read on public.working_periods for select to authenticated
  using (public.can_staff(barber_id));
create policy working_periods_owner_ins on public.working_periods for insert to authenticated
  with check (public.is_owner());
create policy working_periods_owner_upd on public.working_periods for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
create policy working_periods_owner_del on public.working_periods for delete to authenticated
  using (public.is_owner());

grant select on public.schedule_exceptions to authenticated;
create policy exceptions_read on public.schedule_exceptions for select to authenticated
  using (public.is_staff() and (barber_id is null or public.can_staff(barber_id)));

grant select, update (subject, heading, intro, updated_by, updated_at) on public.email_templates to authenticated;
create policy templates_owner_read on public.email_templates for select to authenticated using (public.is_owner());
create policy templates_owner_update on public.email_templates for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant select on public.audit_events to authenticated;
create policy audit_owner_read on public.audit_events for select to authenticated using (public.is_owner());

-- ---------------------------------------------------------------- people
grant select on public.memberships to authenticated;
create policy memberships_self on public.memberships for select to authenticated
  using (user_id = auth.uid() or public.is_owner());

grant select, update (full_name, phone) on public.profiles to authenticated;
create policy profiles_self_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_owner());
create policy profiles_self_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select, update (full_name, phone) on public.customers to authenticated;
create policy customers_read on public.customers for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_owner()
    or exists (select 1 from public.appointments a
               where a.customer_id = customers.id and a.barber_id = public.my_barber_id())
  );
create policy customers_self_update on public.customers for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------- diary and appointments (read only; writes via functions)
grant select on public.diary_entries to authenticated;
create policy diary_staff_read on public.diary_entries for select to authenticated
  using (public.can_staff(barber_id));

grant select on public.appointments to authenticated;
create policy appointments_read on public.appointments for select to authenticated
  using (customer_id = public.my_customer_id() or public.can_staff(barber_id));

grant select, insert, update on public.appointment_staff_notes to authenticated;
create policy notes_staff_read on public.appointment_staff_notes for select to authenticated
  using (exists (select 1 from public.appointments a where a.id = appointment_id and public.can_staff(a.barber_id)));
create policy notes_staff_ins on public.appointment_staff_notes for insert to authenticated
  with check (exists (select 1 from public.appointments a where a.id = appointment_id and public.can_staff(a.barber_id)));
create policy notes_staff_upd on public.appointment_staff_notes for update to authenticated
  using (exists (select 1 from public.appointments a where a.id = appointment_id and public.can_staff(a.barber_id)))
  with check (exists (select 1 from public.appointments a where a.id = appointment_id and public.can_staff(a.barber_id)));

grant select on public.appointment_events to authenticated;
create policy events_read on public.appointment_events for select to authenticated
  using (
    exists (select 1 from public.appointments a where a.id = appointment_id)   -- appointment RLS applies here
    and (not staff_only or public.is_staff())
  );

-- Emails: visible to whoever can see the appointment (the customer, or staff on that lane). Written only by the server.
grant select on public.email_outbox to authenticated;
create policy outbox_read on public.email_outbox for select to authenticated
  using (appointment_id is not null and exists (select 1 from public.appointments a where a.id = appointment_id));

-- ---------------------------------------------------------------- function grants
-- Helpers that RLS expressions call run as the caller, so the caller needs execute.
grant execute on function
  public.app_now(), public.studio_tz(), public.is_owner(), public.is_staff(), public.my_barber_id(),
  public.my_customer_id(), public.can_staff(uuid), public.actor_role(), public.current_policy()
  to anon, authenticated;

-- Public, read-only availability.
grant execute on function
  public.available_slots(uuid, date, date),
  public.available_slots_any(text, date, date),
  public.pick_any_offering(text, timestamptz),
  public.next_slot(uuid)
  to anon, authenticated;

-- Signed-in actions. Each function re-checks who the caller is.
grant execute on function
  public.book_appointment(uuid, timestamptz, text, text, text, text),
  public.cancel_preview(uuid),
  public.reschedule_appointment(uuid, timestamptz, text),
  public.cancel_appointment(uuid, text, boolean, text),
  public.mark_appointment(uuid, text, boolean, text),
  public.staff_create_appointment(uuid, timestamptz, text, text, text, text, text),
  public.create_block(uuid, timestamptz, timestamptz, text),
  public.remove_block(uuid),
  public.time_off_conflicts(uuid, timestamptz, timestamptz),
  public.add_time_off(uuid, timestamptz, timestamptz, text, text, boolean),
  public.remove_time_off(uuid),
  public.set_policy(int, int, int, text),
  public.studio_counts(timestamptz, timestamptz, uuid)
  to authenticated;

-- Internal only (slot_problem, log_event, log_audit, enqueue_email, supersede_reminders, gen_reference,
-- handle_new_user) are deliberately not granted to any API role.
