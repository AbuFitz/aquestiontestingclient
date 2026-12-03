'use client';
import { useEffect, useMemo, useState } from 'react';
import { addDays, dayLabel, dayShort, timeLabel, ymd } from '@/lib/format';
import '../book/book.css';

// Compact day + time chooser for an existing offering (reschedule flows for customers and staff).
export function SlotPicker({ offeringId, today, value, onChange }: { offeringId: string; today: string; value: string | null; onChange: (iso: string | null) => void }) {
  const [starts, setStarts] = useState<string[] | null>(null);
  const [err, setErr] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    setStarts(null); setErr(false);
    fetch(`/api/availability?${new URLSearchParams({ offering: offeringId, from: today, to: addDays(today, 27) })}`, { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error('x'); return r.json() as Promise<{ starts: string[] }>; })
      .then((j) => live && setStarts(j.starts)).catch(() => live && setErr(true));
    return () => { live = false; };
  }, [offeringId, today, tick]);

  const byDay = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of starts ?? []) { const d = ymd(s); (m.get(d) ?? m.set(d, []).get(d)!).push(s); }
    return m;
  }, [starts]);
  const days = useMemo(() => [...byDay.keys()].sort().slice(0, 14), [byDay]);
  useEffect(() => { if (starts && !day && days[0]) setDay(days[0]); }, [starts, day, days]);

  if (err) return <div className="notice notice-bad" role="alert"><p>We couldn’t load times. Your appointment is unchanged.</p><button type="button" className="btn btn-sm btn-ghost" onClick={() => setTick((t) => t + 1)}>Try again</button></div>;
  if (!starts) return <div className="skeleton" aria-busy="true" aria-label="Loading times"><span /><span /><span /><span /></div>;
  if (!days.length) return <p className="muted">No times are free in the next four weeks.</p>;
  const times = day ? byDay.get(day) ?? [] : [];
  return (
    <div>
      <div className="days" role="group" aria-label="Choose a day">
        {days.map((d) => (
          <button key={d} type="button" className="day" aria-pressed={day === d} aria-label={`${dayLabel(`${d}T12:00:00Z`)}, ${byDay.get(d)!.length} times`} onClick={() => { setDay(d); onChange(null); }}>
            <span>{dayShort(`${d}T12:00:00Z`).split(' ')[0]}</span><b>{d.slice(8)}</b><i>{byDay.get(d)!.length} times</i>
          </button>
        ))}
      </div>
      {day && (
        <>
          <h4 style={{ margin: '8px 0 10px' }}>{dayLabel(`${day}T12:00:00Z`)}</h4>
          <ul className="slot-grid">{times.map((s) => (<li key={s}><button type="button" className="slot" aria-pressed={value === s} onClick={() => onChange(s)}>{timeLabel(s)}</button></li>))}</ul>
        </>
      )}
    </div>
  );
}
