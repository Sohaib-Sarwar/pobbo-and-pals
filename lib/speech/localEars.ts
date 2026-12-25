import { SpeechGate } from '../audio/gate';
import { BrowserEars, type Ears, type EarsEnd, type EarsEvents } from './ears';
import { hearing } from './hearing';

const RATE = 16000, BLOCK = 512, MS = (BLOCK / RATE) * 1000;
/** A child who stops at "because" or "and" is still thinking, so give them longer. */
export const stillThinking = (text: string) => /\b(and|because|but|so|then|the|a|my|um+|uh+|or|like|to|is)[\s.,…]*$/i.test(text);
/** What the recogniser writes for a cough or a bump. Not words. */
export const isNoise = (text: string) => !/[a-z0-9]/i.test(text) || /^\W*(\[.*\]|\(.*\)|you|uh|h?mm+|oh)\W*$/i.test(text);

const LOOP = /(\b[\w']+(?:[\s,.!?]+[\w']+){1,5})(?:[\s,.!?]+\1\b)+/i;
/** On a very short piece of sound the recogniser can get stuck and repeat a phrase. Such a draft is not shown. */
export const isLoop = (text: string) => LOOP.test(text);
const NAMES: readonly [RegExp, string][] = [[/(?:^(?:a|the) )?\b(?:pobbo|pobo|poppo|bobbo|pabo|pabbo|pobble)\b/gi, 'Pobbo'], [/(?:^(?:a|the) )?\b(?:ziggy|ziggie|zigi)\b/gi, 'Ziggy'], [/(?:^(?:a|the) )?\b(?:snoozle|snoozel|snuzzle)\b/gi, 'Snoozle']];
/** Small repairs that never change the meaning: the pals' names, a repeated phrase once, no invented "And" or "But" at the start, capitals after a full stop. */
export const tidy = (text: string) => NAMES.reduce((t, [heard, name]) => t.replace(heard, name), text.trim()).replace(LOOP, '$1').replace(/^(?:a|as|the),? (?:hi|high|hey),? (?=(?:Pobbo|Ziggy|Snoozle)\b)/i, 'Hi ').replace(/^(?:and|but),? (?=(i|i'm|can|why|what|how|do|is|are)\b)/i, '').replace(/(^|[.!?]\s+)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** While somebody is still talking, the last word of a draft is often cut in half ("my bal" was once heard as "my butt"). It is shown once there is a pause after it. */
export const heardSoFar = (text: string) => text.trim().replace(/[\s,.!?]*\S+$/, '');

/** Decides when a turn is over, from blocks of sound. Kept apart from the browser so it can be tested. */
export class Turn {
  readonly #gate = new SpeechGate(); readonly #blocks: Float32Array[] = []; #quiet = 0; #voiced = 0; #sinceDraft = 0; #draftAt = -1; #draft = ''; #shown = ''; #busy = false; #ended = false; #ms = 0; #under: { at: number; text: Promise<string | null> } | null = null;
  constructor(private readonly on: EarsEvents, private readonly hear: (sound: Float32Array) => Promise<string | null>, private readonly quietMs = 620, private readonly waitMs = 9000, private readonly longestMs = 14000) {}
  push(block: Float32Array) {
    if (this.#ended) return; let sum = 0; for (const v of block) sum += v * v; const level = Math.sqrt(sum / block.length), state = this.#gate.push(level, MS / 1000), loud = this.#gate.loud; this.#blocks.push(block); this.#ms += MS;
    if (!this.#gate.started) { while (this.#blocks.length > 14) this.#blocks.shift(); if (this.#ms > this.waitMs) this.#end('quiet'); return; }
    this.#sinceDraft += MS; if (loud) { this.#quiet = 0; this.#voiced += MS; } else this.#quiet += MS; void state;
    // A draft while talking shows the words live. The one made at the first pause is usually the final answer, ready before the turn ends.
    if (!this.#busy && (this.#quiet === 0 ? this.#sinceDraft > 420 && this.#voiced > 800 : this.#quiet > 170 && this.#draftAt < this.#blocks.length - Math.round(this.#quiet / MS))) void this.#write();
    if (this.#quiet > (stillThinking(this.#draft) ? this.quietMs * 2.2 : this.quietMs) || this.#ms > this.longestMs + this.waitMs || this.#blocks.length * MS > this.longestMs) void this.finish();
  }
  async #write() { this.#busy = true; this.#sinceDraft = 0; const at = this.#blocks.length, talking = this.#quiet === 0; this.#under = { at, text: this.hear(this.#sound()) }; const text = await this.#under.text; this.#busy = false; if (this.#ended || text === null) return; this.#draftAt = at; if (!text || isNoise(text) || isLoop(text)) return; this.#draft = text; const shown = tidy(talking || this.#quiet < 170 ? heardSoFar(text) : text); if (shown && shown !== this.#shown) this.on.partial((this.#shown = shown)); }
  #sound() { const all = new Float32Array(this.#blocks.length * BLOCK); this.#blocks.forEach((b, i) => all.set(b, i * BLOCK)); return all; }
  async finish() {
    if (this.#ended) return; this.#ended = true; if (!this.#gate.started || this.#voiced < 160) return this.on.end('quiet'); const lastSound = this.#blocks.length - Math.round(this.#quiet / MS); let text = this.#draft; if (this.#draftAt < lastSound || !text) text = (await this.#whole(lastSound)) ?? text;
    if (this.#gone) return; if (isNoise(text)) this.on.end('quiet'); else this.on.final(tidy(text).slice(0, 300));
  }
  /** The words of the whole turn. A recognition that is under way and already covers the last sound is used, not started again. */
  async #whole(lastSound: number) { return (this.#under && this.#under.at >= lastSound ? await this.#under.text : null) ?? this.hear(this.#sound()); }
  #gone = false; drop() { this.#ended = this.#gone = true; }
  #end(why: EarsEnd) { this.#ended = true; this.on.end(why); }
}

/** Listens with the on-device model when it is ready, and with the browser's own recognition until then. */
export class BestEars implements Ears {
  readonly #browser = new BrowserEars(); #turn: Turn | null = null; #stream: MediaStream | null = null; #ctx: AudioContext | null = null; #run = 0; #using: 'device' | 'browser' | null = null;
  get works() { return hearing.state === 'ready' || hearing.state === 'loading' || this.#browser.works; }
  get using() { return this.#using; }
  start(on: EarsEvents) { this.cancel(); if (hearing.state !== 'ready') { this.#using = 'browser'; return this.#browser.start(on); } this.#using = 'device'; void this.#listen(on, ++this.#run); }
  async #listen(on: EarsEvents, run: number) {
    let stream: MediaStream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { if (run === this.#run) on.end('blocked'); return; } if (run !== this.#run) { stream.getTracks().forEach((t) => t.stop()); return; }
    try {
      this.#stream = stream; const ctx = (this.#ctx = new AudioContext({ sampleRate: RATE })); void ctx.resume(); await ctx.audioWorklet.addModule('/voice/mic.js'); if (run !== this.#run) return void ctx.close(); const node = new AudioWorkletNode(ctx, 'mic', { numberOfOutputs: 0 }), over = (then: () => void) => { if (run !== this.#run) return; this.#release(); then(); };
      const turn = (this.#turn = new Turn({ partial: (t) => { if (run === this.#run) on.partial(t); }, final: (t) => over(() => on.final(t)), end: (w) => over(() => on.end(w)) }, (s) => hearing.words(s))); node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => turn.push(data); ctx.createMediaStreamSource(stream).connect(node);
    } catch { if (run === this.#run) { this.#release(); this.#using = 'browser'; this.#browser.start(on); } }
  }
  finish() { if (this.#turn) void this.#turn.finish(); else this.#browser.finish(); }
  cancel() { this.#run++; this.#turn?.drop(); this.#release(); this.#browser.cancel(); }
  #release() { this.#turn = null; this.#stream?.getTracks().forEach((t) => t.stop()); this.#stream = null; void this.#ctx?.close().catch(() => {}); this.#ctx = null; }
}
