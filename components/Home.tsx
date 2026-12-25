'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { PALS } from '@/lib/avatar/pals';
import { frontOf, RING, settle, spotOn, spring, turnTo } from '@/lib/avatar/ring';
import type { PalId } from '@/lib/types';
import type { Pal, Stage } from '@/lib/avatar';
import { HELLO, met } from '@/lib/pals/lines';
import { SHUT } from '@/lib/speech/mouth';
import type { PalVoice } from '@/lib/speech/palVoice';
import { engine } from '@/lib/speech/engine';
import { hearing } from '@/lib/speech/hearing';
import { Icon } from './Icon';
import { SettingsButton } from './Settings';
import css from './home.module.css';

const START = RING.indexOf('pobbo'), NAME_SPACE = 46;

/** Pick a pal. The pictures come with the page, so it is usable at once; the live pals take their places when ready. */
export function Home() {
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), figures = useRef<(HTMLButtonElement | null)[]>([]);
  const ring = useRef({ turn: START, speed: 0, target: START, drag: null as null | { id: number; x: number; from: number; at: number; moved: boolean; lastX: number; lastT: number; speed: number } }), wake = useRef<() => void>(() => {}), pals = useRef<Partial<Record<PalId, Pal>>>({}), swiped = useRef(false), voices = useRef<Partial<Record<PalId, PalVoice>>>({}), talking = useRef<{ id: PalId; stop: AbortController } | null>(null);
  const [front, setFront] = useState<PalId>('pobbo'), [live, setLive] = useState<readonly PalId[]>([]);

  /** The chosen pal waves and says who it is. Choosing another one stops it at once. */
  const greet = useCallback(async (id: PalId) => {
    const before = talking.current; before?.stop.abort(); if (before) pals.current[before.id]?.setPose('idle'); const pal = pals.current[id], voice = voices.current[id]; if (!pal || !voice) return; const mine = { id, stop: new AbortController() }; talking.current = mine; met.add(id); pal.setPose('speaking'); await voice.say(HELLO[id][0]!, () => {}, mine.stop.signal); if (talking.current === mine) { talking.current = null; pal.setPose('idle'); }
  }, []);
  const choose = useCallback((id: PalId) => { ring.current.target = turnTo(id, ring.current.turn); pals.current[id]?.play([{ after: 0.1, react: 'wave', emotion: 'excited' }, { after: 2.6, emotion: 'neutral' }]); void greet(id); wake.current(); }, [greet]);

  useEffect(() => {
    const box = stage.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let view: Stage | null = null, frame = 0, last = 0, gone = false, w = 0, h = 0, size = 0, floor = 0, shown: PalId = 'pobbo', seen = true;
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1), r = ring.current; last = now; frame = 0;
      if (!r.drag?.moved) { if (still) { r.turn = r.target; r.speed = 0; } else spring(r, r.target, dt); }
      const now1 = frontOf(r.turn); if (now1 !== shown) { shown = now1; setFront(now1); }
      RING.forEach((id, i) => {
        const s = spotOn(i, r.turn, { width: w, floor, size }), el = figures.current[i]; if (!el) return; el.style.transform = `translate(${s.x}px,${s.floor}px)`; el.style.setProperty('--k', String(s.scale)); el.style.zIndex = String(1 + Math.round(s.depth * 2));
        const pal = pals.current[id]; if (pal) { const m = talking.current?.id === id ? voices.current[id]!.mouth(dt) : SHUT; pal.setMouth(m.open, m.round, m.wide); pal.update(dt); view?.place(pal, { x: s.x, floor: s.floor, height: size * s.scale, depth: s.depth }); }
      });
      view?.render(); if (view || r.drag || r.turn !== r.target) next();
    };
    const next = () => { if (!frame && !gone && !document.hidden && seen) frame = requestAnimationFrame(draw); }; wake.current = () => { if (!frame) last = performance.now(); next(); };
    const measure = () => { const picture = figures.current[START]?.querySelector('img'); if (gone || !picture) return; w = box.clientWidth; h = box.clientHeight; size = picture.offsetWidth; floor = h - NAME_SPACE - Math.max(0, (h - NAME_SPACE - 4 - size) * 0.4); view?.size(w, h); wake.current(); };
    const watch = new ResizeObserver(measure); watch.observe(box); measure(); const eye = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); wake.current(); }); eye.observe(box); document.addEventListener('visibilitychange', wake.current);
    const look = (e: globalThis.PointerEvent) => { const r = box.getBoundingClientRect(); for (const p of Object.values(pals.current)) p.lookAt(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); }; addEventListener('pointermove', look, { passive: true });
    const lost = (e: Event) => { e.preventDefault(); setLive([]); }; const cv = canvas.current!; cv.addEventListener('webglcontextlost', lost);

    // The live pals: loaded after the page is usable, the one in front first.
    const begin = async () => {
      const a = await import('@/lib/avatar'); if (gone) return; view = a.createStage(cv); view.size(w, h);
      for (const id of [frontOf(ring.current.turn), ...RING].filter((x, i, all) => all.indexOf(x) === i)) { await a.loadPal(id); if (gone) return; const pal = new a.Pal(id, a.PALS[id]); pals.current[id] = pal; view.add(pal); wake.current(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); setLive((l) => [...l, id]); if (id === frontOf(ring.current.turn)) pal.play([{ after: 0.4, react: 'wave', emotion: 'happy' }, { after: 3, emotion: 'neutral' }]); }
      const { PalVoice, speaker } = await import('@/lib/speech/palVoice'); if (gone) return; speaker(); for (const id of RING) { const v = new PalVoice(id, true); v.bring(HELLO[id][0]!); voices.current[id] = v; }
      setTimeout(() => { if (!gone) { engine.start(); hearing.start(); } }, 1200); // the voice is large, so it starts only after everything on screen is ready
    };
    const timer = setTimeout(() => { begin().catch(() => { view?.dispose(); view = null; pals.current = {}; setLive([]); }); }, 60);
    return () => { gone = true; clearTimeout(timer); cancelAnimationFrame(frame); watch.disconnect(); eye.disconnect(); document.removeEventListener('visibilitychange', wake.current); removeEventListener('pointermove', look); cv.removeEventListener('webglcontextlost', lost); view?.dispose(); pals.current = {}; talking.current?.stop.abort(); for (const v of Object.values(voices.current)) v.close(); voices.current = {}; };
  }, []);

  const down = (e: PointerEvent) => { if (!e.isPrimary || e.button) return; const r = ring.current; swiped.current = false; r.drag = { id: e.pointerId, x: e.clientX, from: Math.round(r.target), at: r.turn, moved: false, lastX: e.clientX, lastT: e.timeStamp, speed: 0 }; };
  const move = (e: PointerEvent) => {
    const r = ring.current, d = r.drag; if (!d || d.id !== e.pointerId) return; const step = Math.min(stage.current!.clientWidth * 0.55, 420);
    if (!d.moved) { if (Math.abs(e.clientX - d.x) < 7) return; d.moved = swiped.current = true; d.x = e.clientX; d.at = r.turn; stage.current!.setPointerCapture(e.pointerId); }
    const dt = Math.max(1, e.timeStamp - d.lastT) / 1000; d.speed = d.speed * 0.6 + (-(e.clientX - d.lastX) / step / dt) * 0.4; d.lastX = e.clientX; d.lastT = e.timeStamp; r.turn = Math.min(d.from + 1.15, Math.max(d.from - 1.15, d.at - (e.clientX - d.x) / step)); wake.current();
  };
  const up = (e: PointerEvent) => { const r = ring.current, d = r.drag; if (!d || d.id !== e.pointerId) return; r.drag = null; if (!d.moved) return; const speed = e.timeStamp - d.lastT > 90 ? 0 : d.speed; r.speed = Math.max(-8, Math.min(8, speed)); r.target = settle(d.from, r.turn, speed); if (r.target !== d.from) choose(frontOf(r.target)); wake.current(); };
  const keys = (e: KeyboardEvent) => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!by) return; e.preventDefault(); const id = frontOf(ring.current.target + by); choose(id); figures.current[RING.indexOf(id)]?.focus(); };

  return (
    <section className={css.home} style={{ '--pal': PALS[front].accent } as CSSProperties} aria-label="Pick a pal">
      <header className={css.top}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/"><img src="/logo/logo.svg" alt="Pobbo & Pals" width={893} height={162} /></Link>
        <SettingsButton />
      </header>
      <h1 className={css.ask}>Who do you want to talk to?</h1>
      <div ref={stage} className={`${css.stage} ${live.length ? css.live : ''}`} role="group" aria-label="Pals. Swipe, or use the left and right arrow keys." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} data-front={front} data-live={live.length}>
        {RING.map((id, i) => (
          <button key={id} type="button" ref={(el) => { figures.current[i] = el; }} className={css.pal} aria-pressed={id === front} data-live={live.includes(id) || undefined} onClick={() => { if (!swiped.current) choose(id); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/pals/${id}-poster.webp`} alt="" width={720} height={792} draggable={false} fetchPriority={id === 'pobbo' ? 'high' : 'auto'} />
            <span className={css.name}>{PALS[id].name}</span>
          </button>
        ))}
        <canvas ref={canvas} aria-hidden="true" />
      </div>
      <nav className={css.go} aria-label="What do you want to do?">
        <Link href={`/play/${front}/story`}><span className="round"><Icon name="book" /></span>Story</Link>
        <Link href={`/play/${front}`}><span className="round main"><Icon name="mic" /></span>Talk</Link>
        <Link href={`/play/${front}/copy`}><span className="round"><Icon name="parrot" /></span>Copy me</Link>
      </nav>
    </section>
  );
}
