'use client';
import { useState, type FormEvent } from 'react';
import { forgetEverything, readSettings, saveSettings, type Settings } from '@/lib/settings';
import css from './guide.module.css';

/** A sum that most small children cannot do yet (FR-14.1). */
export function Gate({ onPass, why }: { onPass: () => void; why: string }) {
  const [sum, setSum] = useState<readonly [number, number] | null>(null), [wrong, setWrong] = useState(false), fresh = () => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)] as const;
  if (!sum) return <button type="button" className={css.big} onClick={() => setSum(fresh())}>{why}</button>;
  const check = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get('answer')); if (v === sum[0] * sum[1]) onPass(); else { setWrong(true); setSum(fresh()); e.currentTarget.reset(); } };
  return <form className={css.gate} onSubmit={check}><label htmlFor="answer">For grown-ups: what is {sum[0]} × {sum[1]}?</label><input id="answer" name="answer" inputMode="numeric" autoComplete="off" required maxLength={3} /><button type="submit">Open</button>{wrong && <p role="alert">Not quite. Here is a new one.</p>}</form>;
}
export function ParentCorner() {
  const [s, setS] = useState<Settings | null>(null), [gone, setGone] = useState(false); if (!s) return <Gate why="Open settings" onPass={() => setS(readSettings())} />;
  const set = (x: Partial<Settings>) => { const n = { ...s, ...x }; setS(n); saveSettings(n); };
  return (
    <div className={css.corner}>
      <label className={css.row}><span><b>Keep listening after each reply</b>Your child can answer without tapping again.</span><input type="checkbox" checked={s.keepListening} onChange={(e) => set({ keepListening: e.target.checked })} /></label>
      <fieldset><legend>Play time</legend>{([0, 10, 20, 30] as const).map((m) => <label key={m}><input type="radio" name="minutes" checked={s.minutes === m} onChange={() => set({ minutes: m })} /><span>{m ? `${m} minutes` : 'No limit'}</span></label>)}</fieldset>
      <div className={css.row}><span><b>Forget everything on this device</b>Clears these settings, your agreement and the downloaded voice.</span><button type="button" onClick={() => void forgetEverything().then(() => { setGone(true); setS(readSettings()); })}>{gone ? 'Forgotten' : 'Forget'}</button></div>
    </div>
  );
}
