import { isEmotion, type Emotion, type Sentence } from '../types';
import { moodOf } from './mood';

const TITLE = /(?:^|[\s"'(])(?:mr|mrs|ms|dr|st)$/i;
const TAG = /\[\s*([a-z]{1,12})\s*\]/gi;

/** Removes anything that must never be spoken or shown: tags, markdown, emoji, links. */
const clean = (raw: string) => raw.replace(/\[[^\]]{0,24}\]/g, ' ').replace(/https?:\/\/\S+/gi, ' ').replace(/[*_#`~<>|\\]/g, '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/^\s*[-•]\s+/, '').replace(/\s+/g, ' ').replace(/\s+([.!?,…])/g, '$1').trim();

/**
 * Turns a stream of model text into whole sentences with one emotion each (FR-5.1 to FR-5.3).
 * The result is the same however the stream is cut: a sentence is released only once the character after its end is known.
 */
export class ReplyParser {
  #buffer = ''; #count = 0; #last: Emotion = 'happy';
  constructor(private readonly max = 4) {}
  get full() { return this.#count >= this.max; }

  push(chunk: string): Sentence[] { this.#buffer += chunk; return this.#take(false); }
  /** Call when the stream closes. Unfinished text is dropped unless it is all there is. */
  end(): Sentence[] {
    const out = this.#take(true); if (this.#count === 0) { const only = this.#read(this.#buffer); if (only) { this.#count++; out.push(only); } } this.#buffer = ''; return out;
  }

  #take(closing: boolean): Sentence[] {
    const out: Sentence[] = [];
    while (!this.full) { const cut = this.#endOfSentence(closing); if (cut < 0) break; const s = this.#read(this.#buffer.slice(0, cut)); this.#buffer = this.#buffer.slice(cut); if (s) { this.#count++; out.push(s); } }
    return out;
  }
  #endOfSentence(closing: boolean): number {
    const b = this.#buffer;
    for (let i = 0; i < b.length; i++) {
      if (!'.!?…'.includes(b[i]!)) continue;
      let j = i + 1; while (j < b.length && '.!?…"”’\')'.includes(b[j]!)) j++;
      if (j >= b.length) return closing ? j : -1;
      if (b[i] === '.' && j === i + 1 && (TITLE.test(b.slice(0, i)) || /[\p{L}\p{N}]/u.test(b[j]!))) { i = j - 1; continue; }
      return j;
    }
    return -1;
  }
  #read(raw: string): Sentence | null {
    const text = clean(raw); if (!/[\p{L}\p{N}]/u.test(text)) return null;
    const tag = [...raw.matchAll(TAG)].map((m) => m[1]!.toLowerCase()).find(isEmotion); this.#last = tag ?? moodOf(text) ?? (this.#last === 'thinking' ? 'happy' : this.#last); return { emotion: this.#last, text };
  }
}
