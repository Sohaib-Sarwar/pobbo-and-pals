'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import css from './talk.module.css';

const KEY = 'pobbo.agreed.v1';
export const hasAgreed = () => { try { return localStorage.getItem(KEY) === 'yes'; } catch { return false; } };
/** Shown once, before the first conversation of any kind (FR-15.4). */
export function GrownUpCard({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  const box = useRef<HTMLDialogElement>(null); useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} className={css.card} aria-labelledby="card-title" onCancel={(e) => { e.preventDefault(); onNo(); }}>
      <h2 id="card-title">A quick note for a grown-up</h2>
      <ul>
        <li><b>Listening:</b> your browser turns speech into words. In Chrome, Google does this.</li>
        <li><b>Answering:</b> the words go to an open-source AI on Groq. Phone numbers, emails and addresses are hidden first when we spot them.</li>
        <li><b>Keeping:</b> we do not save recordings or conversations.</li>
        <li><b>Pretend:</b> pals are not real, and the AI can make mistakes. Please stay nearby.</li>
      </ul>
      <button type="button" className={css.yes} onClick={() => { try { localStorage.setItem(KEY, 'yes'); } catch { /* private window: ask again next time */ } onYes(); }}>I am a grown-up, let’s talk</button>
      <p><button type="button" onClick={onNo}>Not now</button><Link href="/grown-ups">Read more</Link></p>
    </dialog>
  );
}
