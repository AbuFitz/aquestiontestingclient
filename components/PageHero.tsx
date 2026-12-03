export function PageHero({ eyebrow, title, children, id = 'page-title' }: { eyebrow?: string; title: string; children?: React.ReactNode; id?: string }) {
  return (
    <section className="page-hero" aria-labelledby={id}>
      <div className="container">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 id={id} className="display h-xl">{title}</h1>
        {children}
      </div>
    </section>
  );
}
