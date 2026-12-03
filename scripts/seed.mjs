// Seeds the demo studio relative to the demo clock. Idempotent: wipes demo data and rebuilds it.
// Real business facts: barber names, services, prices, durations (README "Service seed reference", Booksy, dated) and
// opening hours (Booksy, dated). Everything else - shifts, breaks, customers, appointments - is explicitly SYNTHETIC.
//
// Usage: node --env-file=.env.local scripts/seed.mjs
import pg from 'pg';
import { createClient } from '@supabase/supabase-js';
import { TZDate } from '@date-fns/tz';
import { readFileSync } from 'node:fs';

const TZ = 'Europe/London';
const personas = JSON.parse(readFileSync(new URL('../lib/demo/personas.json', import.meta.url), 'utf8'));

const need = (k) => {
  if (!process.env[k]) throw new Error(`Missing ${k}. Run with: node --env-file=.env.local scripts/seed.mjs`);
  return process.env[k];
};
const db = new pg.Client({ connectionString: need('DATABASE_URL') });
const admin = createClient(need('NEXT_PUBLIC_SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ------------------------------------------------------------------ the demo clock
const CLOCK = process.env.DEMO_NOW ? new Date(process.env.DEMO_NOW) : new Date(new TZDate(2026, 11, 3, 9, 30, 0, TZ).getTime()); // Thu 3 Dec 2026 09:30
const clockLocal = new TZDate(CLOCK.getTime(), TZ);
const baseY = clockLocal.getFullYear(), baseM = clockLocal.getMonth(), baseD = clockLocal.getDate();
// local wall-clock -> instant, DST-safe
const at = (dayOffset, minutes) => // plain Date: pg must not serialise a zoned object
  new Date(new TZDate(baseY, baseM, baseD + dayOffset, Math.floor(minutes / 60), minutes % 60, 0, TZ).getTime());
const isoWeekday = (dayOffset) => {
  const d = new TZDate(baseY, baseM, baseD + dayOffset, 12, 0, 0, TZ).getDay();
  return d === 0 ? 7 : d;
};
const hm = (h, m = 0) => h * 60 + m;
const TIME_OFF = { barber: 'sean', from: 6, to: 8 }; // synthetic leave Wed 9 - Thu 10 Dec: filler must not book inside it

// ------------------------------------------------------------------ real facts
// Booksy hours (dated). weekday 1=Mon..7=Sun
const HOURS = { 1: [hm(10), hm(19)], 2: [hm(10), hm(19)], 3: [hm(10), hm(20)], 4: [hm(10), hm(20)], 5: [hm(10), hm(20)], 6: [hm(10), hm(17)], 7: null };

// [slug, name, category, any_family, £, minutes, extras]
const MENU = {
  sean: [
    ['full-haircut-21-plus', 'Full haircut 21+', 'haircuts', 'haircut', 27, 35],
    ['full-haircut-under-21', 'Full haircut under 21', 'age_banded', null, 22, 30, { age_band: 'Under 21' }],
    ['haircut-and-beard-work', 'Haircut and beard work', 'cut_beard', 'haircut_beard', 32, 45],
    ['sides-and-beard-work', 'Sides and beard work', 'cut_beard', 'sides_beard', 27, 40],
    ['sides-only', 'Sides only', 'sides_fades', 'sides_only', 22, 30],
    ['shape-up', 'Shape up', 'shape_ups', 'shape_up', 15, 20],
    ['vip', 'V.I.P', 'haircuts', null, 35, null, { status: 'pending' }], // on the website, absent from Booksy: no invented duration
  ],
  craig: [
    ['full-haircut', 'Full haircut', 'haircuts', 'haircut', 30, 40],
    ['full-haircut-and-beard', 'Full haircut and beard', 'cut_beard', 'haircut_beard', 35, 40],
    ['full-haircut-under-19', 'Full haircut under 19', 'age_banded', null, 25, 40, { age_band: 'Under 19' }],
    ['haircut-under-16', 'Haircut under 16', 'age_banded', null, 20, 40, { age_band: 'Under 16' }],
    ['beard-trim-and-shape-up', 'Beard trim and shape up', 'shape_ups', null, 10, 15],
    ['sides-only', 'Sides only', 'sides_fades', 'sides_only', 25, 25],
    ['sides-and-beard', 'Sides and beard', 'cut_beard', 'sides_beard', 30, 30],
  ],
  jack: [
    ['haircut', 'Haircut', 'haircuts', 'haircut', 30, 30],
    ['haircut-and-beard', 'Haircut + beard', 'cut_beard', 'haircut_beard', 35, 40],
    ['extended-haircut', 'Extended haircut', 'haircuts', null, 35, 50, { buffer: 5 }], // synthetic 5-minute turnaround buffer
    ['extended-haircut-and-beard', 'Extended haircut + beard', 'cut_beard', null, 40, 60, { buffer: 5 }],
    ['buzzcut', 'Buzzcut', 'sides_fades', null, 25, 30],
    ['buzzcut-and-beard', 'Buzzcut + beard', 'cut_beard', null, 30, 40],
    ['fade-taper', 'Fade/taper', 'sides_fades', null, 25, 20],
    ['fade-taper-and-beard', 'Fade/taper + beard', 'cut_beard', null, 30, 30],
    ['haircut-12-and-under', 'Haircut ages 12 and under', 'age_banded', null, 20, 30, { age_band: 'Ages 12 and under' }],
    ['haircut-13-19', 'Haircut ages 13–19', 'age_banded', null, 25, 30, { age_band: 'Ages 13–19' }],
    ['shape-up', 'Shape up', 'shape_ups', 'shape_up', 10, 15],
  ],
};

// One-line focus per barber: the content pack's own copy.
const BIO = { sean: 'Full haircuts, sides and beard work.', craig: 'Haircuts, beard trims and age-banded cuts.', jack: 'Haircuts, longer scissor cuts, fades and beard work.' };
const BARBERS = [
  { slug: 'sean', name: 'Sean Thomas', sort: 1, off: [1], lunch: [hm(14), hm(14, 30)] },
  { slug: 'craig', name: 'Craig Lowe', sort: 2, off: [3], lunch: [hm(13), hm(13, 30)] },
  { slug: 'jack', name: 'Jack Gunner', sort: 3, off: [], lunch: [hm(13, 30), hm(14)] },
]; // `off` = synthetic weekly day off (ISO weekday). Shifts and lunch breaks are synthetic.

const workingPeriods = (b, wd) => {
  const h = HOURS[wd];
  if (!h || b.off.includes(wd)) return [];
  const [o, c] = h;
  const [ls, le] = b.lunch;
  return wd === 6 ? [[o, ls], [le, c]] : [[o, ls], [le, c]];
};

// ------------------------------------------------------------------ helpers
let seedState = 20261203;
const rand = () => { // mulberry32: deterministic so screenshots and tests are repeatable
  seedState |= 0; seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const usedRefs = new Set();
const ref = () => {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let r;
  do { r = 'RPH-' + Array.from({ length: 6 }, () => a[Math.floor(rand() * a.length)]).join(''); } while (usedRefs.has(r));
  usedRefs.add(r);
  return r;
};

async function q(text, params) { return (await db.query(text, params)).rows; }

// ------------------------------------------------------------------ main
await db.connect();
console.log('Seeding relative to demo clock:', CLOCK.toISOString(), `(${clockLocal.toString()})`);

await q(`delete from auth.users where email like '%rephair-demo.test'`);
await q(`truncate public.email_outbox, public.appointment_events, public.appointment_staff_notes, public.appointments,
  public.diary_entries, public.schedule_exceptions, public.working_periods, public.service_offerings,
  public.memberships, public.customers, public.barbers, public.idempotency_keys, public.audit_events,
  public.policy_versions, public.studio_hours, public.studio, public.email_templates restart identity cascade`);

// studio, hours, policy
await q(`insert into public.studio (id, name, timezone, slot_step_minutes, lead_time_minutes, booking_horizon_days)
         values (true, 'REPHAIR Barber Studio', $1, 15, 120, 28)`, [TZ]);
for (let wd = 1; wd <= 7; wd++) {
  const h = HOURS[wd];
  await q(`insert into public.studio_hours (weekday, opens, closes) values ($1, $2, $3)`,
    [wd, h ? `${String(Math.floor(h[0] / 60)).padStart(2, '0')}:00` : null, h ? `${String(Math.floor(h[1] / 60)).padStart(2, '0')}:00` : null]);
}
await q(`insert into public.policy_versions (effective_from, cutoff_minutes, late_cancel_fee_pct, no_show_fee_pct, source_note)
         values ('2000-01-01', 120, 50, 100,
         'Published policy: 50% within two hours, 100% no-show. The exact two-hour cutoff is a demo assumption pending owner confirmation. Fees are simulated; nothing is charged.')`);

// email templates (owner-editable copy; layout is code)
const TEMPLATES = [
  // [key, subject, heading, intro]. Subjects and body sentences are the content pack's own copy; the owner can edit them in /studio/settings.
  ['confirmed', 'Your REPHAIR booking is confirmed', 'You’re booked in.', 'You’re booked for {{service}} with {{barber}} on {{date}} at {{time}}. Find us at the rear of Marlowes 77, HP1 1LF.'],
  ['reminder', 'Your REPHAIR appointment is tomorrow', 'See you tomorrow.', 'See you tomorrow at {{time}} for {{service}} with {{barber}}. Use the stairs at the rear of Marlowes 77.'],
  ['rescheduled', 'Your REPHAIR appointment has moved', 'Your appointment has moved.', 'Your appointment with {{barber}} is now {{date}} at {{time}}.'],
  ['cancelled', 'Your REPHAIR appointment was cancelled', 'Appointment cancelled.', '{{service}} with {{barber}} on {{date}} at {{time}} has been cancelled.'],
  ['sign_in', 'Your REPHAIR sign-in link', 'Sign in to My bookings.', 'Use the button below to see your bookings. The link works once and expires soon.'],
];
for (const t of TEMPLATES) await q(`insert into public.email_templates (key, subject, heading, intro) values ($1,$2,$3,$4)`, t);

// auth users via the admin API (real GoTrue accounts)
const userIds = {};
for (const p of personas.personas) {
  const { data, error } = await admin.auth.admin.createUser({
    email: p.email, email_confirm: true, user_metadata: { full_name: p.name },
  });
  if (error) throw new Error(`createUser ${p.email}: ${error.message}`);
  userIds[p.key] = data.user.id;
}

// barbers, memberships, offerings, working periods
const barberId = {}, offerings = {}; // offerings[slug][serviceSlug] = {id, ...}
for (const b of BARBERS) {
  const [row] = await q(`insert into public.barbers (slug, name, sort_order, user_id, bio_line) values ($1,$2,$3,$4,$5) returning id`,
    [b.slug, b.name, b.sort, userIds[b.slug], BIO[b.slug]]);
  barberId[b.slug] = row.id;
  await q(`insert into public.memberships (user_id, role, barber_id) values ($1,'barber',$2)`, [userIds[b.slug], row.id]);
  offerings[b.slug] = {};
  let i = 0;
  for (const [slug, name, category, family, pounds, mins, extra = {}] of MENU[b.slug]) {
    const [o] = await q(
      `insert into public.service_offerings (barber_id, slug, name, category, any_family, age_band, price_minor, duration_min, buffer_after_min, status, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
      [row.id, slug, name, category, family, extra.age_band ?? null, pounds * 100, mins, extra.buffer ?? 0, extra.status ?? 'active', i++]);
    offerings[b.slug][slug] = { id: o.id, name, price: pounds * 100, mins, buffer: extra.buffer ?? 0, active: !extra.status };
  }
  for (let wd = 1; wd <= 6; wd++) {
    for (const [s, e] of workingPeriods(b, wd)) {
      await q(`insert into public.working_periods (barber_id, weekday, starts_at, ends_at) values ($1,$2,$3,$4)`,
        [row.id, wd, `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`,
          `${String(Math.floor(e / 60)).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}`]);
    }
  }
}
await q(`insert into public.memberships (user_id, role) values ($1,'owner')`, [userIds.owner]);

// customers: two real accounts + synthetic phone/walk-in records
const customerId = {};
for (const key of ['casey', 'riley']) {
  const p = personas.personas.find((x) => x.key === key);
  const [c] = await q(`insert into public.customers (user_id, full_name, email, kind) values ($1,$2,$3,'account') returning id`,
    [userIds[key], p.name, p.email]);
  customerId[key] = c.id;
}
const PHONE_NAMES = ['Marcus Hale', 'Dan Whitlock', 'Leon Ashby', 'Tom Verrall', 'Ollie Brandt', 'Ravi Menon', 'Jamie Cole',
  'Kofi Mensah', 'Ben Hartley', 'Callum Reid', 'Ali Rahman', 'Stefan Novak', 'Josh Tait', 'Niall Burke'];
const phoneCust = [];
for (const [i, name] of PHONE_NAMES.entries()) {
  const [c] = await q(`insert into public.customers (full_name, phone, kind) values ($1,$2,$3) returning id`,
    [name, `07700 900${String(100 + i).padStart(3, '0')}`, i % 3 === 0 ? 'walk_in' : 'phone']); // 07700 900xxx is the Ofcom drama range
  phoneCust.push(c.id);
}

// ------------------------------------------------------------------ appointments
const POLICY = { cutoff_minutes: 120, late_cancel_fee_pct: 50, no_show_fee_pct: 100 };
const busy = {}; // barber -> [[startMs, endMs]]
const clash = (b, s, e) => (busy[b] ?? []).some(([a, z]) => s < z && e > a);
const claim = (b, s, e) => { (busy[b] ??= []).push([s, e]); };
const created = [];

async function addAppt({ barber, service, customer, day, startMin, status = 'booked', source = 'web', cancelledAtMs, note, forWho }) {
  const o = offerings[barber][service];
  const start = at(day, startMin);
  const end = new Date(start.getTime() + o.mins * 60000);
  const occ = new Date(end.getTime() + o.buffer * 60000);
  if (status !== 'cancelled') {
    if (clash(barber, start.getTime(), occ.getTime())) return null;
    claim(barber, start.getTime(), occ.getTime());
  }
  const [d] = await q(
    `insert into public.diary_entries (barber_id, kind, starts_at, ends_at, occupied_until, active) values ($1,'appointment',$2,$3,$4,$5) returning id`,
    [barberId[barber], start, end, occ, status !== 'cancelled']);
  let fee = 0, cancelledAt = null, cancelledBy = null, completedAt = null, noShowAt = null;
  if (status === 'cancelled') {
    cancelledAt = new Date(cancelledAtMs); cancelledBy = 'customer';
    const lateMs = start.getTime() - cancelledAt.getTime();
    if (lateMs < POLICY.cutoff_minutes * 60000) fee = Math.round(o.price * POLICY.late_cancel_fee_pct / 100);
  }
  if (status === 'no_show') { fee = Math.round(o.price * POLICY.no_show_fee_pct / 100); noShowAt = end; }
  if (status === 'completed') completedAt = end;
  const [a] = await q(
    `insert into public.appointments (reference, diary_entry_id, customer_id, barber_id, offering_id, service_name, price_minor, duration_min,
       buffer_min, policy, starts_at, ends_at, original_starts_at, status, source, customer_note, booked_for, dependant_label,
       cancelled_at, cancelled_by_role, completed_at, no_show_at, fee_simulated_minor, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$11,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,null) returning id`,
    [ref(), d.id, customerId[customer] ?? customer, barberId[barber], o.id, o.name, o.price, o.mins, o.buffer, JSON.stringify(POLICY),
      start, end, status, source, note ?? null, forWho ? 'dependant' : 'self', forWho ?? null,
      cancelledAt, cancelledBy, completedAt, noShowAt, fee]);
  const events = [['booked', {}]];
  if (status === 'completed') events.push(['completed', {}]);
  if (status === 'no_show') events.push(['no_show', { fee_simulated_minor: fee }]);
  if (status === 'cancelled') events.push(['cancelled', { late: fee > 0, fee_simulated_minor: fee }]);
  for (const [ev, detail] of events) {
    await q(`insert into public.appointment_events (appointment_id, actor_role, event, detail) values ($1,$2,$3,$4)`,
      [a.id, ev === 'booked' && source !== 'web' ? 'barber' : ev === 'booked' ? 'customer' : 'system', ev, JSON.stringify(detail)]);
  }
  created.push({ id: a.id, barber, service, customer, day, startMin, status });
  return a.id;
}

// --- explicit story appointments (inserted first so filler avoids them)
const hist = [-42, -21]; // order history for the two account holders
await addAppt({ barber: 'jack', service: 'haircut', customer: 'casey', day: hist[0], startMin: hm(11), status: 'completed' });
await addAppt({ barber: 'sean', service: 'haircut-and-beard-work', customer: 'casey', day: hist[1], startMin: hm(15), status: 'completed' });
await addAppt({ barber: 'craig', service: 'full-haircut', customer: 'riley', day: hist[1], startMin: hm(12), status: 'completed' });
await addAppt({ barber: 'jack', service: 'fade-taper', customer: 'riley', day: -14, startMin: hm(16), status: 'completed' });

// Casey's next visit (tomorrow, Fri 4 Dec) and Riley's Saturday booking
await addAppt({ barber: 'sean', service: 'haircut-and-beard-work', customer: 'casey', day: 1, startMin: hm(11) });
await addAppt({ barber: 'craig', service: 'full-haircut', customer: 'riley', day: 2, startMin: hm(10) });
// next-day cancellation example: Riley cancelled yesterday's-evening for tomorrow (well outside the two-hour window -> no fee)
await addAppt({ barber: 'jack', service: 'haircut-and-beard', customer: 'riley', day: 1, startMin: hm(15), status: 'cancelled',
  cancelledAtMs: at(-1, hm(18)).getTime() });
// a recent late cancellation (50% simulated) and a no-show (100% simulated) so the fee states are visible in the CRM
await addAppt({ barber: 'sean', service: 'full-haircut-21-plus', customer: phoneCust[1], day: -1, startMin: hm(12), status: 'cancelled',
  cancelledAtMs: at(-1, hm(11)).getTime(), source: 'phone' });
await addAppt({ barber: 'jack', service: 'haircut', customer: phoneCust[2], day: -2, startMin: hm(17), status: 'no_show', source: 'phone' });
// yesterday afternoon, still unmarked: shows the "needs attention" state and enables the no-show / completed demo
await addAppt({ barber: 'craig', service: 'full-haircut', customer: phoneCust[3], day: -1, startMin: hm(16), source: 'phone' });

// reserve Jack's demo slot window on Fri 4 Dec 14:00-15:00 for the prospect walkthrough (kept free)
claim('jack', at(1, hm(14)).getTime(), at(1, hm(15)).getTime());
// (also hold his earlier-day Friday 11:00-12:00 free so "next available" is not today's late slots only)

// --- greedy full fill (Saturday, and Craig's Friday lunch period)
function fillFull(barber, day, from, to, labelCust) {
  const list = Object.entries(offerings[barber]).filter(([, o]) => o.active).sort((a, b) => b[1].mins - a[1].mins);
  const minDur = Math.min(...list.map(([, o]) => o.mins));
  let cursor = from, n = 0;
  const jobs = [];
  while (to - cursor >= minDur) {
    const fits = list.filter(([, o]) => cursor + o.mins + o.buffer <= to);
    if (!fits.length) break;
    const choice = fits[(n * 7 + Math.floor(rand() * 3)) % Math.min(fits.length, 5)];
    jobs.push({ barber, service: choice[0], customer: labelCust[(n + day) % labelCust.length], day, startMin: cursor, source: 'phone' });
    cursor += choice[1].mins + choice[1].buffer;
    n++;
  }
  return jobs;
}
const allPhone = phoneCust.slice(4);
const satDay = 2; // Sat 5 Dec
for (const b of BARBERS) {
  for (const [s, e] of workingPeriods(b, isoWeekday(satDay))) {
    // Craig's 10:00 is Riley's own booking (40 min), so his greedy fill starts right after it
    const from = b.slug === 'craig' && s === hm(10) ? hm(10, 40) : s;
    for (const job of fillFull(b.slug, satDay, from, e, allPhone)) await addAppt(job);
  }
}
// Craig, Friday 4 Dec: a booked-solid lunch period either side of his 13:00 break
for (const job of [...fillFull('craig', 1, hm(11, 30), hm(13), allPhone), ...fillFull('craig', 1, hm(13, 30), hm(15), allPhone)]) await addAppt(job);

// --- background fill for other days (past days completed; today/future booked)
const services = (b) => Object.entries(offerings[b]).filter(([, o]) => o.active).map(([k]) => k);
const density = { '-3': 0.6, '-2': 0.55, '-1': 0.55, 0: 0.5, 1: 0.35, 3: 0.3, 4: 0.3, 5: 0.35, 6: 0.3, 7: 0.3, 8: 0.45, 9: 0.2, 10: 0.2, 11: 0.2, 12: 0.2 };
for (const [dayStr, p] of Object.entries(density)) {
  const day = Number(dayStr);
  const wd = isoWeekday(day);
  if (day === 2) continue; // Saturday is the full day
  for (const b of BARBERS) {
    if (b.slug === TIME_OFF.barber && day >= TIME_OFF.from && day < TIME_OFF.to) continue;
    for (const [s, e] of workingPeriods(b, wd)) {
      let cursor = s;
      while (cursor < e) {
        // today: nothing starts before the clock (and earlier-today slots are not seeded as "booked in the past")
        if (day === 0 && at(0, cursor).getTime() < CLOCK.getTime() + 60 * 60000) { cursor += 15; continue; }
        if (rand() < p) {
          const svc = pick(services(b.slug));
          const o = offerings[b.slug][svc];
          if (cursor + o.mins + o.buffer <= e) {
            const status = day < 0 ? (rand() < 0.93 ? 'completed' : 'no_show') : 'booked';
            const id = await addAppt({ barber: b.slug, service: svc, customer: pick(phoneCust), day, startMin: cursor, status, source: rand() < 0.25 ? 'walk_in' : 'phone' });
            if (id) { cursor = Math.ceil((cursor + o.mins + o.buffer) / 15) * 15; continue; }
          }
        }
        cursor += 15;
      }
    }
  }
}

// --- time off: Sean away the following Wednesday-Thursday (synthetic), shows a partial-week lane
await q(`insert into public.schedule_exceptions (barber_id, kind, during, reason) values ($1,'time_off',tstzrange($2,$3,'[)'),'Synthetic demo leave')`,
  [barberId.sean, at(TIME_OFF.from, 0), at(TIME_OFF.to, 0)]);

// --- queue emails for the two account holders' upcoming bookings (reminder timing shows the replace-on-reschedule behaviour)
await q(`select public.enqueue_email(a.id, 'confirmed', '2026-12-02 08:00+00', 'confirmed:' || a.id)
           from public.appointments a where a.customer_id = any($1::uuid[]) and a.status = 'booked' and a.starts_at > $2`,
  [[customerId.casey, customerId.riley], CLOCK]);
await q(`select public.enqueue_email(a.id, 'reminder', a.starts_at - interval '24 hours', 'reminder:' || a.id || ':0')
           from public.appointments a where a.customer_id = any($1::uuid[]) and a.status = 'booked' and a.starts_at > $2`,
  [[customerId.casey, customerId.riley], CLOCK]);
await q(`select public.enqueue_email(a.id, 'cancelled', '2026-12-02 18:00+00', 'cancelled:' || a.id)
           from public.appointments a where a.customer_id = $1 and a.status = 'cancelled'`, [customerId.riley]);

// the clock goes last so everything above is "in the past" relative to it
await q(`update public.demo_clock set fixed_now = $1 where id`, [CLOCK]);

const counts = await q(`select status, count(*)::int as n from public.appointments group by 1 order by 1`);
console.log('Appointments by status:', Object.fromEntries(counts.map((r) => [r.status, r.n])));
const sat = await q(`select count(*)::int as n from public.available_slots_any('haircut', $1::date, $1::date)`, [at(satDay, 720).toISOString().slice(0, 10)]);
console.log('Saturday free haircut slots (expect 0):', sat[0].n);
await db.end();
console.log('Seed complete. Personas:', personas.personas.map((p) => p.email).join(', '));
