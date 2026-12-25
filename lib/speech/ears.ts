export type EarsEnd = 'quiet' | 'blocked' | 'broken';
export interface EarsEvents { partial(text: string): void; final(text: string): void; end(why: EarsEnd): void }
export interface Ears { readonly works: boolean; start(on: EarsEvents): void; /** Use what has been heard so far. */ finish(): void; cancel(): void }

interface Result { readonly isFinal: boolean; readonly 0: { readonly transcript: string } }
interface Recogniser { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; onresult: ((e: { results: ArrayLike<Result> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start(): void; stop(): void; abort(): void }
type Maker = new () => Recogniser;
const maker = (): Maker | undefined => { const w = globalThis as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };

/** The browser's speech recognition. Ends the turn when the child has been quiet for `quietMs` (FR-1.3). */
export class BrowserEars implements Ears {
  #r: Recogniser | null = null; #text = ''; #on: EarsEvents | null = null; #timer: ReturnType<typeof setTimeout> | undefined; #settling = false;
  constructor(private readonly quietMs = 900, private readonly make: Maker | undefined = maker(), private readonly lang = 'en-US', private readonly settleMs = 700) {}
  get works() { return Boolean(this.make); }
  start(on: EarsEvents) {
    this.cancel(); if (!this.make) return on.end('broken'); const r = new this.make(); this.#r = r; this.#on = on; this.#text = ''; r.lang = this.lang; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1; let why: EarsEnd = 'quiet';
    r.onresult = (e) => { const text = Array.from(e.results, (x) => x[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); if (!text || this.#r !== r) return; const all = Array.from(e.results).every((x) => x.isFinal); if (text !== this.#text) { this.#text = text; on.partial(text); } if (this.#settling) { if (all) this.#give(); return; } clearTimeout(this.#timer); this.#timer = setTimeout(() => this.finish(), all ? this.quietMs * 0.6 : this.quietMs); };
    r.onerror = (e) => { why = e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture' ? 'blocked' : e.error === 'no-speech' || e.error === 'aborted' ? 'quiet' : 'broken'; };
    r.onend = () => { if (this.#r !== r) return; if (this.#text) this.#give(); else { this.#close(); on.end(why); } };
    try { r.start(); } catch { this.#close(); on.end('broken'); }
  }
  /** The first words shown are a draft ("catch her"). Asking the browser to stop makes it send its best version ("cats purr"), so wait for that, but never for long. */
  finish() { const r = this.#r; if (!r || !this.#text || this.#settling) return this.#give(); this.#settling = true; clearTimeout(this.#timer); this.#timer = setTimeout(() => this.#give(), this.settleMs); try { r.stop(); } catch { this.#give(); } }
  #give() { const text = this.#text.slice(0, 300), on = this.#on; this.#close(); if (on) { if (text) on.final(text); else on.end('quiet'); } }
  cancel() { this.#close(); }
  #close() { clearTimeout(this.#timer); this.#settling = false; const r = this.#r; this.#r = null; this.#on = null; this.#text = ''; if (r) { r.onresult = r.onerror = r.onend = null; try { r.abort(); } catch { /* already closed */ } } }
}
