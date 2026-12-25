import { mouthFromSound } from '../audio/mouthFromSound';
import { clipKey } from '../pals/recorded';
import type { PalId, Sentence } from '../types';
import pobbo from './clips/pobbo.json'; import snoozle from './clips/snoozle.json'; import ziggy from './clips/ziggy.json';
import { engine, type Lips } from './engine';
import { lipsAt, shapeAt, type Mouth } from './mouth';
import { heardWords, splitForSpeech } from './split';
import { DeviceVoice, type Voice } from './voice';

export type ClipList = Readonly<Record<string, readonly [string, number, string]>>;
const CLIPS = { pobbo, snoozle, ziggy } as unknown as Readonly<Record<PalId, ClipList>>;
export type Source = 'recorded' | 'live' | 'device';
/** One voice for one reply: a recorded opening is used only when the live voice, which sounds the same, can say the rest. */
export function sourceFor(clip: readonly [string, number, string] | undefined, live: boolean): Source { return clip && (clip[2] === 'w' || live) ? 'recorded' : live ? 'live' : 'device'; }
type Mouths = Record<string, [string, number[]] | undefined>;
interface Made { readonly audio: AudioBuffer; readonly lips?: Lips | undefined }
interface Part { readonly text: string; readonly sound: Promise<Made | null> }
let shared: { ctx: AudioContext; out: AnalyserNode; shape: ReturnType<typeof mouthFromSound> } | null = null;
/** One audio device for every pal. Opening it can hold the page for almost half a second, so it is opened once, before anyone touches the screen. */
export function speaker() { if (!shared) { const ctx = new AudioContext({ latencyHint: 'interactive' }), out = ctx.createAnalyser(); out.connect(ctx.destination); shared = { ctx, out, shape: mouthFromSound(out) }; } return shared; }
/** The face moves on springs that trail by about this long, so the mouth is asked for its shape a little early. */
const LEAD = 0.05;

export class PalVoice implements Voice {
  #ctx: AudioContext | null = null; #out: AnalyserNode | null = null; #shape: ReturnType<typeof mouthFromSound> | null = null; #playing: { text: string; from: number; length: number; lips?: Lips | undefined } | null = null; #lips: Promise<Mouths> | null = null; #quietSince = 0; readonly #made = new Map<string, Part[]>(); readonly #files = new Map<string, Promise<Made | null>>(); readonly #device: DeviceVoice; readonly #clips: ClipList; last: Source = 'device';
  /** `recorded`: only fixed lines will be said, so the live voice is never needed. */
  constructor(private readonly pal: PalId, private readonly recorded = false) { this.#device = new DeviceVoice(pal); this.#clips = CLIPS[pal]; }

  /** Fetch the lines we know we will need, so they play the moment they are wanted. */
  warm() { engine.start(); setTimeout(speaker, 1200); void this.#mouths(); const own = Object.values(this.#clips), first = own.filter((c) => c[2] !== 'w').concat(own.slice(0, 5)); for (const [f] of first) void fetch(`/audio/${this.pal}/${f}`, { priority: 'low' }).catch(() => {}); }
  /** Bring one recorded line close, so it starts without a wait. */
  bring(line: Sentence) { const c = this.#clips[clipKey(line.text)]; void this.#mouths(); if (c) void fetch(`/audio/${this.pal}/${c[0]}`, { priority: 'low' }).catch(() => {}); }
  prepare(line: Sentence) { const k = line.emotion + line.text; if (!this.#made.has(k)) { if (this.#made.size > 12) this.#made.clear(); this.#made.set(k, this.#parts(line)); } }

  async say(line: Sentence, onWord: (i: number) => void, signal: AbortSignal): Promise<void> {
    this.prepare(line); const k = line.emotion + line.text, parts = this.#made.get(k)!; this.#made.delete(k); if (signal.aborted) return; const stop = () => { engine.clear(); this.#made.clear(); }; signal.addEventListener('abort', stop, { once: true });
    try {
      if (!parts.length) { this.last = 'device'; return await this.#device.say(line, onWord, signal); } let word = 0; const first = parts[0]!;
      if (!/^(o+h|oh|wow|aww?|h[ae]|hee|hm+|mm+|yay|yes)\b/i.test(line.text) && performance.now() - this.#quietSince > 700 && !(await Promise.race([first.sound.then(() => true), new Promise<false>((r) => setTimeout(() => r(false), 60))]))) { const c = this.#clips[`~${line.emotion}`], hum = c && (await this.#file(c[0])); if (hum) await this.#play(hum, '', () => {}, signal); }
      for (const p of parts) {
        const sound = await Promise.race([p.sound, new Promise<null>((r) => { signal.addEventListener('abort', () => r(null), { once: true }); setTimeout(() => r(null), 9000); })]); if (signal.aborted) return; const from = word;
        if (!sound) { this.last = 'device'; return await this.#device.say({ emotion: line.emotion, text: parts.slice(parts.indexOf(p)).map((x) => x.text).join(' ') }, (i) => onWord(from + i), signal); }
        await this.#play(sound, p.text, (i) => onWord(from + i), signal); if (signal.aborted) return; word += p.text.split(/\s+/).length;
      }
    } finally { signal.removeEventListener('abort', stop); this.#quietSince = performance.now(); }
  }
  mouth(dt: number): Mouth { const p = this.#playing; if (!p || !this.#shape || !this.#ctx) return this.#device.mouth(dt); const heard = this.#ctx.currentTime - this.#delay() - p.from; if (p.lips) return lipsAt(p.lips.track, heard + LEAD); const at = heard / p.length; return this.#shape(dt, p.text && at >= 0 && at < 1 ? shapeAt(p.text, at * p.text.length) : undefined); }
  close() { this.#playing = null; }

  #audio(): AudioContext { const s = speaker(); this.#ctx = s.ctx; this.#out = s.out; this.#shape = s.shape; if (s.ctx.state === 'suspended') void s.ctx.resume(); return s.ctx; }
  /** How long sound takes to reach the speaker (long on wireless headphones). */
  #delay() { return this.#ctx ? this.#ctx.outputLatency || this.#ctx.baseLatency || 0 : 0; }
  #mouths() { return (this.#lips ??= fetch(`/audio/${this.pal}/mouths.json`).then((r) => (r.ok ? (r.json() as Promise<Mouths>) : ({} as Mouths))).catch(() => ({}) as Mouths)); }
  #file(name: string): Promise<Made | null> { let f = this.#files.get(name); if (!f) { f = fetch(`/audio/${this.pal}/${name}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name)))).then(async (b) => { const [audio, all] = await Promise.all([this.#audio().decodeAudioData(b), this.#mouths()]), m = all[name.slice(0, -4)]; return { audio, lips: m && { track: Uint8Array.from(atob(m[0]), (c) => c.charCodeAt(0)), words: m[1] } }; }).catch(() => { this.#files.delete(name); return null; }); this.#files.set(name, f); } return f; }
  /** An empty list means "use the device voice". */
  #parts({ text, emotion }: Sentence): Part[] {
    const clip = this.#clips[clipKey(text)], from = sourceFor(clip, this.recorded || engine.state === 'ready'); this.last = from; if (from === 'device') return []; if (from === 'recorded') return [{ text, sound: this.#file(clip![0]) }];
    return splitForSpeech(text, engine.speed > 1.1 ? 7 : 11).map((t) => ({ text: t, sound: engine.make(this.pal, t, emotion).then((s) => { if (!s || !s.samples.length) return null; const b = this.#audio().createBuffer(1, s.samples.length, s.rate); b.copyToChannel(s.samples, 0); return { audio: b, lips: s.lips }; }) }));
  }
  #play({ audio: sound, lips }: Made, text: string, onWord: (i: number) => void, signal: AbortSignal): Promise<void> {
    return new Promise((done) => {
      const ctx = this.#audio(), s = ctx.createBufferSource(), timers: ReturnType<typeof setTimeout>[] = []; let over = false; const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); signal.removeEventListener('abort', cut); this.#playing = null; done(); }, cut = () => { try { s.stop(); } catch { /* ended */ } end(); };
      s.buffer = sound; s.connect(this.#out!); s.onended = end; signal.addEventListener('abort', cut, { once: true }); const from = ctx.currentTime + 0.005; s.start(from); this.#playing = { text, from, length: sound.duration, lips }; if (text) heardWords(text, lips?.words, sound.duration).forEach((t, i) => (i ? timers.push(setTimeout(() => onWord(i), (t + this.#delay()) * 1000)) : onWord(0))); timers.push(setTimeout(end, sound.duration * 1000 + 1500));
    });
  }
}
