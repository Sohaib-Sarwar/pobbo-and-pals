import type { ChatEvent, Mode, PalId, Turn } from '../types';
import type { StoryId } from '../stories';

export interface Ask { readonly sessionId: string; readonly pal: PalId; readonly mode: Mode; readonly story?: StoryId | undefined; readonly messages: readonly Turn[] }
export type AskPal = (ask: Ask, signal: AbortSignal) => AsyncIterable<ChatEvent>;
const LIMIT = 7600, bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x)).length;

/** The last ten turns, or fewer if they would not fit in one request. */
export function trim(turns: readonly Turn[]): Turn[] { const out = turns.slice(-10); while (out.length > 1 && bytes(out) > LIMIT - 400) out.shift(); return out; }

/** Sends the talk so far and yields each checked sentence as it arrives. */
export const askPal: AskPal = async function* (ask, signal) {
  const res = await fetch('/api/chat', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(ask) }); if (!res.ok || !res.body) throw new Error(`chat ${res.status}`);
  const reader = res.body.pipeThrough(new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>).getReader(); let buffer = '';
  try { for (;;) { const { done, value } = await reader.read(); if (done) return; buffer += value; const parts = buffer.split('\n\n'); buffer = parts.pop()!; for (const p of parts) if (p.startsWith('data: ')) yield JSON.parse(p.slice(6)) as ChatEvent; } } finally { await reader.cancel().catch(() => {}); }
};
