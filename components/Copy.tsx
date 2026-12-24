'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CopyMe } from '@/lib/audio/copy';
import { Actor } from '@/lib/avatar/actor';
import { PALS } from '@/lib/avatar/pals';
import type { PalId } from '@/lib/types';
import { Icon } from './Icon';
import { PalStage } from './PalStage';
import css from './talk.module.css';

const PITCH: Readonly<Record<PalId, number>> = { pobbo: 1.42, ziggy: 1.55, snoozle: 1.35 };
type Step = 'idle' | 'listening' | 'speaking';
/** Copy me: say something, and the pal says it back in a funny voice. The sound never leaves the device, so no grown-up card is needed. */
export function Copy({ id }: { id: PalId }) {
  const [actor] = useState(() => new Actor()), [copy] = useState(() => new CopyMe(PITCH[id])), again = useRef<() => void>(() => {}), [step, setStep] = useState<Step>('idle'), [note, setNote] = useState('Say something, and I will copy you!'), ring = useRef<HTMLButtonElement>(null);
  useEffect(() => { actor.speakWith(copy.mouth); let frame = 0; const tick = () => { ring.current?.style.setProperty('--level', copy.level.toFixed(3)); frame = requestAnimationFrame(tick); }; tick(); return () => { cancelAnimationFrame(frame); copy.close(); }; }, [actor, copy]);
  const go = (s: Step) => { setStep(s); actor.pose(s); };
  const listen = () => { go('listening'); actor.face('happy'); setNote(''); void copy.start({ heard: () => {}, playing: () => { go('speaking'); actor.face('laughing'); }, done: (why) => { go('idle'); if (why === 'played') { actor.react('giggle'); setNote('Again!'); setTimeout(() => again.current(), 900); } else { actor.face('neutral'); setNote(why === 'blocked' ? 'I cannot hear you yet. A grown-up can allow the microphone.' : 'Tap when you want to play again.'); } } }); };
  useEffect(() => { again.current = listen; return () => { again.current = () => {}; }; });
  return (
    <main className={css.talk} data-phase={step} style={{ '--pal': PALS[id].accent } as CSSProperties}>
      <h1 className="hidden">Copy game with {PALS[id].name}</h1>
      <Link href="/" className={`round ${css.home}`} aria-label="Go home"><Icon name="home" /></Link>
      <PalStage id={id} actor={actor} onTouch={(r) => actor.react(r)} />
      <div className={css.words}><p className={css.sub} aria-live="polite"><span className={css.said}>{note}</span></p>
        <div className={css.controls}><button ref={ring} type="button" className={`round main ${css.mic}`} aria-label={step === 'idle' ? 'Start copying' : 'Stop'} onClick={() => { if (step === 'idle') listen(); else { copy.stop(); go('idle'); setNote('Tap when you want to play again.'); } }}><Icon name={step === 'speaking' ? 'stop' : 'parrot'} /></button></div></div>
    </main>
  );
}
