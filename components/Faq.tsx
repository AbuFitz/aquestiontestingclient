export const FAQ_ITEMS: { q: string; a: React.ReactNode }[] = [
  { q: 'Can I choose my barber?', a: 'Yes. Choose Sean, Craig or Jack, or pick “Any available barber” to see the first suitable time.' },
  { q: 'Where is the entrance?', a: 'At the rear of Marlowes 77. Head up the driveway past the main entrance, continue to the back of the building and take the stairs to the studio.' },
  { q: 'Can I move my appointment?', a: 'Open My bookings to check available times and the cutoff. Changes inside the cutoff go to the studio for review.' },
  { q: 'Do I need to book?', a: 'Book ahead to secure a time.' },
];

export function Faq({ items = FAQ_ITEMS }: { items?: typeof FAQ_ITEMS }) {
  return (
    <div className="faq">
      {items.map((i) => (
        <details key={i.q}>
          <summary>{i.q}</summary>
          <div className="answer">{i.a}</div>
        </details>
      ))}
    </div>
  );
}
