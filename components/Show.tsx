'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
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

const TABS: readonly (readonly [PalId, string, string])[] = [['pobbo', 'Feelings', 'Tell me something!'], ['ziggy', 'Colours', 'Pick a colour!'], ['snoozle', 'Stories', 'Pick a story!']];
const TELL: readonly (readonly [string, Sentence])[] = [['I won!', { emotion: 'excited', text: "Yay, that's amazing!" }], ['My toy broke', { emotion: 'sad', text: "Oh no, I'm so sorry." }], ['Why is it blue?', { emotion: 'surprised', text: 'Ooh, I love that question!' }], ['Knock knock!', { emotion: 'laughing', text: "Ha ha, you're silly!" }], ['This is for you', { emotion: 'love', text: "Aww, that's so sweet!" }], ['Are you sure?', { emotion: 'thinking', text: 'Hmm, let me think.' }]];
const SWATCH = ['red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink', 'brown', 'black', 'white', 'rainbow'];

/** One screen to try everything: pick a pal, press something, and it answers out loud. Nothing here calls the AI. */
export function TryIt() {
  const [id, setId] = useState<PalId>('pobbo'), [actor] = useState(() => new Actor()), [words, setWords] = useState<{ text: string; at: number } | null>(null), [colour, setColour] = useState('green'), voice = useRef<{ id: PalId; it: PalVoice } | null>(null), hush = useRef(new AbortController());
  useEffect(() => () => { hush.current.abort(); voice.current?.it.close(); voice.current = null; }, []);
  const choose = (next: PalId) => { if (next === id) return; hush.current.abort(); voice.current?.it.close(); voice.current = null; actor.calm(); actor.face('happy'); actor.pose('idle'); setWords(null); setColour('green'); setId(next); };
  const say = async (line: Sentence) => {
    hush.current.abort(); const mine = (hush.current = new AbortController()); actor.calm(); actor.face(line.emotion); setWords({ text: line.text, at: 0 });
    if (!voice.current) { const { PalVoice } = await import('@/lib/speech/palVoice'); if (mine.signal.aborted) return; voice.current ??= { id, it: new PalVoice(id, true) }; const v = voice.current.it; actor.speakWith((dt) => v.mouth(dt)); }
    actor.pose('speaking'); await voice.current.it.say(line, (at) => { if (!mine.signal.aborted) setWords({ text: line.text, at }); }, mine.signal); if (mine.signal.aborted) return; actor.pose('idle'); setTimeout(() => { if (!mine.signal.aborted) { actor.face('neutral'); setWords(null); } }, 2400);
  };
  const paint = (c: string) => { setColour(c); void say(colourLines(c)[0]!); actor.colour(c === 'green' ? 'natural' : c); actor.react('shimmer'); }, tab = TABS.find((t) => t[0] === id)!;
  return (
    <section className={css.try} style={{ '--pal': PALS[id].accent } as CSSProperties} aria-label="Try it">
      <div className={css.tabs} role="tablist" aria-label="Pals">{TABS.map(([p, name]) => <button key={p} type="button" role="tab" aria-selected={p === id} aria-controls="try-panel" style={{ '--pal': PALS[p].accent } as CSSProperties} onClick={() => choose(p)}><span className={css.face} data-pal={p} /><b>{name}</b></button>)}</div>
      <div className={css.stand}><PalStage key={id} id={id} actor={actor} lazy onTouch={(r) => actor.react(r)} /></div>
      <div className={css.panel} id="try-panel" role="tabpanel">
        <p className={css.line} aria-live="polite">{words ? words.text.split(' ').map((w, i) => <span key={i} className={i === words.at ? css.now : ''}>{i ? ' ' : ''}{w}</span>) : tab[2]}</p>
        {id === 'pobbo' && <div className={css.says}>{TELL.map(([child, line]) => <button key={child} type="button" onClick={() => void say(line)}>{child}</button>)}</div>}
        {id === 'ziggy' && <div className={css.swatches}>{SWATCH.map((c) => <button key={c} type="button" aria-label={c} aria-pressed={c === colour} style={{ '--c': c === 'rainbow' ? 'conic-gradient(#d8574c,#e6bd4c,#6fae62,#4f8ccb,#8d70bf,#d8574c)' : (COLOURS[c] ?? '#7fa873') } as CSSProperties} onClick={() => paint(c)} />)}</div>}
        {id === 'snoozle' && <div className={css.tales}>{STORIES.map((s) => <Link key={s.id} href={`/play/snoozle/story?tale=${s.id}`} onPointerEnter={() => actor.face('happy')}><Icon name={s.icon} />{s.title}</Link>)}</div>}
      </div>
    </section>
  );
}
