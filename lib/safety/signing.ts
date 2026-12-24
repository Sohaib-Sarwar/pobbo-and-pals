import { createHmac, timingSafeEqual } from 'node:crypto';
import type { PalId, Sentence, SignedSentence, Turn } from '../types';

export interface Scope { readonly secret: string; readonly sessionId: string; readonly pal: PalId }
const mac = (s: Scope, turn: number, index: number, x: Sentence) => createHmac('sha256', s.secret).update(JSON.stringify([s.sessionId, s.pal, turn, index, x.emotion, x.text])).digest('base64url').slice(0, 32);

export const sign = (scope: Scope, turn: number, index: number, x: Sentence): SignedSentence => ({ emotion: x.emotion, text: x.text, turn, index, sig: mac(scope, turn, index, x) });

function genuine(scope: Scope, s: SignedSentence): boolean { const a = Buffer.from(mac(scope, s.turn, s.index, s)), b = Buffer.from(s.sig); return a.length === b.length && timingSafeEqual(a, b); }

/** Keeps only what we really said, in the order we said it (FR-9.8). Forged, edited, repeated or reordered sentences vanish. */
export function verifyHistory(scope: Scope, turns: readonly Turn[]): { role: 'user' | 'assistant'; content: string }[] {
  let lastTurn = -1; const out: { role: 'user' | 'assistant'; content: string }[] = [];
  for (const t of turns) {
    if (t.role === 'user') { out.push({ role: 'user', content: t.text }); continue; }
    const turn = t.sentences[0]?.turn ?? -1; if (turn <= lastTurn) continue; let last = -1;
    const kept = t.sentences.filter((s) => { if (s.turn !== turn || s.index <= last || !genuine(scope, s)) return false; last = s.index; return true; });
    if (kept.length) { lastTurn = turn; out.push({ role: 'assistant', content: kept.map((s) => `[${s.emotion}] ${s.text}`).join(' ') }); }
  }
  return out;
}
