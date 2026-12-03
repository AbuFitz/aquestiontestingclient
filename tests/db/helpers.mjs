import pg from 'pg';

export const url = process.env.DATABASE_URL;
export const connect = async () => { const c = new pg.Client({ connectionString: url }); await c.connect(); return c; };

// Impersonate a Supabase user inside a transaction so RLS and auth.uid() behave exactly as for a real JWT.
export async function begin(c, who) {
  await c.query('rollback').catch(() => {}); // never inherit a transaction left open by a failed test
  await c.query('reset role');
  await c.query('begin');
  if (who) await actAs(c, who);
}
export async function actAs(c, who) {
  await c.query('reset role');
  if (who === 'anon') {
    await c.query(`select set_config('request.jwt.claims', '{"role":"anon"}', true)`);
    await c.query('set local role anon');
    return;
  }
  const { rows } = await c.query(`select id, email from auth.users where email = $1`, [who]);
  if (!rows[0]) throw new Error(`no such user ${who}`);
  await c.query(`select set_config('request.jwt.claims', $1, true)`,
    [JSON.stringify({ sub: rows[0].id, role: 'authenticated', email: rows[0].email })]);
  await c.query('set local role authenticated');
}
export const asSuper = (c) => c.query('reset role');
export const rollback = (c) => c.query('rollback');

export const U = {
  owner: 'owner@rephair-demo.test', sean: 'sean@rephair-demo.test', craig: 'craig@rephair-demo.test', jack: 'jack@rephair-demo.test',
  casey: 'casey@customers.rephair-demo.test', riley: 'riley@customers.rephair-demo.test',
};

export async function offering(c, barberSlug, serviceSlug) {
  const { rows } = await c.query(
    `select o.id from public.service_offerings o join public.barbers b on b.id = o.barber_id where b.slug = $1 and o.slug = $2`,
    [barberSlug, serviceSlug]);
  return rows[0].id;
}
export const barberId = async (c, slug) => (await c.query(`select id from public.barbers where slug = $1`, [slug])).rows[0].id;

let n = 0;
export const idem = () => `test-key-${Date.now()}-${++n}`;
export const book = (c, off, startIso, key = idem(), extra = []) =>
  c.query(`select public.book_appointment($1, $2, $3, $4, $5, $6) as r`, [off, startIso, key, extra[0] ?? 'self', extra[1] ?? null, extra[2] ?? null])
    .then((r) => r.rows[0].r);
export const slots = async (c, off, from, to) =>
  (await c.query(`select starts_at from public.available_slots($1, $2::date, $3::date) order by 1`, [off, from, to])).rows.map((r) => r.starts_at.toISOString());

// Run a statement expecting a database error whose message is `code`.
export async function expectErr(c, sql, params, code) {
  await c.query('savepoint sp');
  try {
    await c.query(sql, params);
  } catch (e) {
    await c.query('rollback to savepoint sp');
    if (code && !String(e.message).includes(code)) throw new Error(`expected "${code}" but got "${e.message}"`);
    return e;
  }
  await c.query('rollback to savepoint sp');
  throw new Error(`expected error ${code ?? ''} but the statement succeeded`);
}
