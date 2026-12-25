/** The on-device recogniser: one worker for the whole visit. Loads after the voice, so talking is never held up. */
import { canSpeakLive, engine } from './engine';

type FromWorker = { type: 'ready'; ms: number } | { type: 'broken'; why: string } | { type: 'words'; id: number; text: string | null };
class Hearing {
  state: 'off' | 'loading' | 'ready' | 'broken' = 'off'; ms = 0; #worker: Worker | null = null; #next = 1; readonly #waiting = new Map<number, (t: string | null) => void>();
  start() {
    if (this.state !== 'off' || !canSpeakLive()) return; this.state = 'loading'; const begin = () => {
      const w = new Worker('/voice/ears.js', { type: 'module' }); this.#worker = w; const fail = () => { this.state = 'broken'; for (const f of this.#waiting.values()) f(null); this.#waiting.clear(); w.terminate(); }; w.onerror = fail;
      w.onmessage = ({ data }: MessageEvent<FromWorker>) => { if (data.type === 'ready') { this.ms = data.ms; if (data.ms > 1500) fail(); else this.state = 'ready'; } else if (data.type === 'broken') fail(); else { const f = this.#waiting.get(data.id); this.#waiting.delete(data.id); f?.(data.text); } }; w.postMessage({ type: 'load' }); };
    const wait = () => { if (engine.state === 'loading') setTimeout(wait, 400); else begin(); }; wait();
  }
  /** The words in this sound (16 kHz). Null means a newer sound took its place. */
  words(sound: Float32Array): Promise<string | null> { if (this.state !== 'ready') return Promise.resolve(null); const id = this.#next++, copy = sound.slice(); return new Promise((r) => { this.#waiting.set(id, r); this.#worker!.postMessage({ type: 'hear', id, sound: copy }, [copy.buffer]); }); }
}
export const hearing = new Hearing();
