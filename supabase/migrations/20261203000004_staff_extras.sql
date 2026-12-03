-- Staff can decline a customer's late reschedule request (the original booking simply stays as it was).
set search_path = public, extensions;

create function public.decline_late_request(p_appointment uuid, p_reason text default null)
returns void
language plpgsql security definer set search_path = public, extensions as $$
#variable_conflict use_column
declare a record;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select ap.* into a from public.appointments ap where ap.id = p_appointment for update;
  if not found then raise exception 'not_found'; end if;
  if not public.can_staff(a.barber_id) then raise exception 'not_found'; end if;
  if a.late_review_to is null or a.status <> 'booked' then raise exception 'invalid_state'; end if;
  update public.appointments set late_review_requested_at = null, late_review_to = null where id = a.id;
  perform public.log_event(a.id, public.actor_role(), 'late_request_declined',
    jsonb_build_object('requested_start', a.late_review_to, 'reason', nullif(btrim(coalesce(p_reason, '')), '')));
end $$;

grant execute on function public.decline_late_request(uuid, text) to authenticated;
