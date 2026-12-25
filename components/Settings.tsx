'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { changeSettings, forgetEverything, MINUTES, useSettings } from '@/lib/settings';
import { Icon } from './Icon';
import css from './settings.module.css';

const PASS = 5 * 60_000; let passedAt = -PASS; // asks again after five minutes
/** A sum that most small children cannot do yet (FR-14.1). */
export function Gate({ onPass }: { onPass: () => void }) {
  const fresh = () => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)] as const, [sum, setSum] = useState(fresh), [wrong, setWrong] = useState(false);
  const check = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (Number(new FormData(e.currentTarget).get('answer')) === sum[0] * sum[1]) { passedAt = Date.now(); onPass(); } else { setWrong(true); setSum(fresh()); e.currentTarget.reset(); } };
  return <form className={css.gate} onSubmit={check}><label htmlFor="answer">Grown-ups: {sum[0]} × {sum[1]} = ?</label><div><input id="answer" name="answer" inputMode="numeric" autoComplete="off" required maxLength={3} autoFocus /><button type="submit">Open</button></div><p role="alert">{wrong ? 'Not quite. Try this one.' : ''}</p></form>;
}
const Row = ({ icon, name, children }: { icon: string; name: string; children: ReactNode }) => <div className={css.row}><Icon name={icon} /><span>{name}</span>{children}</div>;
const Switch = ({ name, on, set }: { name: string; on: boolean; set: (on: boolean) => void }) => <button type="button" role="switch" aria-checked={on} aria-label={name} className={css.switch} onClick={() => set(!on)} />;

function Panel({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), s = useSettings(), [open, setOpen] = useState(() => Date.now() - passedAt < PASS), [gone, setGone] = useState(false);
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={box} className={css.panel} aria-labelledby="settings-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      <div className={css.inside}>
        <header><h2 id="settings-title">Settings</h2><button type="button" aria-label="Close" onClick={onClose}><Icon name="close" /></button></header>
        {!open ? <Gate onPass={() => setOpen(true)} /> : <>
          <Row icon="bars" name="Keep listening"><Switch name="Keep listening" on={s.keepListening} set={(keepListening) => changeSettings({ keepListening })} /></Row>
          <Row icon="captions" name="Subtitles"><Switch name="Subtitles" on={s.subtitles} set={(subtitles) => changeSettings({ subtitles })} /></Row>
          <Row icon="clock" name="Play time"><div className={css.chips} role="radiogroup" aria-label="Play time in minutes">{MINUTES.map((m) => <button key={m} type="button" role="radio" aria-checked={s.minutes === m} aria-label={m ? `${m} minutes` : 'No limit'} onClick={() => changeSettings({ minutes: m })}>{m || 'Off'}</button>)}</div></Row>
          <Row icon="bin" name="Forget everything"><button type="button" className={css.forget} onClick={() => void forgetEverything().then(() => setGone(true))}>{gone ? 'Done' : 'Forget'}</button></Row>
          <Link href="/grown-ups" onClick={onClose}>Privacy and safety</Link>
        </>}
      </div>
    </dialog>
  );
}
/** The gear. Opens the settings right where you are, on any screen. */
export function SettingsButton({ onOpen, children }: { onOpen?: () => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <><button type="button" className={children ? css.wide : `round ${css.gear}`} aria-label={children ? undefined : 'Settings for grown-ups'} onClick={() => { onOpen?.(); setOpen(true); }}><Icon name="gear" />{children}</button>{open && <Panel onClose={() => setOpen(false)} />}</>;
}
