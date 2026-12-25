'use client';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { Actor } from '@/lib/avatar/actor';
import type { Reaction } from '@/lib/avatar/expressions';
import { PALS } from '@/lib/avatar/pals';
import type { PalId } from '@/lib/types';
import css from './talk.module.css';

const FRAME = 2.86, FEET = 0.042, TALL = 1.1;
/** How wide each pal's square is on a narrow screen, so spread hands still fit. In % of the screen. */
const WIDE: Record<PalId, string> = { pobbo: '106cqw', ziggy: '126cqw', snoozle: '110cqw' };
/** Which part of the pal was touched, in the pal's own units (FR-8.1). */
export function zoneAt(id: PalId, x: number, y: number): Reaction | null {
  const p = PALS[id]; if (Math.abs(x) > 1.05 || y < 0 || y > 2.75) return null; if (Math.hypot(x - p.eyes.cx, y - p.nose.y) < 0.15) return 'sneeze'; if (Math.hypot(Math.abs(x) - p.cheeks.x, y - p.cheeks.y) < 0.24) return 'blush'; return y > p.eyes.y + 0.12 ? 'dizzy' : y > p.neck ? 'mischievous' : 'giggle';
}

/** One pal, full size: its picture straight away, the live pal as soon as it is ready. */
export function PalStage({ id, actor, onTouch, lazy = false }: { id: PalId; actor: Actor; onTouch: (r: Reaction) => void; lazy?: boolean }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), picture = useRef<HTMLImageElement>(null), place = useRef({ cx: 0, floor: 0, size: 1 }); const [live, setLive] = useState(false);
  useEffect(() => {
    const el = box.current!, cv = canvas.current!; let gone = false, frame = 0, cleanup = () => {};
    const look = (e: globalThis.PointerEvent) => { const r = el.getBoundingClientRect(), p = place.current; actor.look(((e.clientX - r.left - p.cx) / p.size) * 1.6, ((r.top + p.floor - p.size * 0.6 - e.clientY) / p.size) * 1.6); }; addEventListener('pointermove', look, { passive: true });
    void (async () => {
      if (lazy) await new Promise<void>((near) => { const o = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { o.disconnect(); near(); } }, { rootMargin: '400px' }); o.observe(el); }); if (gone) return;
      const a = await import('@/lib/avatar'); await a.loadPal(id); if (gone) return; const view = a.createStage(cv), pal = new a.Pal(id, a.PALS[id]); view.add(pal); actor.attach(pal); let last = performance.now(), slow = 0, n = 0, seen = true;
      const measure = () => { if (gone || !picture.current) return; const b = el.getBoundingClientRect(), i = picture.current.getBoundingClientRect(); const size = i.height / TALL; place.current = { cx: i.left - b.left + i.width / 2, floor: i.bottom - b.top - size * FEET, size }; view.size(b.width, b.height + 44); view.place(pal, { x: place.current.cx, floor: place.current.floor, height: size }); }; const watch = new ResizeObserver(measure); watch.observe(el); measure();
      const draw = (now: number) => { const dt = (now - last) / 1000; last = now; slow += dt > 0.026 ? 1 : 0; n++; actor.frame(dt); view.render(); el.dataset.frames = String(n); el.dataset.slow = String(slow); frame = document.hidden || !seen ? 0 : requestAnimationFrame(draw); }; const wake = () => { if (!frame && !document.hidden && seen) { last = performance.now(); frame = requestAnimationFrame(draw); } }; document.addEventListener('visibilitychange', wake); const eye = new IntersectionObserver(([e]) => { seen = Boolean(e?.isIntersecting); wake(); }); eye.observe(el); wake(); requestAnimationFrame(() => requestAnimationFrame(() => { if (!gone) setLive(true); }));
      const lost = (e: Event) => { e.preventDefault(); setLive(false); }; cv.addEventListener('webglcontextlost', lost); cleanup = () => { cancelAnimationFrame(frame); watch.disconnect(); eye.disconnect(); document.removeEventListener('visibilitychange', wake); cv.removeEventListener('webglcontextlost', lost); actor.attach(null); view.dispose(); };
    })().catch(() => { /* no WebGL: the picture stays, and talking still works */ });
    return () => { gone = true; removeEventListener('pointermove', look); cleanup(); };
  }, [id, actor, lazy]);
  const tap = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(), i = picture.current!.getBoundingClientRect(), size = i.height / TALL, z = zoneAt(id, ((e.clientX - i.left - i.width / 2) / size) * FRAME, ((i.bottom - size * FEET - e.clientY) / size) * FRAME); if (z && r.width) onTouch(z); };
  return (
    <div ref={box} className={`${css.stage} ${live ? css.live : ''}`} data-live={live} style={{ '--wide': WIDE[id] } as CSSProperties} onPointerDown={tap}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={picture} src={`/pals/${id}-poster.webp`} alt={PALS[id].name} width={720} height={792} draggable={false} fetchPriority="high" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
