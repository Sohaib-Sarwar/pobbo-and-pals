import type { Emotion, PalId, Sentence } from '../types';
import { ease, shapeAt, SHUT, wordAt, wordStarts, type Mouth } from './mouth';

export interface Voice {
  /** Start making a line that will be needed soon. */
  prepare?(line: Sentence): void;
  /** Resolves when the line has been spoken, or as soon as `signal` stops it. Never rejects. */
  say(line: Sentence, onWord: (index: number) => void, signal: AbortSignal): Promise<void>;
  /** The mouth right now. Called once per frame. */
  mouth(dt: number): Mouth;
}
/** Small changes with feeling, so the voice is never flat but every word stays clear (FR-20.6). */
export const FEELING: Readonly<Record<Emotion, { rate: number; pitch: number }>> = { neutral: { rate: 1, pitch: 0 }, happy: { rate: 1.02, pitch: 0.05 }, excited: { rate: 1.1, pitch: 0.12 }, laughing: { rate: 1.06, pitch: 0.12 }, thinking: { rate: 0.92, pitch: -0.03 }, surprised: { rate: 1.04, pitch: 0.14 }, sad: { rate: 0.88, pitch: -0.08 }, sleepy: { rate: 0.82, pitch: -0.1 }, love: { rate: 0.94, pitch: 0.03 } };
const DEVICE: Readonly<Record<PalId, { rate: number; pitch: number }>> = { pobbo: { rate: 1, pitch: 1.45 }, ziggy: { rate: 1.1, pitch: 1.7 }, snoozle: { rate: 0.86, pitch: 1.12 } };

/** Prefers a voice that lives on the device, so the words are not sent to anyone else. */
function choose(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const score = (v: SpeechSynthesisVoice) => (/^en/i.test(v.lang) ? 8 : 0) + (v.localService ? 4 : 0) + (/en[-_]US/i.test(v.lang) ? 1 : 0) + (/zira|ana|jenny|aria|samantha|female|karen|moira/i.test(v.name) ? 2 : 0); return [...voices].sort((a, b) => score(b) - score(a))[0];
}

/** The voice built into the browser. Works at once, everywhere, while the better voice loads. */
export class DeviceVoice implements Voice {
  #now: { text: string; char: number; at: number; speed: number } | null = null; #mouth = SHUT;
  constructor(private readonly pal: PalId) { if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices(); }

  say({ text, emotion }: Sentence, onWord: (i: number) => void, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      if (signal.aborted) return resolve();
      const base = DEVICE[this.pal], f = FEELING[emotion], starts = wordStarts(text), rate = base.rate * f.rate, speed = 14.5 * rate, synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis; let done = false, heard = false, word = -1; const timers: ReturnType<typeof setTimeout>[] = [];
      const show = (i: number) => { if (i !== word) { word = i; onWord(i); } };
      const end = () => { if (done) return; done = true; timers.forEach(clearTimeout); signal.removeEventListener('abort', stop); this.#now = null; resolve(); }, stop = () => { synth?.cancel(); end(); }; signal.addEventListener('abort', stop, { once: true });
      const begin = () => { this.#now = { text, char: 0, at: performance.now(), speed }; show(0); };
      /** No sound possible: keep the words and the mouth moving, so the child can still read along. */
      const silent = () => { if (heard || done) return; synth?.cancel(); begin(); starts.forEach((c, i) => timers.push(setTimeout(() => show(i), (c / speed) * 1000))); timers.push(setTimeout(end, (text.length / speed) * 1000 + 250)); };
      if (!synth || !synth.getVoices().length) return silent();
      const u = new SpeechSynthesisUtterance(text), v = choose(synth.getVoices()); if (v) { u.voice = v; u.lang = v.lang; } u.rate = rate; u.pitch = Math.min(2, Math.max(0, base.pitch + f.pitch));
      u.onstart = () => { heard = true; begin(); timers.push(setTimeout(stop, (text.length / speed) * 2500 + 4000)); }; u.onboundary = (e) => { if (e.name && e.name !== 'word') return; this.#now = { text, char: e.charIndex, at: performance.now(), speed }; show(wordAt(starts, e.charIndex)); };
      u.onend = end; u.onerror = () => (heard ? end() : silent()); timers.push(setTimeout(silent, 1800)); synth.cancel(); synth.resume(); synth.speak(u);
    });
  }
  mouth(dt: number): Mouth { const n = this.#now, to = n ? shapeAt(n.text, n.char + ((performance.now() - n.at) / 1000) * n.speed) : SHUT; return (this.#mouth = ease(this.#mouth, to, dt)); }
}
