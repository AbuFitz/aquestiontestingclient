import Link from 'next/link';
import { dateTimeLabel, dayLabel, money, timeLabel } from '@/lib/format';
import { minutesOfDay, statusLabel, type DiaryAppt, type DiaryBlock, type DiaryOff, type Period } from '@/lib/studio';
import { RemoveBlock } from './RemoveBlock';

type Col = { id: string; name: string };
type Props = {
  day: string; cols: Col[]; appts: DiaryAppt[]; blocks: DiaryBlock[]; off: DiaryOff[]; periods: Period[];
  from: number; to: number; href: (ref: string) => string; selected?: string; closed: boolean;
};

const PX = 1.15; // pixels per minute

const who = (a: DiaryAppt) => a.customers?.full_name ?? 'Customer';

export function DayGrid({ day, cols, appts, blocks, off, periods, from, to, href, selected, closed }: Props) {
  const hours: number[] = [];
  for (let h = Math.ceil(from / 60); h * 60 <= to; h++) hours.push(h);
  const height = (to - from) * PX;
  return (
    <div className="grid-wrap" role="group" aria-label={`Diary for ${dayLabel(`${day}T12:00:00Z`)}`}>
      {closed && <p className="notice" style={{ marginBottom: 12 }}>The studio is closed on this day. Anything shown was booked or blocked outside normal hours.</p>}
      <div className="grid" style={{ gridTemplateColumns: `52px repeat(${cols.length}, minmax(180px, 1fr))` }}>
        <div className="grid-head" aria-hidden="true" />
        {cols.map((c) => <div key={c.id} className="grid-head"><strong>{c.name}</strong></div>)}
        <div className="grid-times" style={{ height }} aria-hidden="true">
          {hours.map((h) => <span key={h} style={{ top: (h * 60 - from) * PX }}>{String(h).padStart(2, '0')}:00</span>)}
        </div>
        {cols.map((c) => {
          const mine = periods.filter((p) => p.barber_id === c.id);
          const offHere = off.filter((o) => o.barber_id === null || o.barber_id === c.id);
          return (
            <div key={c.id} className="grid-col" style={{ height }}>
              <div className="grid-lines" aria-hidden="true">{hours.map((h) => <i key={h} style={{ top: (h * 60 - from) * PX }} />)}</div>
              {/* outside this barber's working periods the lane is shaded */}
              {mine.length === 0 ? <div className="shade" style={{ top: 0, height }} aria-hidden="true" /> : (
                <>
                  {mine[0].starts > from && <div className="shade" style={{ top: 0, height: (mine[0].starts - from) * PX }} aria-hidden="true" />}
                  {mine.slice(1).map((p, i) => <div key={i} className="shade" style={{ top: (mine[i].ends - from) * PX, height: Math.max(0, p.starts - mine[i].ends) * PX }} aria-label="Break" />)}
                  {mine[mine.length - 1].ends < to && <div className="shade" style={{ top: (mine[mine.length - 1].ends - from) * PX, height: (to - mine[mine.length - 1].ends) * PX }} aria-hidden="true" />}
                </>
              )}
              {offHere.map((o) => <div key={o.id} className="off" style={{ top: 0, height }} role="note">{o.kind === 'studio_closure' ? 'Studio closed' : 'Time off'}{o.reason ? ` · ${o.reason}` : ''}</div>)}
              {blocks.filter((b) => b.barber_id === c.id).map((b) => {
                const s = Math.max(minutesOfDay(b.starts_at), from), e = Math.min(minutesOfDay(b.ends_at) || to, to);
                return (
                  <div key={b.id} className="blk" style={{ top: (s - from) * PX, height: Math.max((e - s) * PX, 28) }}>
                    <span><strong>Blocked</strong> {timeLabel(b.starts_at)}–{timeLabel(b.ends_at)}{b.reason ? ` · ${b.reason}` : ''}</span>
                    <RemoveBlock id={b.id} label={`${timeLabel(b.starts_at)} to ${timeLabel(b.ends_at)}`} />
                  </div>
                );
              })}
              {appts.filter((a) => a.barber_id === c.id && a.status !== 'cancelled').map((a) => {
                const s = Math.max(minutesOfDay(a.starts_at), from), e = Math.min(minutesOfDay(a.ends_at) || to, to);
                return (
                  <Link key={a.id} href={href(a.reference)} scroll={false} className={`ap ap-${a.status}${selected === a.reference ? ' is-on' : ''}${(e - s) * PX < 50 ? ' ap-short' : ''}`} style={{ top: (s - from) * PX, height: Math.max((e - s) * PX - 2, 32) }}
                    aria-label={`${timeLabel(a.starts_at)}, ${a.service_name}, ${who(a)}, ${statusLabel(a.status)}`}>
                    <b>{timeLabel(a.starts_at)}</b> {who(a)}<span>{a.service_name}{a.late_review_to ? ' · request to move' : ''}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Agenda({ appts, blocks, barberName, href, selected, showBarber, empty }: {
  appts: DiaryAppt[]; blocks: DiaryBlock[]; barberName: (id: string) => string; href: (ref: string) => string; selected?: string; showBarber: boolean; empty: string;
}) {
  type Item = { at: string; node: React.ReactNode; key: string };
  const items: Item[] = [
    ...appts.map((a) => ({
      at: a.starts_at, key: a.id,
      node: (
        <Link href={href(a.reference)} scroll={false} className={`ag ag-${a.status}${selected === a.reference ? ' is-on' : ''}`}>
          <span className="ag-time">{timeLabel(a.starts_at)}<small>{timeLabel(a.ends_at)}</small></span>
          <span className="ag-body">
            <strong>{who(a)}</strong>
            <span>{a.service_name}{showBarber && <> · {barberName(a.barber_id)}</>} · {money(a.price_minor)}</span>
            <span className="tags">
              <em className={`tag tag-${a.status}`}>{statusLabel(a.status)}</em>
              {a.source !== 'web' && <em className="tag">{a.source === 'phone' ? 'Phone' : 'Walk-in'}</em>}
              {a.late_review_to && <em className="tag tag-warn">Wants {timeLabel(a.late_review_to)}</em>}
              {a.booked_for === 'dependant' && <em className="tag">For {a.dependant_label}</em>}
            </span>
          </span>
        </Link>
      ),
    })),
    ...blocks.map((b) => ({
      at: b.starts_at, key: b.id,
      node: (
        <div className="ag ag-block">
          <span className="ag-time">{timeLabel(b.starts_at)}<small>{timeLabel(b.ends_at)}</small></span>
          <span className="ag-body"><strong>Blocked</strong><span>{showBarber && <>{barberName(b.barber_id)} · </>}{b.reason || 'Break'}</span></span>
          <RemoveBlock id={b.id} label={`${timeLabel(b.starts_at)} to ${timeLabel(b.ends_at)}`} />
        </div>
      ),
    })),
  ].sort((x, y) => x.at.localeCompare(y.at));
  if (!items.length) return <p className="muted empty-line">{empty}</p>;
  return <ul className="agenda">{items.map((i) => <li key={i.key}>{i.node}</li>)}</ul>;
}

export { dateTimeLabel };
