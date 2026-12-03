import { Body, Button, Container, Head, Hr, Html, Link, Preview, Section, Text, render } from '@react-email/components';
import { addressFull, business, directions } from '@/lib/business';
import { dateTimeLabel, dayLabel, money, timeLabel } from '@/lib/format';

export type EmailKey = 'confirmed' | 'reminder' | 'rescheduled' | 'cancelled';
export type EmailPayload = {
  reference: string; service: string; price_minor: number; starts_at: string; ends_at: string; barber: string; barber_slug: string;
  name: string; booked_for: 'self' | 'dependant'; dependant_label: string | null; fee_simulated_minor: number;
  previous_starts_at?: string; policy: { cutoff_minutes: number; late_cancel_fee_pct: number; no_show_fee_pct: number };
};
export type EmailCopy = { subject: string; heading: string; intro: string };

const INK = '#0a0a0a', CREAM = '#F8F0E8', TAUPE = '#B9B19E';
const fill = (t: string, p: EmailPayload) =>
  t.replaceAll('{{service}}', p.service).replaceAll('{{barber}}', p.barber).replaceAll('{{date}}', dayLabel(p.starts_at))
    .replaceAll('{{time}}', timeLabel(p.starts_at)).replaceAll('{{reference}}', p.reference).replaceAll('{{when}}', dateTimeLabel(p.starts_at));

export function emailUrls(siteUrl: string, p: EmailPayload) {
  return { manage: `${siteUrl}/account`, book: `${siteUrl}/book?barber=${p.barber_slug}`, directions: directions.googleMaps, calendar: `${siteUrl}/api/calendar/${p.reference}` };
}

function Email({ key_, p, copy, siteUrl }: { key_: EmailKey; p: EmailPayload; copy: EmailCopy; siteUrl: string }) {
  const u = emailUrls(siteUrl, p);
  const btn = { backgroundColor: INK, color: CREAM, fontWeight: 700, padding: '14px 22px', textDecoration: 'none', display: 'inline-block', fontSize: 15 } as const;
  const ghost = { color: INK, fontWeight: 700, fontSize: 15, textDecoration: 'underline', marginRight: 18 } as const;
  const row = (k: string, v: string) => (
    <tr key={k}><td style={{ padding: '8px 0', color: '#555', fontSize: 14, width: 110, verticalAlign: 'top' }}>{k}</td><td style={{ padding: '8px 0', fontSize: 15, fontWeight: 600 }}>{v}</td></tr>
  );
  const rows: [string, string][] = [
    ['Service', p.service], ['Barber', p.barber], ['When', dateTimeLabel(p.starts_at)], ['Price', money(p.price_minor)],
    ...(p.booked_for === 'dependant' && p.dependant_label ? ([['Booked for', p.dependant_label]] as [string, string][]) : []),
    ['Reference', p.reference],
  ];
  const showFee = key_ === 'cancelled' && p.fee_simulated_minor > 0;
  return (
    <Html lang="en-GB">
      <Head />
      <Preview>{fill(copy.intro, p)}</Preview>
      <Body style={{ margin: 0, backgroundColor: CREAM, fontFamily: 'Helvetica, Arial, sans-serif', color: INK }}>
        <Container style={{ maxWidth: 560, margin: '0 auto' }}>
          <Section style={{ backgroundColor: INK, padding: '22px 28px' }}>
            <Text style={{ margin: 0, color: CREAM, fontSize: 26, fontWeight: 800, letterSpacing: 1.5 }}>REPHAIR</Text>
            <Text style={{ margin: '2px 0 0', color: CREAM, fontSize: 10, letterSpacing: 4 }}>BARBER STUDIO</Text>
          </Section>
          <Section style={{ padding: '30px 28px 8px' }}>
            <Text style={{ margin: 0, fontSize: 30, fontWeight: 800, lineHeight: 1.05, textTransform: 'uppercase' }}>{fill(copy.heading, p)}</Text>
            <Text style={{ fontSize: 17, lineHeight: 1.5, margin: '14px 0 0' }}>{fill(copy.intro, p)}</Text>
            {key_ === 'rescheduled' && p.previous_starts_at && (
              <Text style={{ fontSize: 15, margin: '10px 0 0', color: '#444' }}>Previously: {dateTimeLabel(p.previous_starts_at)}.</Text>
            )}
            {showFee && (
              <Text style={{ fontSize: 15, margin: '14px 0 0', padding: '10px 14px', backgroundColor: '#fff', borderLeft: `4px solid ${TAUPE}` }}>
                Simulated late-cancellation amount: {money(p.fee_simulated_minor)} ({p.policy.late_cancel_fee_pct}% inside {p.policy.cutoff_minutes / 60} hours). Demonstration only: nothing has been charged.
              </Text>
            )}
          </Section>
          <Section style={{ padding: '8px 28px 0' }}>
            <table width="100%" cellPadding={0} cellSpacing={0} role="presentation" style={{ borderTop: `2px solid ${INK}` }}><tbody>{rows.map(([k, v]) => row(k, v))}</tbody></table>
          </Section>
          {key_ !== 'cancelled' && (
            <Section style={{ padding: '18px 28px 0' }}>
              <Text style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Finding us</Text>
              <Text style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.5 }}>
                {addressFull}. {business.entrance.steps.join(' ')}
              </Text>
              <Text style={{ margin: '6px 0 0', fontSize: 13, color: '#555' }}>{business.entrance.access}</Text>
            </Section>
          )}
          <Section style={{ padding: '24px 28px 8px' }}>
            {key_ === 'cancelled' ? (
              <Button href={u.book} style={btn}>Book another appointment</Button>
            ) : (
              <>
                <Button href={u.manage} style={btn}>Manage booking</Button>
                <Text style={{ margin: '16px 0 0' }}>
                  <Link href={u.directions} style={ghost}>Get directions</Link>
                  {key_ !== 'reminder' && <Link href={u.calendar} style={ghost}>{key_ === 'rescheduled' ? 'Add updated appointment to calendar' : 'Add to calendar'}</Link>}
                </Text>
              </>
            )}
          </Section>
          <Hr style={{ borderColor: '#d8cfc3', margin: '20px 28px 0' }} />
          <Section style={{ padding: '14px 28px 30px' }}>
            <Text style={{ fontSize: 12, color: '#666', margin: 0, lineHeight: 1.5 }}>
              Cancellations inside {p.policy.cutoff_minutes / 60} hours are {p.policy.late_cancel_fee_pct}% of the price and no-shows are {p.policy.no_show_fee_pct}%. In this preview these amounts are simulated and no payment is taken.
              OneSimpleSite concept preview: this message was captured in a sandbox and was not sent to a real inbox.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export async function renderEmail(key: EmailKey, payload: EmailPayload, copy: EmailCopy, siteUrl: string) {
  const el = <Email key_={key} p={payload} copy={copy} siteUrl={siteUrl} />;
  const [html, text] = await Promise.all([render(el), render(el, { plainText: true })]);
  return { subject: fill(copy.subject, payload), html, text };
}
