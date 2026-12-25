/** The live voice: one worker for the whole visit, started early and kept while the child moves between screens. */
import type { Emotion, PalId } from '../types';

/** The mouth for a line: open, round and wide (0 to 255), fifty times a second, and when each word starts. */
export interface Lips { readonly track: Uint8Array; readonly words: readonly number[] }
export interface Sound { readonly samples: Float32Array<ArrayBuffer>; readonly rate: number; readonly lips: Lips }
type FromWorker = { type: 'ready'; speed: number } | { type: 'broken'; why: string } | { type: 'sound'; id: number; samples: Float32Array<ArrayBuffer>; rate: number; lips: Lips } | { type: 'failed'; id: number; why: string };
type State = 'off' | 'loading' | 'ready' | 'slow' | 'broken';

/** Computers only: the voice is a 92 MB download, and it must keep up with talking. Everyone else uses the device's own voice. */
export function canSpeakLive(): boolean {
  if (typeof window === 'undefined' || !window.crossOriginIsolated || typeof Worker === 'undefined') return false; const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  return n.hardwareConcurrency >= 4 && (n.deviceMemory ?? 8) >= 4 && !n.connection?.saveData && !/2g/.test(n.connection?.effectiveType ?? '') && !matchMedia('(pointer: coarse) and (hover: none)').matches;
}
class Engine {
  state: State = 'off'; speed = 0; #worker: Worker | null = null; #next = 1; readonly #waiting = new Map<number, (s: Sound | null) => void>();
  start() {
    if (this.state !== 'off' || !canSpeakLive()) return; this.state = 'loading'; const w = new Worker('/voice/worker.js', { type: 'module' }); this.#worker = w; const fail = () => { this.state = 'broken'; for (const f of this.#waiting.values()) f(null); this.#waiting.clear(); w.terminate(); };
    w.onerror = fail; w.onmessage = ({ data }: MessageEvent<FromWorker>) => { if (data.type === 'ready') { this.speed = data.speed; this.state = data.speed < 2.2 ? 'ready' : 'slow'; if (this.state === 'slow') w.terminate(); } else if (data.type === 'broken') fail(); else { const f = this.#waiting.get(data.id); this.#waiting.delete(data.id); f?.(data.type === 'sound' ? { samples: data.samples, rate: data.rate, lips: data.lips } : null); } }; w.postMessage({ type: 'load' });
  }
  make(pal: PalId, text: string, emotion: Emotion): Promise<Sound | null> { if (this.state !== 'ready') return Promise.resolve(null); const id = this.#next++; return new Promise((r) => { this.#waiting.set(id, r); this.#worker!.postMessage({ type: 'say', id, pal, text, emotion }); }); }
  clear() { this.#worker?.postMessage({ type: 'clear' }); for (const f of this.#waiting.values()) f(null); this.#waiting.clear(); }
}
export const engine = new Engine();
