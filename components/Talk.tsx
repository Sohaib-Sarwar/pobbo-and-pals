'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Actor } from '@/lib/avatar/actor';
import { PALS } from '@/lib/avatar/pals';
import { askPal } from '@/lib/chat/client';
import { hearing } from '@/lib/speech/hearing';
import { BestEars } from '@/lib/speech/localEars';
import { engine } from '@/lib/speech/engine';
import { PalVoice } from '@/lib/speech/palVoice';
import { Conversation, type TurnTiming, type View } from '@/lib/state/conversation';
import { readSettings, useSettings } from '@/lib/settings';
import { STORIES, STORY_IDS, type StoryId } from '@/lib/stories';
import type { PalId } from '@/lib/types';
import { GrownUpCard, hasAgreed } from './GrownUpCard';
import { Icon } from './Icon';
import { Gate, SettingsButton } from './Settings';
import { PalStage } from './PalStage';
import css from './talk.module.css';

const BUTTON = { idle: ['mic', 'Talk'], sleeping: ['mic', 'Wake up and talk'], listening: ['mic', 'I have finished talking'], thinking: ['dots', 'Stop and talk again'], speaking: ['stop', 'Stop and talk'] } as const;

export function Subtitles({ view }: { view: Pick<View, 'caption'> }) {
  const c = view.caption, words = c ? c.text.split(/\s+/) : [], long = (c?.text.length ?? 0) > 84;
  return <p className={`${css.sub} ${c?.who === 'child' ? css.child : ''} ${long ? css.long : ''}`} aria-live={c?.who === 'pal' ? 'polite' : 'off'}><span className="hidden">{c?.who === 'pal' ? c.text : ''}</span><span aria-hidden={c?.who === 'pal'}>{words.map((w, i) => <span key={i} className={c!.who === 'child' ? '' : i < c!.word ? css.said : i === c!.word ? css.now : ''}>{i ? ' ' : ''}{w}</span>)}</span></p>;
}

export function Talk({ id, mode = 'chat' }: { id: PalId; mode?: 'chat' | 'story' }) {
  const [actor] = useState(() => new Actor()), talk = useRef<Conversation | null>(null), waiting = useRef<(() => void) | null>(null);
  const [view, setView] = useState<View>({ phase: 'idle', caption: null, micBlocked: false, replies: 0 }), [asking, setAsking] = useState(false), [typing, setTyping] = useState(false), [story, setStory] = useState<StoryId>(), [timing, setTiming] = useState<TurnTiming>(), [hud, setHud] = useState(false), [over, setOver] = useState(false), { minutes, subtitles } = useSettings();

  useEffect(() => {
    const voice = new PalVoice(id), ears = new BestEars(), c = new Conversation({ pal: id, mode, story, ears, voice, body: actor, ask: askPal, sessionId: crypto.randomUUID(), show: setView, timing: setTiming, get keepListening() { return readSettings().keepListening; } }); talk.current = c; actor.speakWith((dt) => voice.mouth(dt)); const look = setTimeout(() => { setHud(new URLSearchParams(location.search).has('hud')); if (!ears.works) setTyping(true); }, 0); voice.warm(); hearing.start(); void fetch('/api/chat', { method: 'HEAD' }).catch(() => {});
    const hi = setTimeout(() => { if (story) c.submit('Please tell me the story!', { quietly: true }); else if (c.fresh && navigator.userActivation?.hasBeenActive) { actor.react('wave'); c.hello(); } }, story ? 0 : 500); return () => { clearTimeout(look); clearTimeout(hi); c.close(); voice.close(); };
  }, [id, mode, story, actor]);

  useEffect(() => { if (!hud) return; const t = setInterval(() => { (window as { __pobbo?: unknown }).__pobbo = { voice: engine.state, speed: engine.speed, ears: hearing.state, earsMs: hearing.ms }; }, 300); return () => clearInterval(t); }, [hud]);
  // Play time, chosen by a grown-up. The pal finishes by falling asleep.
  useEffect(() => { if (!minutes || over) return; const t = setTimeout(() => { setOver(true); void talk.current?.bedtime(); }, minutes * 60_000); return () => clearTimeout(t); }, [minutes, over]);
  // A story picked on the landing page
  useEffect(() => { if (mode !== 'story') return; const t = new URLSearchParams(location.search).get('tale'), id = STORY_IDS.find((s) => s === t); if (!id) return; const later = setTimeout(() => { const go = () => setStory(id); if (hasAgreed()) go(); else { waiting.current = go; setAsking(true); } }, 0); return () => clearTimeout(later); }, [mode]);

  /** Runs `then` now, or after a grown-up has agreed. */
  const allowed = useCallback((then: () => void) => { if (hasAgreed()) then(); else { talk.current?.quiet(); waiting.current = then; setAsking(true); } }, []);
  const send = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const input = e.currentTarget.elements.namedItem('words') as HTMLInputElement, text = input.value.trim(); if (!text) return; input.value = ''; allowed(() => talk.current?.submit(text)); };
  const tale = STORIES.find((s) => s.id === story), picking = mode === 'story' && !tale, choosing = tale && view.replies === 1 && (view.phase === 'idle' || view.phase === 'listening'), [icon, label] = BUTTON[view.phase];

  return (
    <main className={`${css.talk} ${picking ? css.picking : ''}`} data-phase={view.phase} data-replies={view.replies} style={{ '--pal': PALS[id].accent } as CSSProperties}>
      <h1 className="hidden">{mode === 'story' ? `Story time with ${PALS[id].name}` : `Talk to ${PALS[id].name}`}</h1>
      <Link href="/" className={`round ${css.home}`} aria-label="Go home"><Icon name="home" /></Link>
      <div className={css.side}>
        <SettingsButton onOpen={() => talk.current?.quiet()} />
        {!picking && <button type="button" className="round" aria-label={typing ? 'Use the microphone' : 'Type instead'} onClick={() => setTyping((t) => !t)}><Icon name={typing ? 'mic' : 'type'} /></button>}
        {PALS[id].colours && !picking && <button type="button" className="round" aria-label="Change colour" onClick={() => talk.current?.paint()}><Icon name="palette" /></button>}
      </div>
      <PalStage id={id} actor={actor} onTouch={(r) => talk.current?.touch(r)} />
      {picking ? (
        <div className={css.stories} role="group" aria-label="Pick a story">{STORIES.map((s) => <button key={s.id} type="button" onClick={() => allowed(() => setStory(s.id))}><Icon name={s.icon} />{s.title}</button>)}</div>
      ) : (
        <div className={css.words}>
          <Subtitles view={subtitles ? view : { caption: null }} />
          {view.micBlocked && !typing && <p className={css.help}>I can’t hear you yet. Allow the microphone, or type.</p>}
          <div className={css.controls}>
            {choosing && <button type="button" className={css.choice} onClick={() => talk.current?.submit(tale.choices[0][0])}><span className="round"><Icon name={tale.choices[0][1]} /></span>{tale.choices[0][0]}</button>}
            {typing ? (
              <form className={css.type} onSubmit={send}><input name="words" aria-label={`Write to ${PALS[id].name}`} placeholder="Write something" maxLength={300} autoComplete="off" enterKeyHint="send" /><button type="submit">Send</button></form>
            ) : (
              <button type="button" className={`round main ${css.mic}`} aria-label={label} onClick={() => allowed(() => talk.current?.mic())}><Icon name={icon} /></button>
            )}
            {choosing && <button type="button" className={css.choice} onClick={() => talk.current?.submit(tale.choices[1][0])}><span className="round"><Icon name={tale.choices[1][1]} /></span>{tale.choices[1][0]}</button>}
          </div>
        </div>
      )}
      {over && view.phase === 'sleeping' && <div className={css.over}><p>{PALS[id].name} is asleep. See you later!</p><Gate onPass={() => { setOver(false); talk.current?.touch('stretch'); }} /></div>}
      {hud && <output className={css.hud}>{timing ? `first word ${Math.round(timing.firstWordMs)} ms, model ${timing.ttftMs} ms, ${timing.model}, voice ${engine.state} x${engine.speed.toFixed(2)}, ears ${hearing.state} ${Math.round(hearing.ms)} ms` : 'no replies yet'}</output>}
      {asking && <GrownUpCard onYes={() => { setAsking(false); waiting.current?.(); waiting.current = null; }} onNo={() => { setAsking(false); waiting.current = null; }} />}
    </main>
  );
}
