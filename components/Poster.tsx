'use client';
import { useEffect, useRef } from 'react';
import { PAL_IDS, type PalId } from '@/lib/types';

/** Draws one pal, still, in the exact frame of its waiting picture. Used only by scripts/make-posters.mjs. */
export function Poster() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => { void (async () => {
    const id = new URLSearchParams(location.search).get('pal') as PalId; if (!PAL_IDS.includes(id)) return;
    const a = await import('@/lib/avatar'), view = a.createStage(canvas.current!), size = 720, tall = 792; view.size(size, tall); await a.loadPal(id); const pal = new a.Pal(id, a.PALS[id]); view.add(pal); pal.settle(); view.place(pal, { x: size / 2, floor: tall - size * 0.042, height: size }); view.render(); document.body.dataset.ready = '1';
  })(); }, []);
  return <><style>{'html,body{background:transparent!important}'}</style><canvas ref={canvas} style={{ width: 720, height: 792, display: 'block' }} /></>;
}
