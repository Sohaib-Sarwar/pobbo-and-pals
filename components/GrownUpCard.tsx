'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Icon } from './Icon';
import css from './talk.module.css';

const KEY = 'pobbo.agreed.v1';
export const hasAgreed = () => { try { return localStorage.getItem(KEY) === 'yes'; } catch { return false; } };
/** Shown once, before the first conversation of any kind (FR-15.4). */
export function GrownUpCard({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  const box = useRef<HTMLDialogElement>(null); useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} className={css.card} aria-labelledby="card-title" onCancel={(e) => { e.preventDefault(); onNo(); }}>
      <h2 id="card-title">Is a grown-up here?</h2>
      <ul>
        <li><Icon name="mute" />Speech becomes text on your computer. On phones, and at first, the browser does it. In Chrome, that is Google.</li>
        <li><Icon name="code" />The text goes to an open-source AI on Groq or Cloudflare.</li>
        <li><Icon name="bin" />We save nothing.</li>
        <li><Icon name="alert" />Pals are pretend and can be wrong. Stay nearby.</li>
      </ul>
      <button type="button" className={css.yes} onClick={() => { try { localStorage.setItem(KEY, 'yes'); } catch { /* private window: ask again next time */ } onYes(); }}>Yes, let’s talk</button>
      <p><button type="button" onClick={onNo}>Not now</button><Link href="/grown-ups">Privacy</Link></p>
    </dialog>
  );
}
