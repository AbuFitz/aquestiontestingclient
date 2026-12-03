// Database error codes (see supabase/migrations/0002) -> words a customer or barber can act on.
const MESSAGES: Record<string, string> = {
  slot_taken: 'That time has just been taken. Pick another time below.',
  customer_overlap: 'You already have a booking at that time.',
  too_soon: 'That time is too close to now to book online. Pick a later time.',
  in_past: 'That time has already passed.',
  beyond_horizon: 'That day is further ahead than we take bookings.',
  outside_hours: 'The barber is not working at that time.',
  off_grid: 'Pick one of the listed times.',
  time_off: 'The barber is not available at that time.',
  offering_unavailable: 'That service is not available to book online.',
  booking_limit: 'You have reached the limit of upcoming bookings. Cancel one to book another.',
  dependant_name_required: 'Add the first name of the person you are booking for.',
  note_too_long: 'Keep your note under 500 characters.',
  not_authenticated: 'Sign in to continue.',
  not_found: 'We couldn’t find that booking.',
  invalid_state: 'That booking can no longer be changed.',
  already_started: 'That appointment has already started.',
  no_change: 'That is the time you already have.',
  reason_required: 'Add a short reason for the record.',
  forbidden: 'You don’t have access to do that.',
  not_started: 'You can mark an appointment once it has started.',
  block_conflict: 'That time already has appointments in it. Move or cancel them first.',
  time_off_conflict: 'There are bookings in that period. Review them before saving.',
  invalid_input: 'Something in that request wasn’t valid. Check the details and try again.',
  name_required: 'Add the customer’s name.',
  idempotency_key_required: 'Please try again.',
  preview_gate: 'This preview session has expired. Reload the page and enter the access code again.',
};

export function friendly(message: string | undefined | null) {
  const code = (message ?? '').trim();
  return { code, message: MESSAGES[code] ?? 'Something went wrong on our side. Nothing has been changed. Please try again.' };
}
export type ActionResult<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; code: string; message: string };
