'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Actor } from '@/lib/avatar/actor';
import { COLOURS } from '@/lib/avatar/colours';
import { PALS } from '@/lib/avatar/pals';
import { colourLines } from '@/lib/pals/lines';
import type { PalVoice } from '@/lib/speech/palVoice';
import { STORIES } from '@/lib/stories';
import type { PalId, Sentence } from '@/lib/types';
import { Icon } from './Icon';
import { PalStage } from './PalStage';
import css from './landing.module.css';

let hush = new AbortController(); // only one pal talks at a time
/** A pal that can speak its recorded lines. Loads when it is about to scroll into view. */
function useShowPal(id: PalId) {
  const box = useRef<HTMLElement>(null), voice = useRef<PalVoice | null>(null), [actor] = useState(() => new Actor()), [near, setNear] = useState(false), [words, setWords] = useState<{ text: string; at: number } | null>(null);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: '500px' }); o.observe(box.current!); return () => { o.disconnect(); voice.current?.close(); voice.current = null; }; }, []);
  const say = async (line: Sentence) => {
    hush.abort(); const mine = (hush = new AbortController()); if (!voice.current) { const { PalVoice } = await import('@/lib/speech/palVoice'); if (mine.signal.aborted) return; voice.current = new PalVoice(id); const v = voice.current; actor.speakWith((dt) => v.mouth(dt)); }
    actor.calm(); actor.face(line.emotion); actor.pose('speaking'); setWords({ text: line.text, at: 0 }); await voice.current.say(line, (at) => setWords({ text: line.text, at }), mine.signal); actor.pose('idle'); if (mine.signal.aborted) { setWords(null); return; } setTimeout(() => { if (hush === mine) { actor.face('neutral'); setWords(null); } }, 2600);
  };
  return { box, actor, near, words, say };
}
const Words = ({ words, rest }: { words: { text: string; at: number } | null; rest: string }) => <p className={css.words} aria-live="polite">{words ? words.text.split(' ').map((w, i) => <span key={i} className={i === words.at ? css.now : i < words.at ? css.said : ''}>{i ? ' ' : ''}{w}</span>) : rest}</p>;
const Stand = ({ id, near, actor }: { id: PalId; near: boolean; actor: Actor }) => <div className={css.stand}>{near && <PalStage id={id} actor={actor} onTouch={(r) => actor.react(r)} />}</div>;

const TELL: readonly (readonly [string, Sentence])[] = [
  ['I won my race!', { emotion: 'excited', text: 'Yay, that is amazing!' }], ['My balloon popped.', { emotion: 'sad', text: 'Oh no, I am so sorry.' }], ['Why is the sky blue?', { emotion: 'surprised', text: 'Ooh, I love that question!' }], ['Knock knock!', { emotion: 'laughing', text: 'Ha ha, you are silly!' }], ['I made you a card.', { emotion: 'love', text: 'Aww, that is so sweet!' }], ['I had a long day.', { emotion: 'sleepy', text: 'Mmm, that makes me sleepy.' }],
];
export function Feelings() {
  const { box, actor, near, words, say } = useShowPal('pobbo');
  return <section ref={box} className={css.show} style={{ '--pal': PALS.pobbo.accent } as CSSProperties}><Stand id="pobbo" near={near} actor={actor} /><div className={css.text}><h2>They listen, and they feel it too.</h2><Words words={words} rest="Tell Pobbo something. Watch the face, not just the words." /><div className={css.says} role="group" aria-label="Things to tell Pobbo">{TELL.map(([child, line]) => <button key={child} type="button" onClick={() => void say(line)}>{child}</button>)}</div></div></section>;
}

const SWATCH = ['red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'rainbow'];
export function Colours() {
  const { box, actor, near, words, say } = useShowPal('ziggy'), [now, setNow] = useState('green');
  const pick = (c: string) => { setNow(c); void say(colourLines(c)[0]!); actor.colour(c === 'green' ? 'natural' : c); actor.react('shimmer'); };
  return <section ref={box} className={`${css.show} ${css.flip}`} style={{ '--pal': PALS.ziggy.accent } as CSSProperties}><Stand id="ziggy" near={near} actor={actor} /><div className={css.text}><h2>Say a colour. Ziggy turns into it.</h2><Words words={words} rest="Out loud, typed, or with a tap. It never waits for the AI." /><div className={css.swatches} role="group" aria-label="Colours">{SWATCH.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={c === now} style={{ '--c': c === 'rainbow' ? 'conic-gradient(#d8574c,#e6bd4c,#6fae62,#4f8ccb,#8d70bf,#d8574c)' : (COLOURS[c] ?? '#7fa873') } as CSSProperties} onClick={() => pick(c)} />)}</div></div></section>;
}

export function Stories(): ReactNode {
  const { box, actor, near } = useShowPal('snoozle');
  return <section ref={box} className={css.show} style={{ '--pal': PALS.snoozle.accent } as CSSProperties}><Stand id="snoozle" near={near} actor={actor} /><div className={css.text}><h2>Stories you finish together.</h2><p className={css.words}>Pick a picture. Snoozle starts, and your child decides what happens next.</p><ul className={css.tales}>{STORIES.map((s) => <li key={s.id}><Link href={`/play/snoozle/story?tale=${s.id}`} onPointerEnter={() => actor.face('happy')}><Icon name={s.icon} />{s.title}</Link></li>)}</ul></div></section>;
}
