import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Conversation, type Parts, type View } from '@/lib/state/conversation';
import { trim, type AskPal, type Ask } from '@/lib/chat/client';
import type { EarsEvents } from '@/lib/speech/ears';
import { BrowserEars } from '@/lib/speech/ears';
import { ease, shapeAt, SHUT, wordAt, wordStarts } from '@/lib/speech/mouth';
import { splitForSpeech, wordTimes } from '@/lib/speech/split';
import { sourceFor } from '@/lib/speech/palVoice';
import { stretch, tidy } from '@/lib/audio/funny';
import { trackFromSound } from '@/lib/audio/mouthFromSound';
import type { ChatEvent, Turn } from '@/lib/types';

const line = (text: string, emotion = 'happy', index = 0, turn = 1): ChatEvent => ({ type: 'sentence', sentence: { text, emotion: emotion as never, turn, index, sig: 'sig' } }), DONE: ChatEvent = { type: 'done', model: 'm', ttftMs: 9, failover: false };
function talk(events: ChatEvent[] | AskPal, more: Partial<Parts> = {}) {
  const asked: Ask[] = [], views: View[] = [], body: string[] = [], said: string[] = [], ears: { on: EarsEvents | null; finished: number } = { on: null, finished: 0 }; let colour = 'natural', hold = false; const release: (() => void)[] = [];
  const ask: AskPal = typeof events === 'function' ? events : async function* (a) { asked.push(a); yield* events; };
  const c = new Conversation({ pal: 'pobbo', mode: 'chat', sessionId: 's'.repeat(20), ask, show: (v) => views.push(v), ears: { works: true, start: (on) => { ears.on = on; }, finish: () => { ears.finished++; ears.on?.final('half a sent'); }, cancel: () => { ears.on = null; } }, voice: { mouth: () => SHUT, say: async (s, word, signal) => { said.push(s.text); word(0); if (hold) await new Promise<void>((r) => { release.push(r); signal.addEventListener('abort', () => r()); }); } }, body: { pose: (p) => body.push(`pose:${p}`), face: (e) => body.push(`face:${e}`), react: (r) => body.push(`do:${r}`), calm: () => body.push('calm'), colour: (n) => { colour = n; body.push(`colour:${n}`); }, colourNow: () => colour }, ...more });
  return { c, asked, views, body, said, ears, hold: (x: boolean) => { hold = x; }, phases: () => views.map((v) => v.phase).filter((p, i, a) => p !== a[i - 1]) };
}
const flush = async () => { await vi.advanceTimersByTimeAsync(5); };
beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

describe('conversation', () => {
  it('listens, thinks, speaks with matching faces, then listens again', async () => {
    const t = talk([line('Ooh!', 'surprised'), line('I like frogs.', 'love', 1), DONE]); t.c.mic(); t.ears.on!.partial('do you'); expect(t.c.view.caption).toMatchObject({ who: 'child', text: 'do you' }); t.ears.on!.final('do you like frogs'); await flush();
    expect(t.said).toEqual(['Ooh!', 'I like frogs.']); await vi.advanceTimersByTimeAsync(400); expect(t.phases()).toEqual(['idle', 'listening', 'thinking', 'speaking', 'listening']); expect(t.body.filter((b) => b.startsWith('face'))).toEqual(['face:neutral', 'face:thinking', 'face:surprised', 'face:love', 'face:neutral']); expect(t.asked[0]!.messages).toEqual([{ role: 'user', text: 'do you like frogs' }]);
  });
  it('looks sorry when the child is sad, before any answer comes', async () => { const t = talk(async function* () { await new Promise(() => {}); yield DONE; }); t.c.submit('I am so sad today'); await flush(); expect(t.c.view.phase).toBe('thinking'); expect(t.body).toContain('face:sad'); });
  it('an old wave never covers the face for a new sentence', async () => { const t = talk([line('Oh no.', 'sad'), DONE]); t.c.touch('wave'); t.c.submit('my balloon popped'); await flush(); expect(t.body.indexOf('calm')).toBeGreaterThan(t.body.indexOf('do:wave')); expect(t.body.indexOf('face:sad')).toBeGreaterThan(t.body.indexOf('calm')); });
  it('typed talk goes back to idle, and sends the history', async () => { const t = talk([line('Yes.'), DONE]); t.c.submit('hi'); await flush(); expect(t.c.view.phase).toBe('idle'); t.c.submit('why'); await flush(); expect(t.asked[1]!.messages).toEqual([{ role: 'user', text: 'hi' }, { role: 'assistant', sentences: [{ text: 'Yes.', emotion: 'happy', turn: 1, index: 0, sig: 'sig' }] }, { role: 'user', text: 'why' }]); });
  it('stops at once when the child taps, and remembers only what was said', async () => { const t = talk([line('One.'), line('Two.', 'happy', 1), DONE]); t.hold(true); t.c.submit('go'); await flush(); expect(t.said).toEqual(['One.']); t.c.mic(); expect(t.c.view.phase).toBe('listening'); await flush(); expect(t.said).toEqual(['One.']); t.hold(false); t.ears.on!.final('next'); await flush(); expect(t.asked[1]!.messages).toEqual([{ role: 'user', text: 'go' }, { role: 'user', text: 'next' }]); });
  it('a second tap while listening uses what was heard', async () => { const t = talk([line('Ok.'), DONE]); t.c.mic(); t.c.mic(); await flush(); expect(t.ears.finished).toBe(1); expect(t.asked[0]!.messages.at(-1)).toEqual({ role: 'user', text: 'half a sent' }); });
  it.each<[string, ChatEvent[] | AskPal, RegExp]>([['no host answers', [{ type: 'unavailable' }], /thinking cap/], ['the network fails', async function* () { yield* []; throw new Error('offline'); }, /thinking cap/], ['nothing usable came back', [DONE], /ears got fuzzy/]])('stays in character when %s', async (_n, events, words) => { const t = talk(events); t.c.submit('hi'); await flush(); expect(t.said.join(' ')).toMatch(words); expect(t.c.view.phase).toBe('idle'); expect(t.body).toContain('do:oops'); });
  it('handles a blocked microphone and silence', async () => { const t = talk([]); t.c.mic(); t.ears.on!.end('blocked'); expect(t.c.view).toMatchObject({ phase: 'idle', micBlocked: true }); t.c.mic(); t.ears.on!.end('quiet'); expect(t.c.view).toMatchObject({ phase: 'idle', micBlocked: false }); t.c.mic(); t.ears.on!.end('broken'); await flush(); expect(t.said[0]).toMatch(/ears got fuzzy/); });
  it('Ziggy changes colour at once without asking the AI', async () => { const t = talk([DONE], { pal: 'ziggy' }); t.c.submit('Ziggy, turn blue!'); expect(t.body).toContain('colour:blue'); await flush(); expect(t.asked).toHaveLength(0); expect(t.said[0]).toBe("Ta-da! I'm blue!"); });
  it('other pals and plain mentions do not change colour', async () => { const a = talk([line('Nice.'), DONE]); a.c.submit('turn blue'); await flush(); const b = talk([line('Nice.'), DONE], { pal: 'ziggy' }); b.c.submit('my shirt is blue'); await flush(); expect([...a.body, ...b.body].join()).not.toContain('colour:'); });
  it('yawns and falls asleep when nobody plays, and wakes with a stretch', async () => { const t = talk([], { sleepAfterMs: 1000 }); t.c.quiet(); await vi.advanceTimersByTimeAsync(1100); expect(t.body).toContain('do:yawn'); await vi.advanceTimersByTimeAsync(2500); expect(t.c.view.phase).toBe('sleeping'); t.c.touch('giggle'); expect(t.c.view.phase).toBe('idle'); expect(t.body.at(-1)).toBe('do:stretch'); });
  it('a tickle does not cut off a reply', async () => { const t = talk([line('Long.'), DONE]); t.hold(true); t.c.submit('hi'); await flush(); t.c.touch('giggle'); expect(t.c.view.phase).toBe('speaking'); });
  it('is silent after closing', async () => { const t = talk([line('Late.'), DONE]); t.c.submit('hi'); t.c.close(); const n = t.views.length; await vi.advanceTimersByTimeAsync(200000); expect(t.views).toHaveLength(n); });
});
it('trims history to ten turns and to one request', () => { const many: Turn[] = Array.from({ length: 30 }, (_, i) => ({ role: 'user', text: `${i} ${'x'.repeat(290)}` })); expect(trim(many)).toHaveLength(10); expect(trim(many.map((t) => ({ ...t, text: 'é'.repeat(2000) }) as Turn)).length).toBeLessThan(3); });
describe('ears', () => {
  class Fake { static last: Fake; lang = ''; interimResults = false; continuous = false; maxAlternatives = 0; onresult: ((e: { results: never }) => void) | null = null; onerror: ((e: { error: string }) => void) | null = null; onend: (() => void) | null = null; constructor() { Fake.last = this; } start() {} stop() {} abort() {} hear(text: string, isFinal = false) { this.onresult?.({ results: [{ isFinal, 0: { transcript: text } }] as never }); } }
  const listen = () => { const log: string[] = [], e = new BrowserEars(900, Fake as never); e.start({ partial: (t) => log.push(`p:${t}`), final: (t) => log.push(`f:${t}`), end: (w) => log.push(`e:${w}`) }); return { log, e }; };
  it('ends the turn after a pause, once', async () => { const { log } = listen(); Fake.last.hear('why'); await vi.advanceTimersByTimeAsync(800); Fake.last.hear('why is'); await vi.advanceTimersByTimeAsync(800); expect(log).toEqual(['p:why', 'p:why is']); await vi.advanceTimersByTimeAsync(200); expect(log.at(-1)).toBe('f:why is'); Fake.last.onend?.(); expect(log).toHaveLength(3); });
  it('reports a blocked microphone', () => { const { log } = listen(); Fake.last.onerror!({ error: 'not-allowed' }); Fake.last.onend!(); expect(log).toEqual(['e:blocked']); });
  it('says when the browser cannot listen', () => { const log: string[] = []; const e = new BrowserEars(900, undefined); expect(e.works).toBe(false); e.start({ partial: () => {}, final: () => {}, end: (w) => log.push(w) }); expect(log).toEqual(['broken']); });
});
it('mouth shapes follow the letters', () => { expect(shapeAt('mama', 0).open).toBe(0); expect(shapeAt('mama', 1).open).toBeGreaterThan(0.8); expect(shapeAt('oo', 0).round).toBeGreaterThan(0.8); expect(shapeAt('a', 5)).toEqual(SHUT); const half = ease(SHUT, { open: 1, round: 0, wide: 0 }, 0.035); expect(half.open).toBeCloseTo(0.632, 2); const w = wordStarts('Hi there you'); expect(w).toEqual([0, 3, 9]); expect([0, 4, 9, 40].map((c) => wordAt(w, c))).toEqual([0, 1, 2, 2]); });
describe('speech parts', () => {
  it('keeps every word and pauses at natural places', () => { const t = 'Sunlight is made of lots of hidden colours, and the blue ones bounce around the most, so they fill the whole wide sky above you!', p = splitForSpeech(t); expect(p.join(' ')).toBe(t); expect(p.length).toBeGreaterThan(1); expect(p[0]).toMatch(/,$/); for (const x of p) expect(x.split(' ').length).toBeGreaterThanOrEqual(4); expect(splitForSpeech('Short and sweet.')).toEqual(['Short and sweet.']); });
  it('word times start at zero, rise, and end before the sound does', () => { const w = wordTimes('Hi there, my friend!', 2); expect(w[0]).toBe(0); expect([...w].sort((a, b) => a - b)).toEqual(w); expect(w.at(-1)!).toBeLessThan(2); });
  it('never mixes two voices in one reply', () => { expect(sourceFor(['a', 1, 'w'], false)).toBe('recorded'); expect(sourceFor(['a', 1, 'o'], false)).toBe('device'); expect(sourceFor(['a', 1, 'o'], true)).toBe('recorded'); expect(sourceFor(undefined, true)).toBe('live'); expect(sourceFor(undefined, false)).toBe('device'); });
});
describe('copy game sound', () => {
  const rate = 16000, tone = (hz: number, s: number) => Float32Array.from({ length: rate * s }, (_, i) => 0.05 * Math.sin((2 * Math.PI * hz * i) / rate)), flips = (x: Float32Array) => x.reduce((n, v, i) => n + (i && v * x[i - 1]! < 0 ? 1 : 0), 0) / 2 / (x.length / rate);
  it('gets longer without changing the pitch', () => { const y = stretch(tone(220, 1), rate, 1.4); expect(y.length / rate).toBeCloseTo(1.4, 2); expect(Math.abs(flips(y) - 220)).toBeLessThan(8); });
  it('cuts the silence and lifts a quiet voice', () => { const x = new Float32Array(rate * 3); x.set(tone(220, 1), rate); const y = tidy(x, rate, 1); expect(y.length / rate).toBeGreaterThan(0.95); expect(y.length / rate).toBeLessThan(1.4); expect(Math.max(...y)).toBeGreaterThan(0.35); });
  it('opens the mouth for sound and closes it for silence', () => { const x = new Float32Array(rate * 2); x.set(tone(300, 1), 0); const t = trackFromSound(x, rate); expect(t[25 * 3]).toBeGreaterThan(180); expect(t[90 * 3]).toBe(0); });
});
