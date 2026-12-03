// Database-level proof of the booking rules, run against the real local Supabase Postgres with real RLS roles.
// Demo clock (from the seed): Thu 3 Dec 2026 09:30 GMT. Studio rules: 2h lead time, 28-day horizon, 15-min grid,
// cutoff 2h (a change strictly inside two hours is "late"; exactly two hours is not).
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { connect, begin, actAs, asSuper, rollback, U, offering, barberId, book, slots, expectErr, idem } from './helpers.mjs';

const FRI = '2026-12-04';
let c, jackHaircut, seanHCB, craigHaircut, jackId, craigId, seanId;
const setClock = async (iso) => { await asSuper(c); await c.query(`update public.demo_clock set fixed_now = $1 where id`, [iso]); };
const rows = async (sql, params) => (await c.query(sql, params)).rows;

before(async () => {
  c = await connect();
  jackHaircut = await offering(c, 'jack', 'haircut');
  seanHCB = await offering(c, 'sean', 'haircut-and-beard-work');
  craigHaircut = await offering(c, 'craig', 'full-haircut');
  [jackId, craigId, seanId] = await Promise.all(['jack', 'craig', 'sean'].map((s) => barberId(c, s)));
});
after(async () => { await c.end(); });

describe('anonymous availability', () => {
  test('anon can read free slots, nothing else', async () => {
    await begin(c, 'anon');
    const s = await slots(c, jackHaircut, FRI, FRI);
    assert.ok(s.includes('2026-12-04T14:00:00.000Z'), 'Jack is free at 14:00 on Friday');
    await expectErr(c, 'select * from public.appointments', [], 'permission denied');
    await expectErr(c, 'select * from public.customers', [], 'permission denied');
    await expectErr(c, 'select * from public.diary_entries', [], 'permission denied');
    await expectErr(c, 'select * from public.email_outbox', [], 'permission denied');
    await expectErr(c, `select public.book_appointment($1, now(), 'abcdefgh1', 'self', null, null)`, [jackHaircut], 'permission denied');
    await expectErr(c, 'select public.slot_problem($1, now(), now(), now(), null, $2)', [jackId, 'staff'], 'permission denied');
    await rollback(c);
  });

  test('lead time, horizon, closed days and the full Saturday', async () => {
    await begin(c, 'anon');
    const today = await slots(c, jackHaircut, '2026-12-03', '2026-12-03');
    assert.ok(today.every((t) => t >= '2026-12-03T11:30:00.000Z'), 'nothing earlier than now + 2h lead time');
    assert.equal((await slots(c, jackHaircut, '2026-12-06', '2026-12-06')).length, 0, 'Sunday closed');
    assert.equal((await slots(c, jackHaircut, '2026-12-05', '2026-12-05')).length, 0, 'Saturday 5 Dec is fully booked');
    assert.equal((await slots(c, craigHaircut, '2026-12-05', '2026-12-05')).length, 0);
    const any = await rows(`select count(*)::int n from public.available_slots_any('haircut', '2026-12-05', '2026-12-05')`);
    assert.equal(any[0].n, 0, 'no barber has a Saturday haircut slot');
    assert.equal((await slots(c, jackHaircut, '2027-02-01', '2027-02-01')).length, 0, 'beyond the 28-day horizon');
    const next = (await rows(`select public.next_slot($1) t`, [jackHaircut]))[0].t;
    assert.ok(next && next > new Date('2026-12-03T11:29:00Z'));
    await rollback(c);
  });
});

describe('booking, scope and idempotency', () => {
  test('Casey books Jack Friday 14:00; only the right people can see it', async () => {
    await begin(c, U.casey);
    const key = idem();
    const r = await book(c, jackHaircut, `${FRI}T14:00:00Z`, key);
    assert.match(r.reference, /^RPH-[A-Z2-9]{6}$/);

    const again = await book(c, jackHaircut, `${FRI}T14:00:00Z`, key); // retry with the same key
    assert.equal(again.id, r.id, 'idempotent: same appointment back');
    assert.equal((await rows(`select count(*)::int n from public.appointments where id = $1`, [r.id]))[0].n, 1);

    const a = (await rows(`select price_minor, duration_min, service_name, status from public.appointments where id = $1`, [r.id]))[0];
    assert.deepEqual([a.price_minor, a.duration_min, a.service_name, a.status], [3000, 30, 'Haircut', 'booked']);

    const mail = await rows(`select template, status, send_after from public.email_outbox where appointment_id = $1 order by template`, [r.id]);
    assert.deepEqual(mail.map((m) => m.template), ['confirmed', 'reminder']);
    assert.equal(mail.find((m) => m.template === 'reminder').send_after.toISOString(), '2026-12-03T14:00:00.000Z', 'reminder 24h before');

    for (const [who, expected] of [[U.riley, 0], [U.sean, 0], [U.craig, 0], [U.jack, 1], [U.owner, 1], [U.casey, 1]]) {
      await actAs(c, who);
      const seen = (await rows(`select count(*)::int n from public.appointments where id = $1`, [r.id]))[0].n;
      assert.equal(seen, expected, `${who} sees ${expected}`);
    }
    await actAs(c, 'anon');
    assert.ok(!(await slots(c, jackHaircut, FRI, FRI)).includes('2026-12-04T14:00:00.000Z'), 'booked slot is gone from availability');
    await rollback(c);
  });

  test('inputs are validated server side', async () => {
    await begin(c, U.casey);
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, `${FRI}T14:07:00Z`, idem()], 'off_grid');
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, `${FRI}T09:00:00Z`, idem()], 'outside_hours');
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, '2026-12-03T10:00:00Z', idem()], 'too_soon');
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, '2026-12-02T10:00:00Z', idem()], 'in_past');
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, '2027-03-01T10:00:00Z', idem()], 'beyond_horizon');
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, '2026-12-06T11:00:00Z', idem()], 'outside_hours'); // Sunday
    await expectErr(c, `select public.book_appointment($1, $2, $3, 'dependant', null)`, [jackHaircut, `${FRI}T14:00:00Z`, idem()], 'dependant_name_required');
    await expectErr(c, `select public.book_appointment($1, $2, 'short')`, [jackHaircut, `${FRI}T14:00:00Z`], 'idempotency_key_required');
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, ['00000000-0000-0000-0000-000000000000', `${FRI}T14:00:00Z`, idem()], 'offering_unavailable');
    await rollback(c);
  });

  test("Sean's pending V.I.P has no duration and cannot be booked", async () => {
    await begin(c, U.casey);
    const vip = await offering(c, 'sean', 'vip');
    const o = (await rows(`select status, duration_min, price_minor from public.service_offerings where id = $1`, [vip]))[0];
    assert.deepEqual([o.status, o.duration_min, o.price_minor], ['pending', null, 3500]);
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [vip, `${FRI}T14:00:00Z`, idem()], 'offering_unavailable');
    await rollback(c);
  });

  test('a customer cannot be in two places at once; a dependant booking is separate', async () => {
    await begin(c);
    // Craig's Friday lunch period is booked solid in the seed, so clear his 14:00-15:00 window inside this rolled-back transaction
    await c.query(`delete from public.appointments where barber_id = $1 and starts_at >= $2 and starts_at < $3`, [craigId, `${FRI}T13:45:00Z`, `${FRI}T15:00:00Z`]);
    await c.query(`delete from public.diary_entries d where d.barber_id = $1 and d.starts_at >= $2 and d.starts_at < $3 and not exists (select 1 from public.appointments a where a.diary_entry_id = d.id)`, [craigId, `${FRI}T13:45:00Z`, `${FRI}T15:00:00Z`]);
    await actAs(c, U.casey);
    const first = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [craigHaircut, `${FRI}T14:15:00Z`, idem()], 'customer_overlap');
    const kid = await book(c, craigHaircut, `${FRI}T14:15:00Z`, idem(), ['dependant', 'Sam', null]);
    assert.ok(kid.id !== first.id);
    await rollback(c);
  });

  test('"Any available barber" picks a free barber and exposes their price and duration', async () => {
    await begin(c, 'anon');
    const picked = (await rows(`select public.pick_any_offering('haircut', $1) id`, [`${FRI}T14:00:00Z`]))[0].id;
    const o = (await rows(`select b.name, so.price_minor, so.duration_min from public.service_offerings so join public.barbers b on b.id = so.barber_id where so.id = $1`, [picked]))[0];
    assert.ok(['Sean Thomas', 'Craig Lowe', 'Jack Gunner'].includes(o.name) && o.price_minor > 0 && o.duration_min > 0);
    await rollback(c);
  });
});

describe('moving a booking', () => {
  test('reschedule returns the old slot, replaces the reminder and keeps the original on failure', async () => {
    await begin(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await actAs(c, 'anon');
    const free = await slots(c, jackHaircut, FRI, FRI);
    const alt = free.find((s) => s > '2026-12-04T15:00:00.000Z');
    assert.ok(alt, 'there is a later free slot to move to');

    // failure first: Riley takes `alt`, so Casey cannot move onto it and keeps the original
    await actAs(c, U.riley);
    await book(c, jackHaircut, alt);
    await actAs(c, U.casey);
    await expectErr(c, `select public.reschedule_appointment($1, $2)`, [b.id, alt], 'slot_taken');
    const kept = (await rows(`select starts_at, rescheduled_count from public.appointments where id = $1`, [b.id]))[0];
    assert.equal(kept.starts_at.toISOString(), `${FRI}T14:00:00.000Z`);
    assert.equal(kept.rescheduled_count, 0);

    // success: move 14:00 -> a different free slot
    await actAs(c, 'anon');
    const alt2 = (await slots(c, jackHaircut, FRI, FRI)).find((s) => s > alt);
    assert.ok(alt2);
    await actAs(c, U.casey);
    const res = (await rows(`select public.reschedule_appointment($1, $2) r`, [b.id, alt2]))[0].r;
    assert.equal(res.outcome, 'rescheduled');
    await actAs(c, 'anon');
    assert.ok((await slots(c, jackHaircut, FRI, FRI)).includes(`${FRI}T14:00:00.000Z`), 'the original slot is free again');

    await actAs(c, U.casey);
    const mail = await rows(`select template, status, send_after, payload from public.email_outbox where appointment_id = $1 order by created_at, template`, [b.id]);
    const reminders = mail.filter((m) => m.template === 'reminder');
    assert.equal(reminders.length, 2);
    assert.equal(reminders.filter((m) => m.status === 'superseded').length, 1, 'old reminder superseded');
    const live = reminders.find((m) => m.status === 'queued');
    assert.equal(live.send_after.getTime(), new Date(alt2).getTime() - 24 * 3600 * 1000, 'new reminder 24h before the new time');
    const moved = mail.find((m) => m.template === 'rescheduled');
    assert.equal(moved.payload.previous_starts_at, `${FRI}T14:00:00+00:00`);
    await rollback(c);
  });

  test('inside the notice window a customer can only ask; staff override needs a reason and is logged', async () => {
    await begin(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await setClock(`${FRI}T13:00:00Z`); // one hour before
    await actAs(c, U.casey);
    const req = (await rows(`select public.reschedule_appointment($1, $2) r`, [b.id, `${FRI}T15:00:00Z`]))[0].r;
    assert.equal(req.outcome, 'review_requested');
    const still = (await rows(`select starts_at, late_review_to from public.appointments where id = $1`, [b.id]))[0];
    assert.equal(still.starts_at.toISOString(), `${FRI}T14:00:00.000Z`, 'not moved');
    assert.ok(still.late_review_to, 'request recorded for staff');

    await actAs(c, U.jack);
    await expectErr(c, `select public.reschedule_appointment($1, $2)`, [b.id, `${FRI}T15:00:00Z`], 'reason_required');
    const ok = (await rows(`select public.reschedule_appointment($1, $2, $3) r`, [b.id, `${FRI}T15:00:00Z`, 'Customer phoned from the bus']))[0].r;
    assert.equal(ok.outcome, 'rescheduled');
    const audit = await rows(`select action from public.audit_events`);
    assert.equal(audit.length, 0, 'a barber cannot read the owner audit trail');
    await actAs(c, U.owner);
    assert.ok((await rows(`select action from public.audit_events where action = 'reschedule_override'`)).length >= 1);
    await actAs(c, U.casey);
    const ev = await rows(`select event, staff_only from public.appointment_events where appointment_id = $1`, [b.id]);
    assert.ok(!ev.some((e) => e.staff_only || e.event === 'late_override'), 'customer never sees staff-only events');
    await rollback(c);
  });
});

describe('declining a late request', () => {
  test('staff can decline; the booking stays; customers and other barbers cannot', async () => {
    await begin(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await setClock(`${FRI}T13:00:00Z`);
    await actAs(c, U.casey);
    await rows(`select public.reschedule_appointment($1, $2) r`, [b.id, `${FRI}T15:00:00Z`]);
    await expectErr(c, `select public.decline_late_request($1, 'no')`, [b.id], 'not_found'); // a customer cannot decide
    await actAs(c, U.craig);
    await expectErr(c, `select public.decline_late_request($1, 'no')`, [b.id], 'not_found'); // another barber cannot either
    await actAs(c, U.jack);
    await rows(`select public.decline_late_request($1, $2)`, [b.id, 'Fully booked at 15:00']);
    const row = (await rows(`select starts_at, late_review_to, status from public.appointments where id = $1`, [b.id]))[0];
    assert.equal(row.starts_at.toISOString(), `${FRI}T14:00:00.000Z`);
    assert.equal(row.late_review_to, null);
    assert.equal(row.status, 'booked');
    await expectErr(c, `select public.decline_late_request($1, 'again')`, [b.id], 'invalid_state'); // nothing left to decline
    await rollback(c);
  });
});

describe('blocks and time off', () => {
  test("blocking a barber's break removes the slot; booking over it fails; removing it restores it", async () => {
    await begin(c, U.owner);
    await actAs(c, 'anon');
    assert.ok((await slots(c, jackHaircut, FRI, FRI)).includes(`${FRI}T14:00:00.000Z`));
    await actAs(c, U.jack);
    const blk = (await rows(`select public.create_block($1, $2, $3, 'Tea break') r`, [jackId, `${FRI}T14:00:00Z`, `${FRI}T14:30:00Z`]))[0].r;
    await actAs(c, 'anon');
    const after = await slots(c, jackHaircut, FRI, FRI);
    assert.ok(!after.includes(`${FRI}T14:00:00.000Z`), 'blocked slot disappears');
    await actAs(c, U.casey);
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, `${FRI}T14:00:00Z`, idem()], 'slot_taken');
    await actAs(c, U.jack);
    await rows(`select public.remove_block($1)`, [blk.id]);
    await actAs(c, 'anon');
    assert.ok((await slots(c, jackHaircut, FRI, FRI)).includes(`${FRI}T14:00:00.000Z`), 'slot returns when the block is removed');
    await rollback(c);
  });

  test('block permissions and conflicts', async () => {
    await begin(c, U.craig);
    await expectErr(c, `select public.create_block($1, $2, $3)`, [jackId, `${FRI}T14:00:00Z`, `${FRI}T14:30:00Z`], 'forbidden'); // another lane
    await actAs(c, U.casey);
    await expectErr(c, `select public.create_block($1, $2, $3)`, [jackId, `${FRI}T14:00:00Z`, `${FRI}T14:30:00Z`], 'forbidden'); // customer
    await actAs(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await actAs(c, U.jack);
    const e = await expectErr(c, `select public.create_block($1, $2, $3)`, [jackId, `${FRI}T13:45:00Z`, `${FRI}T14:15:00Z`], 'block_conflict');
    assert.equal(e.detail, '1', 'tells staff how many bookings it clashes with');
    await actAs(c, U.owner); // the owner may block any lane
    await rows(`select public.create_block($1, $2, $3)`, [craigId, `${FRI}T16:00:00Z`, `${FRI}T16:15:00Z`]).catch((x) => {
      assert.match(x.message, /block_conflict/); // Craig's Friday is solidly booked; either outcome is a valid rule
    });
    assert.ok(b.id);
    await rollback(c);
  });

  test('owner time off surfaces existing bookings before saving', async () => {
    await begin(c, U.owner);
    const caseyBooking = (await rows(`select a.id from public.appointments a join public.customers cu on cu.id = a.customer_id
      where cu.email like 'casey@%' and a.status = 'booked' and a.starts_at > '2026-12-03T10:00Z' order by a.starts_at limit 1`))[0];
    assert.ok(caseyBooking, 'seed has a Casey booking tomorrow');
    const conflicts = await rows(`select * from public.time_off_conflicts($1, $2, $3)`, [seanId, `${FRI}T00:00:00Z`, `${FRI}T23:59:00Z`]);
    assert.ok(conflicts.some((x) => x.appointment_id === caseyBooking.id));
    const e = await expectErr(c, `select public.add_time_off($1, $2, $3, 'time_off', 'Dentist')`, [seanId, `${FRI}T00:00:00Z`, `${FRI}T23:59:00Z`], 'time_off_conflict');
    assert.ok(Number(e.detail) >= 1);
    await rows(`select public.add_time_off($1, $2, $3, 'time_off', 'Dentist', true)`, [seanId, `${FRI}T00:00:00Z`, `${FRI}T23:59:00Z`]);
    await actAs(c, 'anon');
    assert.equal((await slots(c, seanHCB, FRI, FRI)).length, 0, 'Sean has no slots during time off');
    await actAs(c, U.sean);
    await expectErr(c, `select public.add_time_off($1, $2, $3, 'time_off')`, [seanId, `${FRI}T00:00:00Z`, `${FRI}T23:59:00Z`], 'forbidden');
    await rollback(c);
  });
});

describe('simulated fees (nothing is ever charged)', () => {
  const bookAndAdvance = async (clock) => {
    await actAs(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await setClock(clock);
    await actAs(c, U.casey);
    return b;
  };

  test('exactly two hours before: free. Inside two hours: 50% of the snapshot price', async () => {
    await begin(c);
    let b = await bookAndAdvance(`${FRI}T12:00:00Z`);
    const prev = (await rows(`select public.cancel_preview($1) p`, [b.id]))[0].p;
    assert.equal(prev.late, false);
    const r1 = (await rows(`select public.cancel_appointment($1) r`, [b.id]))[0].r;
    assert.equal(r1.fee_simulated_minor, 0);
    await rollback(c);

    await begin(c);
    b = await bookAndAdvance(`${FRI}T12:01:00Z`);
    assert.equal((await rows(`select public.cancel_preview($1) p`, [b.id]))[0].p.fee_simulated_minor, 1500);
    const r2 = (await rows(`select public.cancel_appointment($1) r`, [b.id]))[0].r;
    assert.equal(r2.late, true);
    assert.equal(r2.fee_simulated_minor, 1500, '50% of £30');
    const row = (await rows(`select status, fee_simulated_minor from public.appointments where id = $1`, [b.id]))[0];
    assert.deepEqual([row.status, row.fee_simulated_minor], ['cancelled', 1500]);
    await asSuper(c);
    const entry = (await rows(`select d.active from public.diary_entries d join public.appointments a on a.diary_entry_id = d.id where a.id = $1`, [b.id]))[0];
    assert.equal(entry.active, false, 'a cancelled booking releases its diary entry (the slot is also inside the lead time at this clock, so it is not re-offered)');
    await rollback(c);
  });

  test('a customer cannot waive a fee; staff must give a reason; the waiver is audited', async () => {
    await begin(c);
    const b = await bookAndAdvance(`${FRI}T12:30:00Z`);
    await expectErr(c, `select public.cancel_appointment($1, null, true, 'please')`, [b.id], 'forbidden');
    await actAs(c, U.jack);
    await expectErr(c, `select public.cancel_appointment($1, null, true, null)`, [b.id], 'reason_required');
    const r = (await rows(`select public.cancel_appointment($1, null, true, 'Bus broke down') r`, [b.id]))[0].r;
    assert.equal(r.fee_simulated_minor, 0);
    const row = (await rows(`select fee_waived, fee_waiver_reason from public.appointments where id = $1`, [b.id]))[0];
    assert.deepEqual([row.fee_waived, row.fee_waiver_reason], [true, 'Bus broke down']);
    await actAs(c, U.owner);
    assert.ok((await rows(`select 1 from public.audit_events where action = 'fee_waived'`)).length >= 1);
    await rollback(c);
  });

  test('no-show is 100% unless waived with a reason; only started bookings can be marked', async () => {
    await begin(c);
    const b = await bookAndAdvance(`${FRI}T12:00:00Z`);
    await actAs(c, U.jack);
    await expectErr(c, `select public.mark_appointment($1, 'no_show')`, [b.id], 'not_started');
    await setClock(`${FRI}T14:30:00Z`);
    await actAs(c, U.casey);
    await expectErr(c, `select public.mark_appointment($1, 'no_show')`, [b.id], 'not_found'); // customers cannot mark
    await actAs(c, U.craig);
    await expectErr(c, `select public.mark_appointment($1, 'no_show')`, [b.id], 'not_found'); // another barber's lane
    await actAs(c, U.jack);
    const r = (await rows(`select public.mark_appointment($1, 'no_show') r`, [b.id]))[0].r;
    assert.equal(r.fee_simulated_minor, 3000, '100% of £30');
    await expectErr(c, `select public.mark_appointment($1, 'completed')`, [b.id], 'invalid_state');
    await rollback(c);
  });
});

describe('daylight saving on the actual UK clock-change Sundays', () => {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hour12: false });
  const local = (iso) => fmt.format(new Date(iso));

  test('studio is closed on both Sundays (28 Mar 2027 and 31 Oct 2027); Monday 29 Mar opens at 10:00 BST = 09:00Z', async () => {
    await begin(c);
    await setClock('2027-03-20T12:00:00Z');
    await actAs(c, 'anon');
    assert.equal((await slots(c, jackHaircut, '2027-03-28', '2027-03-28')).length, 0);
    const sat = await slots(c, jackHaircut, '2027-03-27', '2027-03-27');
    const mon = await slots(c, jackHaircut, '2027-03-29', '2027-03-29');
    assert.equal(sat[0], '2027-03-27T10:00:00.000Z', 'Saturday before: GMT');
    assert.equal(mon[0], '2027-03-29T09:00:00.000Z', 'Monday after: BST (10:00 local)');
    await asSuper(c);
    await setClock('2027-10-25T12:00:00Z');
    await actAs(c, 'anon');
    assert.equal((await slots(c, jackHaircut, '2027-10-31', '2027-10-31')).length, 0);
    assert.equal((await slots(c, jackHaircut, '2027-10-30', '2027-10-30'))[0], '2027-10-30T09:00:00.000Z', 'Saturday before: BST');
    assert.equal((await slots(c, jackHaircut, '2027-11-01', '2027-11-01'))[0], '2027-11-01T10:00:00.000Z', 'Monday after: GMT');
    await rollback(c);
  });

  test('spring forward: a special Sunday opening measures real elapsed time and never offers the missing hour', async () => {
    await begin(c);
    await setClock('2027-03-20T12:00:00Z');
    await asSuper(c);
    await c.query(`insert into public.working_periods (barber_id, weekday, starts_at, ends_at, effective_from, effective_to)
                   values ($1, 7, '00:30', '03:30', '2027-03-28', '2027-03-28')`, [jackId]);
    await actAs(c, 'anon');
    const s = await slots(c, jackHaircut, '2027-03-28', '2027-03-28');
    assert.equal(s[0], '2027-03-28T00:30:00.000Z');
    assert.equal(s.at(-1), '2027-03-28T02:00:00.000Z', 'last 30-min start: 03:00 BST, ending at 03:30 BST');
    assert.equal(s.length, 7, '2 hours of real time at 15-minute steps');
    assert.ok(s.every((t) => !local(t).startsWith('01:')), 'no start in the non-existent 01:00-01:59 hour');
    assert.equal(local(s[2]), '02:00', '01:00Z is 02:00 BST');
    await rollback(c);
  });

  test('autumn back: the repeated 01:00-01:59 hour is offered twice and both occurrences book independently', async () => {
    await begin(c);
    await setClock('2027-10-25T12:00:00Z');
    await asSuper(c);
    await c.query(`insert into public.working_periods (barber_id, weekday, starts_at, ends_at, effective_from, effective_to)
                   values ($1, 7, '00:30', '03:30', '2027-10-31', '2027-10-31')`, [jackId]);
    await actAs(c, 'anon');
    const s = await slots(c, jackHaircut, '2027-10-31', '2027-10-31');
    assert.equal(s[0], '2027-10-30T23:30:00.000Z', '00:30 BST is still 30 Oct in UTC');
    assert.equal(s.at(-1), '2027-10-31T03:00:00.000Z');
    assert.equal(s.length, 15, '3.5 hours of real elapsed time at 15-minute steps');
    const labels = s.map(local);
    assert.ok(labels.filter((l) => l === '01:15').length === 2, '01:15 occurs twice');
    await actAs(c, U.casey);
    const first = await book(c, jackHaircut, '2027-10-31T00:15:00Z');   // 01:15 BST
    await actAs(c, U.riley);
    const second = await book(c, jackHaircut, '2027-10-31T01:15:00Z');  // 01:15 GMT
    assert.ok(first.id && second.id && first.id !== second.id);
    await actAs(c, U.casey);
    await expectErr(c, `select public.book_appointment($1, $2, $3)`, [jackHaircut, '2027-10-31T03:15:00Z', idem()], 'outside_hours'); // past the 03:30 end
    await rollback(c);
  });
});

describe('row-level security', () => {
  test('customers see only their own rows', async () => {
    await begin(c, U.casey);
    const mine = await rows(`select count(*)::int n from public.appointments where customer_id <> public.my_customer_id()`);
    assert.equal(mine[0].n, 0);
    assert.equal((await rows(`select count(*)::int n from public.customers where user_id is distinct from auth.uid()`))[0].n, 0, 'no other customer records');
    assert.equal((await rows(`select count(*)::int n from public.diary_entries`))[0].n, 0, 'no diary access');
    assert.equal((await rows(`select count(*)::int n from public.audit_events`))[0].n, 0);
    assert.equal((await rows(`select count(*)::int n from public.appointment_staff_notes`))[0].n, 0);
    await expectErr(c, `insert into public.appointments (reference, diary_entry_id, customer_id, barber_id, service_name, price_minor, duration_min, policy, starts_at, ends_at, original_starts_at)
      values ('X', gen_random_uuid(), public.my_customer_id(), $1, 'x', 1, 1, '{}', now(), now() + interval '1 hour', now())`, [jackId], 'permission denied');
    await expectErr(c, `update public.appointments set price_minor = 0`, [], 'permission denied');
    assert.equal((await c.query(`update public.service_offerings set price_minor = 1`)).rowCount, 0, 'RLS filters the update to zero rows');
    await expectErr(c, `select public.staff_create_appointment($1, $2, 'Eve')`, [jackHaircut, `${FRI}T14:00:00Z`], 'forbidden');
    await expectErr(c, `select public.set_policy(0, 0, 0)`, [], 'forbidden');
    await rollback(c);
  });

  test('another customer cannot see, move or cancel a booking', async () => {
    await begin(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await actAs(c, U.riley);
    await expectErr(c, `select public.cancel_appointment($1)`, [b.id], 'not_found');
    await expectErr(c, `select public.reschedule_appointment($1, $2)`, [b.id, `${FRI}T15:00:00Z`], 'not_found');
    await expectErr(c, `select public.cancel_preview($1)`, [b.id], 'not_found');
    await rollback(c);
  });

  test('a brand-new signed-in user (no customer row, no membership) has no authority over anyone else', async () => {
    // Regression for a NULL-propagation bug: guards written as `if not can_staff(..)` must raise for users who match nothing.
    await begin(c);
    await c.query(`insert into auth.users (id, aud, role, email) values (gen_random_uuid(), 'authenticated', 'authenticated', 'ghost@rephair-demo.test')`);
    await actAs(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await actAs(c, 'ghost@rephair-demo.test');
    assert.equal((await rows(`select public.my_customer_id() id`))[0].id, null);
    assert.equal((await rows(`select public.can_staff($1) v`, [jackId]))[0].v, false, 'can_staff is never NULL');
    for (const [sql, params] of [
      [`select public.cancel_preview($1)`, [b.id]],
      [`select public.cancel_appointment($1)`, [b.id]],
      [`select public.reschedule_appointment($1, $2)`, [b.id, `${FRI}T15:00:00Z`]],
      [`select public.mark_appointment($1, 'completed')`, [b.id]],
    ]) await expectErr(c, sql, params, 'not_found');
    await expectErr(c, `select public.create_block($1, $2, $3)`, [jackId, `${FRI}T16:00:00Z`, `${FRI}T16:30:00Z`], 'forbidden');
    await expectErr(c, `select public.remove_block(gen_random_uuid())`, [], 'not_found');
    await expectErr(c, `select public.add_time_off($1, $2, $3, 'time_off')`, [jackId, `${FRI}T00:00:00Z`, `${FRI}T23:00:00Z`], 'forbidden');
    assert.equal((await rows(`select count(*)::int n from public.appointments`))[0].n, 0);
    await rollback(c);
  });

  test('barbers are scoped to their own lane and customers; the owner sees all', async () => {
    await begin(c, U.jack);
    assert.equal((await rows(`select count(*)::int n from public.appointments where barber_id <> $1`, [jackId]))[0].n, 0);
    assert.equal((await rows(`select count(*)::int n from public.diary_entries where barber_id <> $1`, [jackId]))[0].n, 0);
    await expectErr(c, `select public.staff_create_appointment($1, $2, 'Eve')`, [craigHaircut, `${FRI}T11:00:00Z`], 'forbidden');
    assert.equal((await c.query(`update public.service_offerings set price_minor = 1`)).rowCount, 0, 'a barber cannot change prices');
    const n = (await rows(`select count(*)::int n from public.appointments`))[0].n;
    await actAs(c, U.owner);
    const all = (await rows(`select count(*)::int n from public.appointments`))[0].n;
    assert.ok(all > n && n > 0, `owner sees more than one lane (${all} vs ${n})`);
    const counts = (await rows(`select * from public.studio_counts($1, $2)`, ['2026-11-30T00:00Z', '2026-12-13T00:00Z']))[0];
    assert.equal(counts.scope, 'whole studio');
    await actAs(c, U.jack);
    assert.equal((await rows(`select * from public.studio_counts($1, $2)`, ['2026-11-30T00:00Z', '2026-12-13T00:00Z']))[0].scope, 'your appointments');
    await rollback(c);
  });

  test('staff-only notes are invisible to customers; staff can write them for their own bookings only', async () => {
    await begin(c, U.casey);
    const b = await book(c, jackHaircut, `${FRI}T14:00:00Z`);
    await actAs(c, U.jack);
    await rows(`insert into public.appointment_staff_notes (appointment_id, note, updated_by) values ($1, 'Prefers a number 2 on the sides', auth.uid())`, [b.id]);
    await actAs(c, U.craig);
    await expectErr(c, `insert into public.appointment_staff_notes (appointment_id, note) values ($1, 'x')`, [b.id], 'row-level security');
    await actAs(c, U.casey);
    assert.equal((await rows(`select count(*)::int n from public.appointment_staff_notes`))[0].n, 0);
    await rollback(c);
  });

  test('the diary exclusion constraint is the last line of defence even for direct SQL', async () => {
    await begin(c);
    await asSuper(c);
    await c.query(`insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until) values ($1, 'block', $2, $3, $3)`,
      [jackId, `${FRI}T14:00:00Z`, `${FRI}T15:00:00Z`]);
    const e = await expectErr(c, `insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until) values ($1, 'block', $2, $3, $3)`,
      [jackId, `${FRI}T14:30:00Z`, `${FRI}T15:30:00Z`], 'diary_no_overlap');
    assert.equal(e.code, '23P01');
    // half-open ranges: back-to-back is allowed
    await c.query(`insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until) values ($1, 'block', $2, $3, $3)`,
      [jackId, `${FRI}T15:00:00Z`, `${FRI}T15:30:00Z`]);
    await rollback(c);
  });
});

describe('concurrency', () => {
  test('two customers racing for one slot: exactly one wins, the other gets slot_taken', async () => {
    const a = await connect(), b = await connect();
    let winnerId;
    try {
      await begin(a, U.casey);
      await begin(b, U.riley);
      const first = book(a, jackHaircut, `${FRI}T14:00:00Z`);
      const r1 = await first;                      // holds the barber lock until commit
      const second = book(b, jackHaircut, `${FRI}T14:00:00Z`).then((r) => ({ ok: r }), (e) => ({ err: e.message }));
      await new Promise((r) => setTimeout(r, 300)); // let B block on the lock
      await a.query('commit');
      const r2 = await second;
      assert.equal(r2.err, 'slot_taken', 'loser sees a friendly conflict');
      winnerId = r1.id;
      await b.query('rollback');
      const { rows: seen } = await c.query(`select count(*)::int n from public.diary_entries where barber_id = $1 and starts_at = $2 and active`, [jackId, `${FRI}T14:00:00Z`]);
      assert.equal(seen[0].n, 1, 'one diary entry only');
    } finally {
      if (winnerId) { // tidy the committed row so later runs start from the seed
        await c.query('reset role');
        const { rows: ap } = await c.query(`select diary_entry_id from public.appointments where id = $1`, [winnerId]);
        await c.query(`delete from public.appointments where id = $1`, [winnerId]);
        if (ap[0]) await c.query(`delete from public.diary_entries where id = $1`, [ap[0].diary_entry_id]);
        await c.query(`delete from public.idempotency_keys where scope = 'book'`);
      }
      await a.end(); await b.end();
    }
  });

  test('five parallel attempts on one slot create exactly one booking', async () => {
    const users = [U.casey, U.riley, U.casey, U.riley, U.casey];
    const conns = await Promise.all(users.map(() => connect()));
    const ids = [];
    try {
      const results = await Promise.all(conns.map(async (cx, i) => {
        await begin(cx, users[i]);
        try {
          const r = await book(cx, jackHaircut, `${FRI}T14:00:00Z`);
          await cx.query('commit');
          ids.push(r.id);
          return 'won';
        } catch (e) {
          await cx.query('rollback');
          return e.message;
        }
      }));
      const won = results.filter((r) => r === 'won').length;
      assert.equal(won, 1, `exactly one winner: ${JSON.stringify(results)}`);
      assert.ok(results.filter((r) => r !== 'won').every((r) => ['slot_taken', 'customer_overlap'].includes(r)), JSON.stringify(results));
    } finally {
      await c.query('reset role');
      for (const id of ids) {
        const { rows: ap } = await c.query(`select diary_entry_id from public.appointments where id = $1`, [id]);
        await c.query(`delete from public.appointments where id = $1`, [id]);
        if (ap[0]) await c.query(`delete from public.diary_entries where id = $1`, [ap[0].diary_entry_id]);
      }
      await c.query(`delete from public.idempotency_keys where scope = 'book'`);
      await Promise.all(conns.map((x) => x.end()));
    }
  });
});
