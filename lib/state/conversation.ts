/** One talk between a child and a pal. Plain logic: the page, the voice, the ears and the network are handed in, so every path can be tested. */
import type { Emotion, Mode, PalId, Pose, Sentence, SignedSentence, Turn } from '../types';
import type { AskPal } from '../chat/client';
import { trim } from '../chat/client';
import { colourRequest, surprise } from '../avatar/colours';
import type { Reaction } from '../avatar/expressions';
import { empathyFor } from '../llm/mood';
import { AWAY, BEDTIME, colourLines, FUZZY, HELLO, met } from '../pals/lines';
import type { Ears } from '../speech/ears';
import type { Voice } from '../speech/voice';
import type { StoryId } from '../stories';

export type Phase = 'idle' | 'listening' | 'thinking' | 'speaking' | 'sleeping';
export interface Caption { readonly who: 'child' | 'pal'; readonly text: string; readonly word: number }
export interface View { readonly phase: Phase; readonly caption: Caption | null; readonly micBlocked: boolean; /** Finished replies, used to show story choices. */ readonly replies: number }
export interface Body { pose(p: Pose): void; face(e: Emotion, strength?: number): void; react(r: Reaction): void; /** End any reaction now. */ calm(): void; colour(name: string): void; colourNow(): string }
export interface TurnTiming { readonly firstWordMs: number; readonly ttftMs: number | null; readonly model: string; readonly failover: boolean }
export interface Parts { readonly pal: PalId; readonly mode: Mode; readonly story?: StoryId | undefined; readonly ears: Ears; readonly voice: Voice; readonly body: Body; readonly ask: AskPal; readonly sessionId: string; readonly show: (v: View) => void; readonly timing?: (t: TurnTiming) => void; readonly keepListening?: boolean; readonly sleepAfterMs?: number }

const isSigned = (s: Sentence): s is SignedSentence => 'sig' in s;

export class Conversation {
  #view: View = { phase: 'idle', caption: null, micBlocked: false, replies: 0 }; #history: Turn[] = []; #stop = new AbortController(); #sleep: ReturnType<typeof setTimeout> | undefined; #rest: ReturnType<typeof setTimeout> | undefined; #away = 0; #byVoice = false; #closed = false;
  constructor(private readonly p: Parts) { this.#set({}); }
  get view() { return this.#view; }

  /** Nothing has been said yet. */
  get fresh() { return this.#view.phase === 'idle' && !this.#view.caption && !this.#history.length; }
  /** Says its name only if it has not already done so on the home page. */
  hello() { const { pal } = this.p, known = met.has(pal); met.add(pal); void this.#speak(known ? HELLO[pal].slice(1) : HELLO[pal], { then: 'idle' }); }
  /** The big round button. */
  mic() {
    const { phase } = this.#view;
    if (phase === 'listening') { this.p.ears.finish(); return; }
    if (phase === 'sleeping') this.p.body.react('stretch');
    this.#interrupt(); this.#listen();
  }
  /** Typed words, a picture choice, or anything else that counts as the child speaking. */
  submit(text: string, { quietly = false } = {}) { const t = text.trim().slice(0, 300); if (!t) return; this.#interrupt(); this.#byVoice = false; void this.#turn(t, quietly); }
  /** A tap on the pal. Never cuts off a reply (FR-8.2). */
  touch(reaction: Reaction) { if (this.#view.phase === 'sleeping') { this.#set({ phase: 'idle' }); this.p.body.react('stretch'); } else this.p.body.react(reaction); }
  paint(name?: string) { const c = name ?? surprise(this.p.body.colourNow()); this.p.body.colour(c); this.p.body.react('shimmer'); if (this.#view.phase === 'idle' || this.#view.phase === 'sleeping') void this.#speak(colourLines(c), { then: 'idle' }); }
  /** Play time is over: say goodnight, then sleep (FR-14.3). */
  async bedtime() { this.#interrupt(); const stop = this.#stop.signal; this.p.body.react('yawn'); await this.#speak(BEDTIME, { then: null }); if (!stop.aborted) this.#set({ phase: 'sleeping', caption: null }); }
  quiet() { this.#interrupt(); this.#set({ phase: 'idle', caption: null }); }
  close() { this.#closed = true; this.#interrupt(); clearTimeout(this.#sleep); }

  #set(v: Partial<View>) {
    if (this.#closed) return; const was = this.#view.phase; this.#view = { ...this.#view, ...v }; const { phase } = this.#view; this.p.show(this.#view); if (phase !== was) this.p.body.pose(phase);
    clearTimeout(this.#sleep); if (phase === 'idle') this.#sleep = setTimeout(() => { this.p.body.react('yawn'); this.#sleep = setTimeout(() => this.#set({ phase: 'sleeping', caption: null }), 2400); }, this.p.sleepAfterMs ?? 90_000);
  }
  #interrupt() { this.#stop.abort(); this.#stop = new AbortController(); this.p.ears.cancel(); clearTimeout(this.#rest); }

  #listen() {
    this.p.body.calm();
    const stop = this.#stop.signal; if (!this.p.ears.works) { this.#set({ phase: 'idle', caption: null, micBlocked: true }); return; } this.#byVoice = true; this.p.body.face('neutral'); this.#set({ phase: 'listening', caption: null });
    this.p.ears.start({
      partial: (text) => { if (!stop.aborted) this.#set({ caption: { who: 'child', text, word: -1 } }); },
      final: (text) => { if (!stop.aborted) void this.#turn(text, false); },
      end: (why) => { if (stop.aborted) return; if (why === 'broken') { void this.#speak([FUZZY], { then: 'idle' }); this.p.body.react('oops'); } else this.#set({ phase: 'idle', caption: null, micBlocked: why === 'blocked' }); },
    });
  }

  async #turn(text: string, quietly: boolean) {
    const stop = this.#stop.signal, asked = performance.now(), { body, pal, mode, story, sessionId } = this.p; let first = 0;
    const colour = pal === 'ziggy' ? colourRequest(text) : null;
    if (colour) { const c = colour === 'surprise' ? surprise(body.colourNow()) : colour; body.colour(c); body.react('shimmer'); this.#set({ caption: { who: 'child', text, word: -1 } }); await this.#speak(colourLines(c), { then: this.#next() }); return; }

    const feeling = empathyFor(text); body.calm(); body.face(feeling ?? 'thinking', feeling ? 0.8 : 1); this.#set({ phase: 'thinking', caption: quietly ? null : { who: 'child', text, word: -1 } });
    const queue: Sentence[] = []; let wake = () => {}, ended = false, failed = false, meta: Omit<TurnTiming, 'firstWordMs'> = { ttftMs: null, model: 'none', failover: false };
    const add = () => { wake(); wake = () => {}; };
    const reading = (async () => { try { for await (const e of this.p.ask({ sessionId, pal, mode, story, messages: [...trim(this.#history), { role: 'user', text }] }, stop)) { if (e.type === 'sentence') { queue.push(e.sentence); this.p.voice.prepare?.(e.sentence); } else if (e.type === 'done') meta = e; else failed = true; add(); } } catch { failed = true; } ended = true; add(); })();
    const lines = async function* () { for (;;) { const s = queue.shift(); if (s) yield s; else if (ended || stop.aborted) return; else await new Promise<void>((r) => { wake = r; stop.addEventListener('abort', () => r(), { once: true }); }); } };
    const spoken: SignedSentence[] = [];
    const said = await this.#speak(lines(), { then: null, first: () => { first = performance.now() - asked; }, spoken: (s) => { if (isSigned(s)) spoken.push(s); } }); await reading;
    this.#history.push({ role: 'user', text }); if (spoken.length) this.#history.push({ role: 'assistant', sentences: spoken }); this.#history = this.#history.slice(-10); // only what was really said (FR-6.3)
    if (stop.aborted) return;
    if (!said) { this.#history.pop(); body.react('oops'); await this.#speak(failed ? AWAY[this.#away++ % AWAY.length]! : [FUZZY], { then: 'idle' }); return; }
    this.p.timing?.({ ...meta, firstWordMs: first }); this.#set({ replies: this.#view.replies + 1 }); this.#finish(this.#next());
  }
  #next(): 'listening' | 'idle' { return this.#byVoice && this.p.keepListening !== false ? 'listening' : 'idle'; }

  /** Says lines one after another: the face, the words and the voice always belong to the same sentence. */
  async #speak(lines: Iterable<Sentence> | AsyncIterable<Sentence>, o: { then: 'idle' | 'listening' | null; first?: () => void; spoken?: (s: Sentence) => void }): Promise<number> {
    const stop = this.#stop.signal; let n = 0;
    for await (const s of lines) {
      if (stop.aborted) return n; this.p.body.face(s.emotion); this.#set({ phase: 'speaking', caption: { who: 'pal', text: s.text, word: -1 } });
      await this.p.voice.say(s, (word) => { if (stop.aborted) return; if (n === 0 && o.first) { o.first(); delete o.first; } this.#set({ caption: { who: 'pal', text: s.text, word } }); }, stop); if (stop.aborted) return n; o.spoken?.(s); n++;
    }
    if (o.then && !stop.aborted) this.#finish(o.then); return n;
  }
  #finish(then: 'idle' | 'listening') { const stop = this.#stop.signal; if (then === 'listening') { this.#rest = setTimeout(() => { if (!stop.aborted) this.#listen(); }, 350); return; } this.#set({ phase: 'idle' }); this.#rest = setTimeout(() => { this.p.body.face('neutral'); this.#set({ caption: null }); }, 2200); }
}
