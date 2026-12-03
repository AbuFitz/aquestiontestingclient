'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import Fade from 'embla-carousel-fade';
import './hero.css';

export type HeroSlide = {
  key: string;
  thumb: { label: string; sub: string };
  caption: { title: string; meta: string };
  action: { label: string; href: string };
  image: { src: string; alt: string; position: string };
  chip?: string;
  announce: string;
};

const CADENCE_MS = 6500; // same cadence as the Graceful V3 hero

export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, duration: 28, watchDrag: true }, [Fade()]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false); // the user's intent; starts false and is enabled after the motion check
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState('');
  const userNav = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  // Initial state: paused for reduced motion or data saver; otherwise rotating.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    setPlaying(!(reduced || saveData));
    setReady(true);
  }, []);

  useEffect(() => {
    const onVis = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => {
      const i = embla.selectedScrollSnap();
      setIndex(i);
      if (userNav.current) { setLive(slides[i].announce); userNav.current = false; } // announce user-initiated changes only
    };
    embla.on('select', onSelect);
    onSelect();
    return () => { embla.off('select', onSelect); };
  }, [embla, slides]);

  useEffect(() => {
    if (!embla || !playing || hover || focusIn || hidden) return;
    const id = window.setInterval(() => embla.scrollNext(), CADENCE_MS);
    return () => window.clearInterval(id);
  }, [embla, playing, hover, focusIn, hidden]);

  // Manual selection leaves rotation paused until Play.
  const go = useCallback((i: number) => { userNav.current = true; setPlaying(false); embla?.scrollTo(i); }, [embla]);
  const step = useCallback((d: 1 | -1) => go((index + d + slides.length) % slides.length), [go, index, slides.length]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  };

  const active = slides[index];
  const isRotating = playing && !hover && !focusIn && !hidden;

  return (
    <div
      className="stage" ref={stageRef} data-rotating={isRotating} data-ready={ready}
      role="region" aria-roledescription="carousel" aria-label="At REPHAIR"
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      onFocus={() => setFocusIn(true)} onBlur={(e) => { if (!stageRef.current?.contains(e.relatedTarget as Node)) setFocusIn(false); }}
      onKeyDown={onKeyDown}
    >
      <div className="stage-main">
        <div className="stage-controls">
          <button type="button" className="ctl" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}>
            <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span> {playing ? 'Pause' : 'Play'}<span className="sr-only"> slideshow</span>
          </button>
          <button type="button" className="ctl ctl-icon" onClick={() => step(-1)} aria-label="Previous slide"><span aria-hidden="true">←</span></button>
          <button type="button" className="ctl ctl-icon" onClick={() => step(1)} aria-label="Next slide"><span aria-hidden="true">→</span></button>
        </div>

        <div className="embla" ref={emblaRef}>
          <div className="embla__container">
            {slides.map((s, i) => (
              <div
                key={s.key} className="slide" role="group" aria-roledescription="slide"
                aria-label={`${i + 1} of ${slides.length}`} inert={i !== index} aria-hidden={i !== index}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="slide-img" src={s.image.src} alt={s.image.alt} width={1080} height={1549} style={{ objectPosition: s.image.position }}
                  loading="eager" fetchPriority={i === 0 ? 'high' : 'auto'} decoding="async" draggable={false} />
                {s.chip && <p className="slide-chip">{s.chip}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="caption">
          <div>
            <p className="caption-title">{active.caption.title}</p>
            <p className="caption-meta">{active.caption.meta}</p>
          </div>
          <Link href={active.action.href} className="caption-action">{active.action.label} <span aria-hidden="true">→</span></Link>
        </div>
      </div>

      <ol className="thumbs" aria-label="Choose a slide">
        {slides.map((s, i) => (
          <li key={s.key}>
            <button
              type="button" className="thumb" aria-current={i === index ? 'true' : undefined}
              aria-label={`Show slide ${i + 1} of ${slides.length}: ${s.thumb.label}`} onClick={() => go(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="thumb-img" src={s.image.src} alt="" width={96} height={96} loading="eager" decoding="async" style={{ objectPosition: s.image.position }} />
              <span className="thumb-text">
                <span className="thumb-label">{s.thumb.label}</span>
                <span className="thumb-sub">{s.thumb.sub}</span>
              </span>
              <span className="thumb-bar" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{live}</p>
    </div>
  );
}
